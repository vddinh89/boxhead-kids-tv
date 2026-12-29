#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_HOME:-/opt/android-sdk}"
BT="${SDK}/build-tools/35.0.0"
PLATFORM_JAR="${SDK}/platforms/android-36/android.jar"

AAPT2="${BT}/aapt2"
D8="${BT}/d8"
ZIPALIGN="${BT}/zipalign"
APKSIGNER="${BT}/apksigner"

APP_MAIN="${ROOT}/tv-app/app/src/main"
TEST_SRC="${ROOT}/tv-app/app/src/test/java"
BUILD_DIR="${ROOT}/tv-app/build/offline-apk"
OUT_DIR="${ROOT}/output/tv-app"
APK_NAME="ChuDauHop-TuLap-TV-v1.0.1.apk"

# Local sideload testing keystore only (never used for Play Store production releases).
KEYSTORE="${TV_KEYSTORE_PATH:-${HOME}/.android/chudauhop-tv-sideload.jks}"
KEY_ALIAS="${TV_KEY_ALIAS:-chudauhop_tv}"
KEY_PASS="${TV_KEYSTORE_PASS:-chudauhop2026}"

if [[ "${1:-}" == "--regen" ]] || [[ ! -f "${APP_MAIN}/assets/episodes/tap-01/intro.mp4" ]] || [[ ! -f "${APP_MAIN}/assets/catalog.json" ]]; then
  echo "=== [1/7] Generating TV assets & catalog ==="
  python3 "${ROOT}/scripts/generate-tv-assets.py"
else
  echo "=== [1/7] Reusing existing TV assets (pass --regen to rebuild) ==="
fi

echo "=== [2/7] Running CoreLogicTest on desktop JVM ==="
rm -rf "${BUILD_DIR}"
mkdir -p "${BUILD_DIR}/test-classes" "${BUILD_DIR}/gen" "${BUILD_DIR}/classes" "${BUILD_DIR}/dex" "${OUT_DIR}"

javac --release 11 -encoding UTF-8 -d "${BUILD_DIR}/test-classes" \
  "${APP_MAIN}/java/com/chudauhop/tulap/tv/util/MiniJson.java" \
  "${APP_MAIN}/java/com/chudauhop/tulap/tv/model/Episode.java" \
  "${APP_MAIN}/java/com/chudauhop/tulap/tv/model/KidProfile.java" \
  "${APP_MAIN}/java/com/chudauhop/tulap/tv/data/KeyValueStore.java" \
  "${APP_MAIN}/java/com/chudauhop/tulap/tv/data/CatalogParser.java" \
  "${APP_MAIN}/java/com/chudauhop/tulap/tv/data/ProfileManager.java" \
  "${TEST_SRC}/com/chudauhop/tulap/tv/CoreLogicTest.java"

FEED_CAT="${OUT_DIR}/feed-catalog.json"
if [[ -f "${FEED_CAT}" ]]; then
  java -cp "${BUILD_DIR}/test-classes" com.chudauhop.tulap.tv.CoreLogicTest "${APP_MAIN}/assets/catalog.json" "${FEED_CAT}"
else
  java -cp "${BUILD_DIR}/test-classes" com.chudauhop.tulap.tv.CoreLogicTest "${APP_MAIN}/assets/catalog.json"
fi

echo "=== [3/7] Compiling Android resources with aapt2 ==="
"${AAPT2}" compile --dir "${APP_MAIN}/res" -o "${BUILD_DIR}/res.zip"
"${AAPT2}" link \
  -o "${BUILD_DIR}/base-unsigned.apk" \
  -I "${PLATFORM_JAR}" \
  --manifest "${APP_MAIN}/AndroidManifest.xml" \
  --java "${BUILD_DIR}/gen" \
  -A "${APP_MAIN}/assets" \
  -0 .mp4 -0 .wav \
  --min-sdk-version 24 \
  --target-sdk-version 36 \
  --version-code 2 \
  --version-name 1.0.1 \
  --auto-add-overlay \
  "${BUILD_DIR}/res.zip"

echo "=== [4/7] Compiling Java sources against android-36 ==="
mapfile -t JAVA_FILES < <(find "${APP_MAIN}/java" "${BUILD_DIR}/gen" -name "*.java" | sort)
javac -source 11 -target 11 -encoding UTF-8 \
  -Xlint:deprecation \
  -cp "${PLATFORM_JAR}" \
  -d "${BUILD_DIR}/classes" \
  "${JAVA_FILES[@]}"

echo "=== [5/7] Dexing classes with d8 (min-api 24) ==="
mapfile -t CLASS_FILES < <(find "${BUILD_DIR}/classes" -name "*.class" | sort)
"${D8}" --release --min-api 24 --lib "${PLATFORM_JAR}" \
  --output "${BUILD_DIR}/dex" "${CLASS_FILES[@]}"

cp "${BUILD_DIR}/base-unsigned.apk" "${BUILD_DIR}/with-dex.apk"
zip -j -u "${BUILD_DIR}/with-dex.apk" "${BUILD_DIR}/dex/classes.dex"

echo "=== [6/7] Zipaligning & signing APK ==="
"${ZIPALIGN}" -f -p 4 "${BUILD_DIR}/with-dex.apk" "${BUILD_DIR}/aligned.apk"
"${ZIPALIGN}" -c -p 4 "${BUILD_DIR}/aligned.apk"

if [[ ! -f "${KEYSTORE}" ]]; then
  mkdir -p "${KEYSTORE_DIR}"
  keytool -genkeypair -v \
    -keystore "${KEYSTORE}" \
    -storetype JKS \
    -alias "${KEY_ALIAS}" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "${KEY_PASS}" -keypass "${KEY_PASS}" \
    -dname "CN=Chu Dau Hop TV, OU=Kids Education, O=Chu Dau Hop, C=VN"
fi

FINAL_APK="${OUT_DIR}/${APK_NAME}"
"${APKSIGNER}" sign \
  --ks "${KEYSTORE}" \
  --ks-key-alias "${KEY_ALIAS}" \
  --ks-pass "pass:${KEY_PASS}" \
  --key-pass "pass:${KEY_PASS}" \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "${FINAL_APK}" \
  "${BUILD_DIR}/aligned.apk"

echo "=== [7/7] Verifying final APK ==="
"${APKSIGNER}" verify --verbose --print-certs "${FINAL_APK}"
echo "--- BADGING ---"
"${AAPT2}" dump badging "${FINAL_APK}" | head -n 45
echo "--- ARCHIVE COMPRESSION CHECK ---"
unzip -v "${FINAL_APK}" | grep -E "resources\.arsc|\.mp4|\.wav|classes\.dex|tv_banner"
ls -lh "${FINAL_APK}"
echo "SUCCESS: ${FINAL_APK}"

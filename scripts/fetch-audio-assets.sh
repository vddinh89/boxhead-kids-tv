#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BASE="https://raw.githubusercontent.com/doorlessai/stickman-video-director/main/skills/directing-stickman-videos/assets/b-audio-library"

mkdir -p "$ROOT/assets/audio/kids"

download_if_missing() {
  local rel_url="$1"
  local dest="$2"
  if [[ ! -s "$dest" ]]; then
    echo "Downloading $(basename "$dest") ..."
    curl -sSLf "$BASE/$rel_url" -o "$dest"
  fi
}

# Shared Foley base assets
download_if_missing "audio/kenney-impact/footstep_concrete_000.ogg" "$ROOT/assets/audio/footstep_concrete_000.ogg"
download_if_missing "audio/kenney-impact/footstep_concrete_001.ogg" "$ROOT/assets/audio/footstep_concrete_001.ogg"
download_if_missing "audio/kenney-impact/footstep_concrete_002.ogg" "$ROOT/assets/audio/footstep_concrete_002.ogg"
download_if_missing "audio/kenney-impact/footstep_concrete_003.ogg" "$ROOT/assets/audio/footstep_concrete_003.ogg"
download_if_missing "audio/kenney-impact/footstep_concrete_004.ogg" "$ROOT/assets/audio/footstep_concrete_004.ogg"
download_if_missing "audio/pauliuw-dog/Dog/Dog%20Bark%201.wav" "$ROOT/assets/audio/dog_bark_1.wav"
download_if_missing "audio/pauliuw-dog/Dog/Dog%20Bark%202.wav" "$ROOT/assets/audio/dog_bark_2.wav"
download_if_missing "audio/kenney-impact/impactBell_heavy_000.ogg" "$ROOT/assets/audio/impactBell_heavy_000.ogg"
download_if_missing "audio/kenney-interface/switch_001.ogg" "$ROOT/assets/audio/switch_001.ogg"

# Kids upbeat BGM & cartoon SFX
download_if_missing "audio/music/bgm-carefree.mp3" "$ROOT/assets/audio/kids/bgm-carefree.mp3"
download_if_missing "audio/music/bgm-easy-lemon.mp3" "$ROOT/assets/audio/kids/bgm-easy-lemon.mp3"
download_if_missing "audio/aeva-boing/boing.flac" "$ROOT/assets/audio/kids/boing.flac"
download_if_missing "audio/bart-squeak-toys/squeak%20toy/squeak%20toy%20-%20squeak1.wav" "$ROOT/assets/audio/kids/squeak1.wav"
download_if_missing "audio/kenney-interface/bong_001.ogg" "$ROOT/assets/audio/kids/bong_001.ogg"
download_if_missing "audio/kenney-interface/confirmation_002.ogg" "$ROOT/assets/audio/kids/confirmation_002.ogg"
download_if_missing "audio/kenney-interface/drop_002.ogg" "$ROOT/assets/audio/kids/drop_002.ogg"
download_if_missing "audio/kenney-interface/pluck_001.ogg" "$ROOT/assets/audio/kids/pluck_001.ogg"

echo "All audio assets ready under $ROOT/assets/audio/"
ls -lh "$ROOT/assets/audio/kids/"

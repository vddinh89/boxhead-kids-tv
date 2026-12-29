package com.chudauhop.tulap.tv.data;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;

import com.chudauhop.tulap.tv.model.Episode;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;

/**
 * Loads bundled offline catalog.json, overlays cached remote catalog JSON,
 * and supports async HTTPS catalog refresh without rebuilding the TV app.
 */
public final class CatalogRepository {
    private static final String KEY_CACHED_REMOTE_JSON = "cached_remote_catalog_json";
    private static final String BUNDLED_PATH = "catalog.json";
    private static final int TIMEOUT_MS = 10000;
    private static final int MAX_BYTES = 512 * 1024;

    public interface RefreshCallback {
        void onResult(boolean ok, String message, List<Episode> episodes);
    }

    private final Context appContext;
    private final KeyValueStore store;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    public CatalogRepository(Context context, KeyValueStore store) {
        this.appContext = context.getApplicationContext();
        this.store = store;
    }

    public List<Episode> loadEpisodes() {
        List<Episode> bundled = loadBundled();
        String cachedRemote = store.getString(KEY_CACHED_REMOTE_JSON, "");
        if (cachedRemote == null || cachedRemote.trim().isEmpty()) {
            return bundled;
        }
        try {
            List<Episode> remote = CatalogParser.parseEpisodes(cachedRemote, true);
            return CatalogParser.mergeCatalogs(bundled, remote);
        } catch (RuntimeException ex) {
            return bundled;
        }
    }

    public List<Episode> loadBundled() {
        try (InputStream is = appContext.getAssets().open(BUNDLED_PATH)) {
            String json = readAllUtf8(is);
            return CatalogParser.parseEpisodes(json, false);
        } catch (IOException | RuntimeException ex) {
            return Collections.emptyList();
        }
    }

    public void refreshRemoteAsync(String httpsUrl, RefreshCallback callback) {
        if (!CatalogParser.isAllowedHttpsUrl(httpsUrl)) {
            mainHandler.post(() -> callback.onResult(false, "Chỉ hỗ trợ đường dẫn HTTPS an toàn.", loadEpisodes()));
            return;
        }
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URI(httpsUrl.trim()).toURL();
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(TIMEOUT_MS);
                conn.setReadTimeout(TIMEOUT_MS);
                conn.setInstanceFollowRedirects(true);
                conn.setRequestProperty("Accept", "application/json");
                int code = conn.getResponseCode();
                if (code < 200 || code >= 300) {
                    postFail(callback, "Máy chủ trả mã lỗi HTTP " + code);
                    return;
                }
                // Guard against redirect downgrade to plain HTTP
                if (!"https".equalsIgnoreCase(conn.getURL().getProtocol())) {
                    postFail(callback, "Từ chối chuyển hướng HTTP không mã hóa.");
                    return;
                }
                String body = readLimitedUtf8(conn.getInputStream());
                List<Episode> remote = CatalogParser.parseEpisodes(body, true);
                if (remote.isEmpty()) {
                    postFail(callback, "File JSON không có danh sách tập hợp lệ.");
                    return;
                }
                store.putString(KEY_CACHED_REMOTE_JSON, body);
                List<Episode> merged = CatalogParser.mergeCatalogs(loadBundled(), remote);
                int playableCount = 0;
                for (Episode e : merged) {
                    if (e.isPlayable()) playableCount++;
                }
                final int pc = playableCount;
                mainHandler.post(() -> callback.onResult(
                        true,
                        "Đã đồng bộ! Hiện có " + pc + "/" + merged.size() + " tập sẵn sàng xem.",
                        merged
                ));
            } catch (Exception ex) {
                postFail(callback, "Không tải được danh mục: " + ex.getMessage());
            } finally {
                if (conn != null) conn.disconnect();
            }
        }, "catalog-sync").start();
    }

    private void postFail(RefreshCallback callback, String message) {
        List<Episode> current = loadEpisodes();
        mainHandler.post(() -> callback.onResult(false, message, current));
    }

    private static String readAllUtf8(InputStream is) throws IOException {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
            String line;
            while ((line = br.readLine()) != null) {
                sb.append(line).append('\n');
            }
        }
        return sb.toString();
    }

    private static String readLimitedUtf8(InputStream is) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int total = 0;
        int n;
        try (InputStream in = is) {
            while ((n = in.read(buf)) != -1) {
                total += n;
                if (total > MAX_BYTES) {
                    throw new IOException("Catalog JSON vượt quá 512KB");
                }
                out.write(buf, 0, n);
            }
        }
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }
}

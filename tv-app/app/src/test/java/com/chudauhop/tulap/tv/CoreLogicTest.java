package com.chudauhop.tulap.tv;

import com.chudauhop.tulap.tv.data.CatalogParser;
import com.chudauhop.tulap.tv.data.KeyValueStore;
import com.chudauhop.tulap.tv.data.ProfileManager;
import com.chudauhop.tulap.tv.model.Episode;
import com.chudauhop.tulap.tv.util.MiniJson;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * Pure-JVM unit tests for JSON parsing, catalog merging, profiles, stars, timer, and parent gate.
 */
public final class CoreLogicTest {
    private static final class InMemoryStore implements KeyValueStore {
        private final Map<String, String> strings = new HashMap<>();
        private final Map<String, Integer> ints = new HashMap<>();

        @Override public String getString(String key, String defaultValue) {
            return strings.containsKey(key) ? strings.get(key) : defaultValue;
        }
        @Override public void putString(String key, String value) {
            strings.put(key, value);
        }
        @Override public int getInt(String key, int defaultValue) {
            return ints.containsKey(key) ? ints.get(key) : defaultValue;
        }
        @Override public void putInt(String key, int value) {
            ints.put(key, value);
        }
    }

    private static void assertTrue(boolean cond, String msg) {
        if (!cond) throw new AssertionError("FAIL: " + msg);
    }

    private static void assertEq(Object expected, Object actual, String msg) {
        if (expected == null ? actual != null : !expected.equals(actual)) {
            throw new AssertionError("FAIL: " + msg + " (expected=" + expected + ", actual=" + actual + ")");
        }
    }

    public static void main(String[] args) throws Exception {
        String catalogPath = args.length > 0 ? args[0] : "tv-app/app/src/main/assets/catalog.json";

        // 1. MiniJson Vietnamese roundtrip & escaped quotes
        String sample = "{\"title\":\"Bí Mật \\\"5 Phút Nữa\\\"\",\"count\":15,\"ok\":true,\"arr\":[1,2,3]}";
        Map<String, Object> parsed = MiniJson.parseObject(sample);
        assertEq("Bí Mật \"5 Phút Nữa\"", parsed.get("title"), "MiniJson escaped quotes & UTF-8");
        assertEq(15L, parsed.get("count"), "MiniJson int parse");
        assertEq(Boolean.TRUE, parsed.get("ok"), "MiniJson bool parse");
        String reEncoded = MiniJson.stringify(parsed);
        Map<String, Object> reparsed = MiniJson.parseObject(reEncoded);
        assertEq(parsed.get("title"), reparsed.get("title"), "MiniJson roundtrip title");

        // 2. Parse real generated catalog.json
        String catalogJson = new String(Files.readAllBytes(Paths.get(catalogPath)), StandardCharsets.UTF_8);
        List<Episode> bundled = CatalogParser.parseEpisodes(catalogJson, false);
        assertEq(15, bundled.size(), "catalog.json must have 15 episodes");
        Episode ep1 = bundled.get(0);
        assertEq(1, ep1.episode, "first episode is 1");
        assertTrue(ep1.isPlayable(), "episode 1 must be playable offline");
        assertTrue(ep1.introSource.startsWith("asset://"), "episode 1 intro must use asset://");
        for (Episode e : bundled) {
            assertTrue(!e.title.isEmpty(), "episode title non-empty: " + e.episode);
            assertTrue(!e.moralSummary.isEmpty(), "moralSummary non-empty: " + e.episode);
            assertTrue(!e.choiceALabel.isEmpty(), "choiceALabel non-empty: " + e.episode);
            assertTrue(!e.choiceBLabel.isEmpty(), "choiceBLabel non-empty: " + e.episode);
            assertTrue(!e.badgeTitle.isEmpty(), "badgeTitle non-empty: " + e.episode);
        }
        assertTrue(!bundled.get(1).isPlayable(), "episode 2 starts upcoming offline");

        // 3. Merge remote catalog (unlock Ep 2 over HTTPS, reject plain HTTP, keep Ep 1 offline)
        String remoteJson = "{"
                + "\"episodes\":["
                + "  {\"episode\":1,\"playable\":false,\"introSource\":\"http://bad.example/1.mp4\"},"
                + "  {\"episode\":2,\"playable\":true,\"introSource\":\"https://cdn.example/2/intro.mp4\","
                + "   \"branchASource\":\"https://cdn.example/2/a.mp4\","
                + "   \"branchBSource\":\"https://cdn.example/2/b.mp4\"},"
                + "  {\"episode\":3,\"playable\":true,\"introSource\":\"http://insecure.example/3/intro.mp4\","
                + "   \"branchASource\":\"http://insecure.example/3/a.mp4\","
                + "   \"branchBSource\":\"http://insecure.example/3/b.mp4\"}"
                + "]}";
        List<Episode> remote = CatalogParser.parseEpisodes(remoteJson, true);
        List<Episode> merged = CatalogParser.mergeCatalogs(bundled, remote);
        assertEq(15, merged.size(), "merged retains 15 episodes");
        assertTrue(merged.get(0).isPlayable(), "Ep 1 stays offline playable despite bad remote");
        assertTrue(merged.get(0).introSource.startsWith("asset://"), "Ep 1 keeps asset:// intro");
        assertTrue(merged.get(1).isPlayable(), "Ep 2 unlocked via HTTPS remote");
        assertTrue(!merged.get(2).isPlayable(), "Ep 3 rejected because URL was plain HTTP");

        // 4. ProfileManager multi-kid isolation, star deduplication, watch timer & rollover
        InMemoryStore store = new InMemoryStore();
        ProfileManager pm = new ProfileManager(store);
        assertEq("Bé Ngoan", pm.getActiveProfile().name, "default profile created");
        assertTrue(pm.awardStar(1), "awarding star 1 first time returns true");
        assertTrue(!pm.awardStar(1), "awarding star 1 twice returns false");
        assertEq(1, pm.getActiveProfile().starCount(), "star count is 1");

        pm.addPresetProfile("Bé Bi", "🐻");
        assertEq("Bé Bi", pm.getActiveProfile().name, "switched to Bé Bi");
        assertEq(0, pm.getActiveProfile().starCount(), "new profile starts with 0 stars");
        pm.awardStar(2);
        assertTrue(pm.hasStar(2) && !pm.hasStar(1), "profile stars isolated");

        // Watch timer + rollover
        pm.setDailyLimitMinutes(10);
        assertTrue(!pm.isDailyLimitReached("2026-12-29"), "not reached at 0s");
        pm.addWatchedSeconds("2026-12-29", 599);
        assertTrue(!pm.isDailyLimitReached("2026-12-29"), "not reached at 599s");
        pm.addWatchedSeconds("2026-12-29", 1);
        assertTrue(pm.isDailyLimitReached("2026-12-29"), "reached at 600s");
        assertTrue(!pm.isDailyLimitReached("2026-12-30"), "resets automatically next day");

        // Remote feed HTTPS enforcement & built-in default
        assertEq(ProfileManager.DEFAULT_REMOTE_FEED_URL, pm.getRemoteFeedUrl(), "defaults to vddinh89/boxhead-kids-tv main/docs");
        assertTrue(!pm.setRemoteFeedUrl("http://not-https.example/catalog.json"), "rejects http feed URL");
        assertTrue(pm.setRemoteFeedUrl("https://ok.example/catalog.json"), "accepts https feed URL");
        assertEq("https://ok.example/catalog.json", pm.getRemoteFeedUrl(), "updated custom https feed URL");
        assertTrue(pm.setRemoteFeedUrl(""), "allows clearing to offline-only");
        assertEq("", pm.getRemoteFeedUrl(), "cleared feed URL is empty");
        pm.resetRemoteFeedUrlToDefault();
        assertEq(ProfileManager.DEFAULT_REMOTE_FEED_URL, pm.getRemoteFeedUrl(), "reset restores default feed URL");

        // Optional: validate live docs/catalog.json generated by publish-tv-episode.py
        if (args.length > 1) {
            String feedJson = new String(Files.readAllBytes(Paths.get(args[1])), StandardCharsets.UTF_8);
            List<Episode> feedEps = CatalogParser.parseEpisodes(feedJson, true);
            assertEq(15, feedEps.size(), "docs/catalog.json must have 15 episodes");
            Episode f1 = feedEps.get(0);
            assertTrue(f1.isPlayable(), "docs/catalog.json Ep 1 must be playable");
            assertTrue(f1.introSource.startsWith("https://raw.githubusercontent.com/vddinh89/boxhead-kids-tv/main/docs/"),
                    "docs Ep 1 intro URL must point to boxhead-kids-tv main/docs");
            assertTrue(f1.thumbUrl.startsWith("https://raw.githubusercontent.com/vddinh89/boxhead-kids-tv/main/docs/"),
                    "docs Ep 1 thumbUrl must point to boxhead-kids-tv main/docs");
            System.out.println("  [extra] Live main/docs/catalog.json validated OK (15 episodes, Ep 1 HTTPS playable)");
        }

        // 5. Parent Gate math challenge validity
        Random rng = new Random(42);
        for (int i = 0; i < 20; i++) {
            ProfileManager.MathChallenge mc = ProfileManager.MathChallenge.create(rng);
            int hits = 0;
            for (int opt : mc.options) {
                if (mc.isCorrect(opt)) hits++;
            }
            assertEq(1, hits, "math challenge has exactly 1 right option");
        }

        System.out.println("CoreLogicTest PASSED (5/5 suites, real 15-episode catalog verified)");
    }
}

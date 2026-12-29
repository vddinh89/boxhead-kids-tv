package com.chudauhop.tulap.tv.data;

import com.chudauhop.tulap.tv.model.KidProfile;
import com.chudauhop.tulap.tv.util.MiniJson;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

/**
 * Manages local kid profiles, earned "Ngôi Sao Tự Lập" stars, daily watch limits,
 * remote feed URL configuration, and the Families-compliant math Parent Gate.
 */
public final class ProfileManager {
    private static final String KEY_PROFILES_JSON = "profiles_json";
    private static final String KEY_ACTIVE_PROFILE = "active_profile_id";
    private static final String KEY_DAILY_LIMIT_MIN = "daily_limit_minutes";
    private static final String KEY_WATCH_DATE = "watch_date";
    private static final String KEY_WATCH_SECONDS = "watch_seconds";
    private static final String KEY_REMOTE_FEED_URL = "remote_feed_url";

    public static final String DEFAULT_REMOTE_FEED_URL =
            "https://raw.githubusercontent.com/vddinh89/boxhead-kids-tv/main/docs/catalog.json";
    public static final int DEFAULT_DAILY_LIMIT_MIN = 20;

    private final KeyValueStore store;
    private final List<KidProfile> profiles = new ArrayList<>();
    private String activeProfileId;

    public ProfileManager(KeyValueStore store) {
        this.store = store;
        load();
    }

    @SuppressWarnings("unchecked")
    private void load() {
        profiles.clear();
        String json = store.getString(KEY_PROFILES_JSON, "");
        if (json != null && !json.trim().isEmpty()) {
            try {
                Map<String, Object> root = MiniJson.parseObject(json);
                Object arr = root.get("profiles");
                if (arr instanceof List) {
                    for (Object item : (List<Object>) arr) {
                        if (!(item instanceof Map)) continue;
                        Map<String, Object> m = (Map<String, Object>) item;
                        String id = String.valueOf(m.get("id"));
                        String name = String.valueOf(m.get("name"));
                        String avatar = String.valueOf(m.get("avatar"));
                        Set<Integer> stars = new LinkedHashSet<>();
                        Object sObj = m.get("stars");
                        if (sObj instanceof List) {
                            for (Object n : (List<Object>) sObj) {
                                if (n instanceof Number) {
                                    stars.add(((Number) n).intValue());
                                }
                            }
                        }
                        profiles.add(new KidProfile(id, name, avatar, stars));
                    }
                }
            } catch (RuntimeException ignored) {
                profiles.clear();
            }
        }
        if (profiles.isEmpty()) {
            profiles.add(new KidProfile("be_ngoan", "Bé Ngoan", "🐶", new LinkedHashSet<>()));
            save();
        }
        activeProfileId = store.getString(KEY_ACTIVE_PROFILE, profiles.get(0).id);
        if (findById(activeProfileId) == null) {
            activeProfileId = profiles.get(0).id;
            store.putString(KEY_ACTIVE_PROFILE, activeProfileId);
        }
    }

    private void save() {
        List<Object> arr = new ArrayList<>();
        for (KidProfile p : profiles) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", p.id);
            m.put("name", p.name);
            m.put("avatar", p.avatarEmoji);
            List<Object> stars = new ArrayList<>();
            for (Integer ep : p.getEarnedStars()) {
                stars.add(ep);
            }
            m.put("stars", stars);
            arr.add(m);
        }
        Map<String, Object> root = new LinkedHashMap<>();
        root.put("profiles", arr);
        store.putString(KEY_PROFILES_JSON, MiniJson.stringify(root));
    }

    public List<KidProfile> getProfiles() {
        return Collections.unmodifiableList(profiles);
    }

    public KidProfile getActiveProfile() {
        KidProfile p = findById(activeProfileId);
        return p != null ? p : profiles.get(0);
    }

    public void setActiveProfile(String id) {
        if (findById(id) != null) {
            activeProfileId = id;
            store.putString(KEY_ACTIVE_PROFILE, id);
        }
    }

    public KidProfile addPresetProfile(String name, String avatarEmoji) {
        for (KidProfile existing : profiles) {
            if (existing.name.equalsIgnoreCase(name)) {
                setActiveProfile(existing.id);
                return existing;
            }
        }
        String id = "kid_" + (profiles.size() + 1) + "_" + Math.abs(name.hashCode() % 1000);
        KidProfile created = new KidProfile(id, name, avatarEmoji, new LinkedHashSet<>());
        profiles.add(created);
        save();
        setActiveProfile(created.id);
        return created;
    }

    public boolean awardStar(int episodeNumber) {
        boolean newlyEarned = getActiveProfile().awardStar(episodeNumber);
        if (newlyEarned) {
            save();
        }
        return newlyEarned;
    }

    public boolean hasStar(int episodeNumber) {
        return getActiveProfile().hasStar(episodeNumber);
    }

    public int getDailyLimitMinutes() {
        return store.getInt(KEY_DAILY_LIMIT_MIN, DEFAULT_DAILY_LIMIT_MIN);
    }

    public void setDailyLimitMinutes(int minutes) {
        int clamped = Math.max(0, Math.min(180, minutes));
        store.putInt(KEY_DAILY_LIMIT_MIN, clamped);
    }

    public int getWatchedSecondsToday(String dateKey) {
        String savedDate = store.getString(KEY_WATCH_DATE, "");
        if (!dateKey.equals(savedDate)) {
            return 0;
        }
        return Math.max(0, store.getInt(KEY_WATCH_SECONDS, 0));
    }

    public void addWatchedSeconds(String dateKey, int seconds) {
        if (seconds <= 0) return;
        String savedDate = store.getString(KEY_WATCH_DATE, "");
        int base = dateKey.equals(savedDate) ? Math.max(0, store.getInt(KEY_WATCH_SECONDS, 0)) : 0;
        store.putString(KEY_WATCH_DATE, dateKey);
        store.putInt(KEY_WATCH_SECONDS, base + seconds);
    }

    public void resetWatchedToday(String dateKey) {
        store.putString(KEY_WATCH_DATE, dateKey);
        store.putInt(KEY_WATCH_SECONDS, 0);
    }

    public boolean isDailyLimitReached(String dateKey) {
        int limitMin = getDailyLimitMinutes();
        if (limitMin <= 0) return false; // 0 = unlimited
        return getWatchedSecondsToday(dateKey) >= limitMin * 60;
    }

    public String getRemoteFeedUrl() {
        return store.getString(KEY_REMOTE_FEED_URL, DEFAULT_REMOTE_FEED_URL);
    }

    public void resetRemoteFeedUrlToDefault() {
        store.putString(KEY_REMOTE_FEED_URL, DEFAULT_REMOTE_FEED_URL);
    }

    public boolean setRemoteFeedUrl(String url) {
        String trimmed = url == null ? "" : url.trim();
        if (trimmed.isEmpty()) {
            store.putString(KEY_REMOTE_FEED_URL, "");
            return true;
        }
        if (!CatalogParser.isAllowedHttpsUrl(trimmed)) {
            return false;
        }
        store.putString(KEY_REMOTE_FEED_URL, trimmed);
        return true;
    }

    private KidProfile findById(String id) {
        for (KidProfile p : profiles) {
            if (p.id.equals(id)) return p;
        }
        return null;
    }

    /**
     * Adult math verification gate required by Google Play Families Policy.
     */
    public static final class MathChallenge {
        public final int a;
        public final int b;
        public final int answer;
        public final int[] options;

        public MathChallenge(int a, int b, int answer, int[] options) {
            this.a = a;
            this.b = b;
            this.answer = answer;
            this.options = options;
        }

        public String prompt() {
            return a + " × " + b + " = ?";
        }

        public boolean isCorrect(int choice) {
            return choice == answer;
        }

        public static MathChallenge create(Random rng) {
            int a = 4 + rng.nextInt(6); // 4..9
            int b = 3 + rng.nextInt(6); // 3..8
            int ans = a * b;
            int d1 = ans + (rng.nextBoolean() ? 3 : -3);
            int d2 = ans + (rng.nextBoolean() ? 6 : -5);
            int d3 = ans + (rng.nextBoolean() ? 4 : -4);
            if (d1 == ans || d1 <= 0) d1 = ans + 7;
            if (d2 == ans || d2 == d1 || d2 <= 0) d2 = ans + 9;
            if (d3 == ans || d3 == d1 || d3 == d2 || d3 <= 0) d3 = ans + 11;
            int[] opts = new int[]{ans, d1, d2, d3};
            // Fisher-Yates shuffle
            for (int i = opts.length - 1; i > 0; i--) {
                int j = rng.nextInt(i + 1);
                int tmp = opts[i];
                opts[i] = opts[j];
                opts[j] = tmp;
            }
            return new MathChallenge(a, b, ans, opts);
        }
    }
}

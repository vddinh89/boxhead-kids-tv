package com.chudauhop.tulap.tv.data;

import com.chudauhop.tulap.tv.model.Episode;
import com.chudauhop.tulap.tv.util.MiniJson;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Parses and safely merges bundled + remote episode catalogs.
 * Enforces HTTPS-only for remote video/thumbnail URLs and never breaks offline bundled episodes.
 */
public final class CatalogParser {
    private CatalogParser() {}

    @SuppressWarnings("unchecked")
    public static List<Episode> parseEpisodes(String json, boolean remoteOnlyHttps) {
        if (json == null || json.trim().isEmpty()) {
            return Collections.emptyList();
        }
        Map<String, Object> root = MiniJson.parseObject(json);
        Object epsObj = root.get("episodes");
        if (!(epsObj instanceof List)) {
            return Collections.emptyList();
        }
        List<Episode> out = new ArrayList<>();
        for (Object item : (List<Object>) epsObj) {
            if (!(item instanceof Map)) continue;
            Map<String, Object> m = (Map<String, Object>) item;
            int epNum = asInt(m.get("episode"), 0);
            if (epNum <= 0) continue;

            String intro = sanitizeSource(asString(m.get("introSource")), remoteOnlyHttps);
            String branchA = sanitizeSource(asString(m.get("branchASource")), remoteOnlyHttps);
            String branchB = sanitizeSource(asString(m.get("branchBSource")), remoteOnlyHttps);
            String thumbUrl = sanitizeHttpsOnly(asString(m.get("thumbUrl")));
            boolean playableFlag = asBool(m.get("playable"), false);

            out.add(new Episode(
                    epNum,
                    asString(m.get("slug")),
                    asString(m.get("title")),
                    asString(m.get("habit")),
                    asString(m.get("dilemma")),
                    asString(m.get("room")),
                    asString(m.get("badgeTitle")),
                    asString(m.get("moralSummary")),
                    asString(m.get("choiceALabel")),
                    asString(m.get("choiceBLabel")),
                    asString(m.get("bgmCredit")),
                    asInt(m.get("durationSec"), 70),
                    playableFlag,
                    remoteOnlyHttps ? "" : asString(m.get("thumbDrawable")),
                    thumbUrl,
                    intro,
                    branchA,
                    branchB
            ));
        }
        Collections.sort(out, Comparator.comparingInt(e -> e.episode));
        return out;
    }

    /**
     * Merges remote episodes over bundled ones.
     * Bundled offline episodes (asset://) remain playable even if remote JSON omits or fails validation.
     */
    public static List<Episode> mergeCatalogs(List<Episode> bundled, List<Episode> remote) {
        Map<Integer, Episode> merged = new LinkedHashMap<>();
        if (bundled != null) {
            for (Episode e : bundled) {
                merged.put(e.episode, e);
            }
        }
        if (remote != null) {
            for (Episode r : remote) {
                Episode base = merged.get(r.episode);
                if (base == null) {
                    merged.put(r.episode, r);
                    continue;
                }
                boolean baseOffline = base.isPlayable() && base.introSource.startsWith("asset://");
                if (baseOffline && !r.isPlayable()) {
                    // Preserve offline bundled episode intact
                    continue;
                }
                if (baseOffline) {
                    // Keep offline clips/thumbDrawable intact, allow metadata refresh only
                    merged.put(r.episode, new Episode(
                            base.episode,
                            pick(r.slug, base.slug),
                            pick(r.title, base.title),
                            pick(r.habit, base.habit),
                            pick(r.dilemma, base.dilemma),
                            pick(r.room, base.room),
                            pick(r.badgeTitle, base.badgeTitle),
                            pick(r.moralSummary, base.moralSummary),
                            pick(r.choiceALabel, base.choiceALabel),
                            pick(r.choiceBLabel, base.choiceBLabel),
                            pick(r.bgmCredit, base.bgmCredit),
                            r.durationSec > 0 ? r.durationSec : base.durationSec,
                            true,
                            base.thumbDrawable,
                            base.thumbUrl,
                            base.introSource,
                            base.branchASource,
                            base.branchBSource
                    ));
                } else {
                    // Merge remote stream URLs onto existing metadata
                    String intro = pick(r.introSource, base.introSource);
                    String brA = pick(r.branchASource, base.branchASource);
                    String brB = pick(r.branchBSource, base.branchBSource);
                    boolean playable = r.playableFlag && !intro.isEmpty() && !brA.isEmpty() && !brB.isEmpty();
                    merged.put(r.episode, new Episode(
                            base.episode,
                            pick(r.slug, base.slug),
                            pick(r.title, base.title),
                            pick(r.habit, base.habit),
                            pick(r.dilemma, base.dilemma),
                            pick(r.room, base.room),
                            pick(r.badgeTitle, base.badgeTitle),
                            pick(r.moralSummary, base.moralSummary),
                            pick(r.choiceALabel, base.choiceALabel),
                            pick(r.choiceBLabel, base.choiceBLabel),
                            pick(r.bgmCredit, base.bgmCredit),
                            r.durationSec > 0 ? r.durationSec : base.durationSec,
                            playable,
                            base.thumbDrawable,
                            pick(r.thumbUrl, base.thumbUrl),
                            intro,
                            brA,
                            brB
                    ));
                }
            }
        }
        List<Episode> sorted = new ArrayList<>(merged.values());
        Collections.sort(sorted, Comparator.comparingInt(e -> e.episode));
        return sorted;
    }

    public static boolean isAllowedHttpsUrl(String url) {
        return url != null && url.trim().toLowerCase().startsWith("https://");
    }

    private static String sanitizeSource(String s, boolean remoteOnlyHttps) {
        if (s == null) return "";
        String t = s.trim();
        if (t.isEmpty()) return "";
        if (t.startsWith("https://")) return t;
        if (!remoteOnlyHttps && t.startsWith("asset://")) return t;
        return "";
    }

    private static String sanitizeHttpsOnly(String s) {
        if (s == null) return "";
        String t = s.trim();
        return t.startsWith("https://") ? t : "";
    }

    private static String pick(String preferred, String fallback) {
        return (preferred != null && !preferred.isEmpty()) ? preferred : fallback;
    }

    private static String asString(Object o) {
        return o == null ? "" : String.valueOf(o);
    }

    private static int asInt(Object o, int fallback) {
        if (o instanceof Number) return ((Number) o).intValue();
        try {
            return o == null ? fallback : Integer.parseInt(String.valueOf(o).trim());
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }

    private static boolean asBool(Object o, boolean fallback) {
        if (o instanceof Boolean) return (Boolean) o;
        if (o instanceof String) return Boolean.parseBoolean((String) o);
        return fallback;
    }
}

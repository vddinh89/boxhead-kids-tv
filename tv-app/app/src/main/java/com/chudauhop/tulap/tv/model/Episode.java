package com.chudauhop.tulap.tv.model;

/**
 * Immutable model representing one interactive episode in the TV catalog.
 */
public final class Episode {
    public final int episode;
    public final String slug;
    public final String title;
    public final String habit;
    public final String dilemma;
    public final String room;
    public final String badgeTitle;
    public final String moralSummary;
    public final String choiceALabel;
    public final String choiceBLabel;
    public final String bgmCredit;
    public final int durationSec;
    public final boolean playableFlag;
    public final String thumbDrawable;
    public final String thumbUrl;
    public final String introSource;
    public final String branchASource;
    public final String branchBSource;

    public Episode(
            int episode,
            String slug,
            String title,
            String habit,
            String dilemma,
            String room,
            String badgeTitle,
            String moralSummary,
            String choiceALabel,
            String choiceBLabel,
            String bgmCredit,
            int durationSec,
            boolean playableFlag,
            String thumbDrawable,
            String thumbUrl,
            String introSource,
            String branchASource,
            String branchBSource) {
        this.episode = episode;
        this.slug = nonNull(slug);
        this.title = nonNull(title);
        this.habit = nonNull(habit);
        this.dilemma = nonNull(dilemma);
        this.room = nonNull(room);
        this.badgeTitle = nonNull(badgeTitle);
        this.moralSummary = nonNull(moralSummary);
        this.choiceALabel = nonNull(choiceALabel);
        this.choiceBLabel = nonNull(choiceBLabel);
        this.bgmCredit = nonNull(bgmCredit);
        this.durationSec = durationSec;
        this.playableFlag = playableFlag;
        this.thumbDrawable = nonNull(thumbDrawable);
        this.thumbUrl = nonNull(thumbUrl);
        this.introSource = nonNull(introSource);
        this.branchASource = nonNull(branchASource);
        this.branchBSource = nonNull(branchBSource);
    }

    public boolean isPlayable() {
        return playableFlag
                && !introSource.isEmpty()
                && !branchASource.isEmpty()
                && !branchBSource.isEmpty();
    }

    public String paddedNumber() {
        return episode < 10 ? "0" + episode : String.valueOf(episode);
    }

    public String roomLabel() {
        switch (room) {
            case "bedroom_play": return "Phòng Ngủ";
            case "living_tv": return "Phòng Khách";
            case "study_desk": return "Góc Học Tập";
            case "kitchen_garden": return "Bếp & Vườn";
            default: return "Ngôi Nhà Nhỏ";
        }
    }

    public String roomEmoji() {
        switch (room) {
            case "bedroom_play": return "🛏️";
            case "living_tv": return "📺";
            case "study_desk": return "📚";
            case "kitchen_garden": return "🌱";
            default: return "🏠";
        }
    }

    private static String nonNull(String s) {
        return s == null ? "" : s;
    }
}

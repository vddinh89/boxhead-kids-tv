package com.chudauhop.tulap.tv.model;

import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Kid profile tracking earned "Ngôi Sao Tự Lập" badges locally on device.
 */
public final class KidProfile {
    public final String id;
    public final String name;
    public final String avatarEmoji;
    private final Set<Integer> earnedStars;

    public KidProfile(String id, String name, String avatarEmoji, Set<Integer> earnedStars) {
        this.id = id;
        this.name = name;
        this.avatarEmoji = avatarEmoji;
        this.earnedStars = new LinkedHashSet<>();
        if (earnedStars != null) {
            this.earnedStars.addAll(earnedStars);
        }
    }

    public Set<Integer> getEarnedStars() {
        return Collections.unmodifiableSet(earnedStars);
    }

    public boolean hasStar(int episode) {
        return earnedStars.contains(episode);
    }

    public int starCount() {
        return earnedStars.size();
    }

    public boolean awardStar(int episode) {
        return earnedStars.add(episode);
    }
}

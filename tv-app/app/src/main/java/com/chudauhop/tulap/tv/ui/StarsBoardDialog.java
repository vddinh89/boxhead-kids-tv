package com.chudauhop.tulap.tv.ui;

import android.app.Activity;
import android.app.Dialog;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import com.chudauhop.tulap.tv.data.ProfileManager;
import com.chudauhop.tulap.tv.model.Episode;
import com.chudauhop.tulap.tv.model.KidProfile;

import java.util.List;

/**
 * Full-TV-friendly "Bảng Sưu Tầm Ngôi Sao Tự Lập" dialog showing earned stars across all 15 episodes.
 */
public final class StarsBoardDialog {
    private StarsBoardDialog() {}

    public static void show(Activity activity, ProfileManager profiles, List<Episode> episodes, SoundFx sfx) {
        KidProfile active = profiles.getActiveProfile();
        Dialog dialog = new Dialog(activity);
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE);
        if (dialog.getWindow() != null) {
            dialog.getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
        }

        LinearLayout root = new LinearLayout(activity);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(TvUiHelper.dp(activity, 28), TvUiHelper.dp(activity, 22),
                TvUiHelper.dp(activity, 28), TvUiHelper.dp(activity, 22));
        root.setBackground(TvUiHelper.roundRect(0xFF1D1A3B, TvUiHelper.dp(activity, 22),
                TvUiHelper.dp(activity, 3), TvUiHelper.COLOR_GOLD));

        TextView title = new TextView(activity);
        title.setText("⭐ BẢNG SƯU TẦM NGÔI SAO TỰ LẬP");
        title.setTextColor(TvUiHelper.COLOR_GOLD);
        title.setTextSize(22);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        root.addView(title);

        TextView sub = new TextView(activity);
        sub.setText(active.avatarEmoji + " " + active.name + "  ·  Đã đạt "
                + active.starCount() + "/" + episodes.size() + " Ngôi Sao Tự Lập");
        sub.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
        sub.setTextSize(15);
        sub.setGravity(Gravity.CENTER);
        sub.setPadding(0, TvUiHelper.dp(activity, 6), 0, TvUiHelper.dp(activity, 14));
        root.addView(sub);

        ScrollView scroll = new ScrollView(activity);
        LinearLayout.LayoutParams scrollLp = new LinearLayout.LayoutParams(
                TvUiHelper.dp(activity, 760), TvUiHelper.dp(activity, 300));
        scroll.setLayoutParams(scrollLp);

        LinearLayout grid = new LinearLayout(activity);
        grid.setOrientation(LinearLayout.VERTICAL);
        int cols = 3;
        LinearLayout row = null;
        for (int i = 0; i < episodes.size(); i++) {
            if (i % cols == 0) {
                row = new LinearLayout(activity);
                row.setOrientation(LinearLayout.HORIZONTAL);
                LinearLayout.LayoutParams rLp = new LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
                rLp.bottomMargin = TvUiHelper.dp(activity, 10);
                grid.addView(row, rLp);
            }
            Episode ep = episodes.get(i);
            boolean earned = active.hasStar(ep.episode);

            LinearLayout cell = new LinearLayout(activity);
            cell.setOrientation(LinearLayout.VERTICAL);
            cell.setPadding(TvUiHelper.dp(activity, 12), TvUiHelper.dp(activity, 10),
                    TvUiHelper.dp(activity, 12), TvUiHelper.dp(activity, 10));
            cell.setFocusable(true);
            cell.setBackground(TvUiHelper.focusableBackground(
                    activity,
                    earned ? 0xFF2B4C3F : 0xFF252246,
                    earned ? 0xFF1F382F : 0xFF1B1934,
                    earned ? 0xFF12B886 : 0xFF3B3670,
                    earned ? 0xFF087F5B : 0xFF2B2752,
                    12,
                    earned ? TvUiHelper.COLOR_GOLD : 0xFF3E3A66
            ));
            TvUiHelper.attachFocusScale(cell, 1.03f, sfx, null);

            TextView badge = new TextView(activity);
            badge.setText((earned ? "⭐ " : "☆ ") + "Tập " + ep.paddedNumber());
            badge.setTextColor(earned ? TvUiHelper.COLOR_GOLD : TvUiHelper.COLOR_TEXT_MUTED);
            badge.setTextSize(14);
            badge.setTypeface(Typeface.DEFAULT_BOLD);
            cell.addView(badge);

            TextView name = new TextView(activity);
            name.setText(earned ? ep.badgeTitle : ep.title);
            name.setTextColor(TvUiHelper.COLOR_TEXT);
            name.setTextSize(13);
            name.setMaxLines(2);
            name.setPadding(0, TvUiHelper.dp(activity, 2), 0, 0);
            cell.addView(name);

            LinearLayout.LayoutParams cLp = new LinearLayout.LayoutParams(
                    0, LinearLayout.LayoutParams.WRAP_CONTENT, 1.0f);
            cLp.rightMargin = (i % cols < cols - 1) ? TvUiHelper.dp(activity, 10) : 0;
            row.addView(cell, cLp);
        }
        // Pad last row
        int rem = episodes.size() % cols;
        if (rem != 0 && row != null) {
            for (int k = rem; k < cols; k++) {
                View spacer = new View(activity);
                row.addView(spacer, new LinearLayout.LayoutParams(0, 1, 1.0f));
            }
        }
        scroll.addView(grid);
        root.addView(scroll);

        Button closeBtn = new Button(activity);
        closeBtn.setText("✓  Đóng bảng sao");
        closeBtn.setAllCaps(false);
        closeBtn.setTextColor(0xFF1F1605);
        closeBtn.setTextSize(16);
        closeBtn.setTypeface(Typeface.DEFAULT_BOLD);
        closeBtn.setBackground(TvUiHelper.focusableBackground(
                activity, TvUiHelper.COLOR_GOLD, TvUiHelper.COLOR_ORANGE,
                0xFFFFE066, TvUiHelper.COLOR_GOLD, 16, 0xFFFFF3BF));
        LinearLayout.LayoutParams btnLp = new LinearLayout.LayoutParams(
                TvUiHelper.dp(activity, 240), TvUiHelper.dp(activity, 48));
        btnLp.gravity = Gravity.CENTER_HORIZONTAL;
        btnLp.topMargin = TvUiHelper.dp(activity, 16);
        closeBtn.setLayoutParams(btnLp);
        closeBtn.setOnClickListener(v -> {
            if (sfx != null) sfx.playSelect();
            dialog.dismiss();
        });
        TvUiHelper.attachFocusScale(closeBtn, 1.06f, sfx, null);
        root.addView(closeBtn);

        dialog.setContentView(root);
        dialog.show();
        closeBtn.post(closeBtn::requestFocus);
    }
}

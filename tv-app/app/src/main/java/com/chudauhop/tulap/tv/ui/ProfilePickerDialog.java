package com.chudauhop.tulap.tv.ui;

import android.app.Activity;
import android.app.Dialog;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.view.Gravity;
import android.view.Window;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.chudauhop.tulap.tv.data.ProfileManager;
import com.chudauhop.tulap.tv.model.KidProfile;

import java.util.List;

/**
 * Simple multi-kid profile picker with preset child profiles for quick D-pad selection on TV.
 */
public final class ProfilePickerDialog {
    private static final String[][] PRESETS = new String[][]{
            {"Bé Bi", "🐻"},
            {"Bé Bống", "🐰"},
            {"Bé Na", "🐱"},
            {"Bé Bắp", "🐥"}
    };

    private ProfilePickerDialog() {}

    public static void show(Activity activity, ProfileManager profiles, SoundFx sfx, Runnable onChanged) {
        Dialog dialog = new Dialog(activity);
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE);
        if (dialog.getWindow() != null) {
            dialog.getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
        }

        LinearLayout root = new LinearLayout(activity);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(TvUiHelper.dp(activity, 28), TvUiHelper.dp(activity, 22),
                TvUiHelper.dp(activity, 28), TvUiHelper.dp(activity, 22));
        root.setMinimumWidth(TvUiHelper.dp(activity, 520));
        root.setBackground(TvUiHelper.roundRect(0xFF1D1A3B, TvUiHelper.dp(activity, 22),
                TvUiHelper.dp(activity, 3), TvUiHelper.COLOR_GOLD));

        TextView title = new TextView(activity);
        title.setText("👨‍👩‍👧 CHỌN HỒ SƠ BÉ");
        title.setTextColor(TvUiHelper.COLOR_GOLD);
        title.setTextSize(22);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, 0, 0, TvUiHelper.dp(activity, 14));
        root.addView(title);

        KidProfile active = profiles.getActiveProfile();
        List<KidProfile> list = profiles.getProfiles();
        Button firstBtn = null;

        for (KidProfile p : list) {
            boolean isCurrent = p.id.equals(active.id);
            Button btn = new Button(activity);
            btn.setText(p.avatarEmoji + "  " + p.name + "   ·   ★ " + p.starCount()
                    + (isCurrent ? "   (Đang xem)" : ""));
            btn.setAllCaps(false);
            btn.setTextColor(TvUiHelper.COLOR_TEXT);
            btn.setTextSize(17);
            btn.setTypeface(Typeface.DEFAULT_BOLD);
            btn.setBackground(TvUiHelper.focusableBackground(
                    activity,
                    isCurrent ? 0xFF0CA678 : 0xFF28244A,
                    isCurrent ? 0xFF087F5B : 0xFF1E1B38,
                    isCurrent ? 0xFF20C997 : 0xFF3E3875,
                    isCurrent ? 0xFF0CA678 : 0xFF2A2650,
                    14,
                    isCurrent ? TvUiHelper.COLOR_GOLD : 0xFF474270
            ));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT, TvUiHelper.dp(activity, 50));
            lp.bottomMargin = TvUiHelper.dp(activity, 10);
            btn.setLayoutParams(lp);
            btn.setOnClickListener(v -> {
                if (sfx != null) sfx.playSelect();
                profiles.setActiveProfile(p.id);
                dialog.dismiss();
                if (onChanged != null) onChanged.run();
            });
            TvUiHelper.attachFocusScale(btn, 1.04f, sfx, null);
            root.addView(btn);
            if (firstBtn == null) firstBtn = btn;
        }

        // Preset buttons to add another sibling profile quickly without typing on a TV remote!
        TextView addLbl = new TextView(activity);
        addLbl.setText("Thêm hồ sơ anh/chị/em khác:");
        addLbl.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
        addLbl.setTextSize(14);
        addLbl.setPadding(0, TvUiHelper.dp(activity, 8), 0, TvUiHelper.dp(activity, 8));
        root.addView(addLbl);

        LinearLayout presetRow = new LinearLayout(activity);
        presetRow.setOrientation(LinearLayout.HORIZONTAL);
        for (int i = 0; i < PRESETS.length; i++) {
            final String pName = PRESETS[i][0];
            final String pEmoji = PRESETS[i][1];
            Button pb = new Button(activity);
            pb.setText(pEmoji + " " + pName);
            pb.setAllCaps(false);
            pb.setTextColor(TvUiHelper.COLOR_TEXT);
            pb.setTextSize(13);
            pb.setBackground(TvUiHelper.focusableBackground(
                    activity, 0xFF332D60, 0xFF242048, 0xFF7048E8, 0xFF5F3DC4, 12, 0xFF554E8F));
            LinearLayout.LayoutParams plp = new LinearLayout.LayoutParams(
                    0, TvUiHelper.dp(activity, 44), 1.0f);
            if (i < PRESETS.length - 1) plp.rightMargin = TvUiHelper.dp(activity, 8);
            pb.setLayoutParams(plp);
            pb.setOnClickListener(v -> {
                if (sfx != null) sfx.playSelect();
                profiles.addPresetProfile(pName, pEmoji);
                dialog.dismiss();
                if (onChanged != null) onChanged.run();
            });
            TvUiHelper.attachFocusScale(pb, 1.05f, sfx, null);
            presetRow.addView(pb);
        }
        root.addView(presetRow);

        Button cancel = new Button(activity);
        cancel.setText("Đóng");
        cancel.setAllCaps(false);
        cancel.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
        cancel.setTextSize(15);
        cancel.setBackground(TvUiHelper.focusableBackground(
                activity, 0xFF2A2650, 0xFF1F1C3C, 0xFF474270, 0xFF332E59, 12, 0xFF4D4875));
        LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(
                TvUiHelper.dp(activity, 180), TvUiHelper.dp(activity, 44));
        clp.gravity = Gravity.CENTER_HORIZONTAL;
        clp.topMargin = TvUiHelper.dp(activity, 16);
        cancel.setLayoutParams(clp);
        cancel.setOnClickListener(v -> dialog.dismiss());
        TvUiHelper.attachFocusScale(cancel, 1.05f, sfx, null);
        root.addView(cancel);

        dialog.setContentView(root);
        dialog.show();
        if (firstBtn != null) {
            firstBtn.post(firstBtn::requestFocus);
        }
    }
}

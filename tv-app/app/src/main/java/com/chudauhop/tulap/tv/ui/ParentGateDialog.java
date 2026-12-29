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
import android.widget.Toast;

import com.chudauhop.tulap.tv.data.ProfileManager;

import java.util.Random;

/**
 * Adult math verification dialog compliant with Google Play Families Policy Parental Gate.
 */
public final class ParentGateDialog {
    private ParentGateDialog() {}

    public static void show(Activity activity, SoundFx sfx, Runnable onVerified) {
        ProfileManager.MathChallenge challenge = ProfileManager.MathChallenge.create(new Random());
        Dialog dialog = new Dialog(activity);
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE);
        if (dialog.getWindow() != null) {
            dialog.getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
        }

        LinearLayout root = new LinearLayout(activity);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(TvUiHelper.dp(activity, 32), TvUiHelper.dp(activity, 24),
                TvUiHelper.dp(activity, 32), TvUiHelper.dp(activity, 24));
        root.setMinimumWidth(TvUiHelper.dp(activity, 480));
        root.setBackground(TvUiHelper.roundRect(0xFF1D1A3B, TvUiHelper.dp(activity, 22),
                TvUiHelper.dp(activity, 3), TvUiHelper.COLOR_GOLD));

        TextView title = new TextView(activity);
        title.setText("🔒 CỔNG PHỤ HUYNH");
        title.setTextColor(TvUiHelper.COLOR_GOLD);
        title.setTextSize(22);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        root.addView(title);

        TextView desc = new TextView(activity);
        desc.setText("Bố mẹ giải phép tính nhỏ này để mở cài đặt nhé:");
        desc.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
        desc.setTextSize(15);
        desc.setGravity(Gravity.CENTER);
        desc.setPadding(0, TvUiHelper.dp(activity, 8), 0, TvUiHelper.dp(activity, 12));
        root.addView(desc);

        TextView expr = new TextView(activity);
        expr.setText(challenge.prompt());
        expr.setTextColor(TvUiHelper.COLOR_TEXT);
        expr.setTextSize(34);
        expr.setTypeface(Typeface.DEFAULT_BOLD);
        expr.setGravity(Gravity.CENTER);
        expr.setPadding(0, TvUiHelper.dp(activity, 6), 0, TvUiHelper.dp(activity, 18));
        root.addView(expr);

        LinearLayout row = new LinearLayout(activity);
        row.setOrientation(LinearLayout.HORIZONTAL);
        Button first = null;
        for (int i = 0; i < challenge.options.length; i++) {
            final int val = challenge.options[i];
            Button opt = new Button(activity);
            opt.setText(String.valueOf(val));
            opt.setTextSize(22);
            opt.setTypeface(Typeface.DEFAULT_BOLD);
            opt.setTextColor(TvUiHelper.COLOR_TEXT);
            opt.setBackground(TvUiHelper.focusableBackground(
                    activity, 0xFF2E2A57, 0xFF221F44, 0xFF7048E8, 0xFF5F3DC4, 14, 0xFF5B53A1));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    0, TvUiHelper.dp(activity, 56), 1.0f);
            if (i < challenge.options.length - 1) lp.rightMargin = TvUiHelper.dp(activity, 10);
            opt.setLayoutParams(lp);
            opt.setOnClickListener(v -> {
                if (challenge.isCorrect(val)) {
                    if (sfx != null) sfx.playSelect();
                    dialog.dismiss();
                    if (onVerified != null) onVerified.run();
                } else {
                    Toast.makeText(activity, "Chưa đúng rồi, bố mẹ thử lại nhé!", Toast.LENGTH_SHORT).show();
                    dialog.dismiss();
                }
            });
            TvUiHelper.attachFocusScale(opt, 1.07f, sfx, null);
            row.addView(opt);
            if (first == null) first = opt;
        }
        root.addView(row);

        Button cancel = new Button(activity);
        cancel.setText("Quay lại");
        cancel.setAllCaps(false);
        cancel.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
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
        if (first != null) first.post(first::requestFocus);
    }
}

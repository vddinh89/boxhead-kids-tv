package com.chudauhop.tulap.tv.ui;

import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.StateListDrawable;
import android.os.Build;
import android.util.TypedValue;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Shared TV styling helpers: dp scaling, unmistakable gold D-pad focus rings,
 * smooth focus scale animations, and fullscreen immersive mode.
 */
public final class TvUiHelper {
    public static final int COLOR_BG_DARK = 0xFF141226;
    public static final int COLOR_SURFACE = 0xFF1E1B38;
    public static final int COLOR_SURFACE_HI = 0xFF2B2752;
    public static final int COLOR_GOLD = 0xFFFFD43B;
    public static final int COLOR_GOLD_FOCUS = 0xFFFFE066;
    public static final int COLOR_ORANGE = 0xFFFF922B;
    public static final int COLOR_EMERALD = 0xFF0CA678;
    public static final int COLOR_EMERALD_DARK = 0xFF087F5B;
    public static final int COLOR_PURPLE = 0xFF7048E8;
    public static final int COLOR_CORAL = 0xFFFF7B3B;
    public static final int COLOR_TEXT = 0xFFFFFFFF;
    public static final int COLOR_TEXT_SOFT = 0xFFD0EBFF;
    public static final int COLOR_TEXT_MUTED = 0xFFAAB4D4;

    private TvUiHelper() {}

    public static int dp(Context ctx, float dp) {
        return Math.round(TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, dp, ctx.getResources().getDisplayMetrics()));
    }

    public static String todayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    @SuppressWarnings("deprecation")
    public static void enableFullscreen(Activity activity) {
        View decor = activity.getWindow().getDecorView();
        if (Build.VERSION.SDK_INT >= 30) {
            activity.getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController ctrl = decor.getWindowInsetsController();
            if (ctrl != null) {
                ctrl.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                ctrl.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            decor.setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            );
        }
    }

    public static GradientDrawable roundRect(int fillColor, float radiusPx, int strokeWidthPx, int strokeColor) {
        GradientDrawable d = new GradientDrawable();
        d.setShape(GradientDrawable.RECTANGLE);
        d.setCornerRadius(radiusPx);
        d.setColor(fillColor);
        if (strokeWidthPx > 0) {
            d.setStroke(strokeWidthPx, strokeColor);
        }
        return d;
    }

    public static GradientDrawable gradientRect(int startColor, int endColor, float radiusPx, int strokeWidthPx, int strokeColor) {
        GradientDrawable d = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{startColor, endColor});
        d.setShape(GradientDrawable.RECTANGLE);
        d.setCornerRadius(radiusPx);
        if (strokeWidthPx > 0) {
            d.setStroke(strokeWidthPx, strokeColor);
        }
        return d;
    }

    public static StateListDrawable focusableBackground(
            Context ctx, int normalStart, int normalEnd, int focusStart, int focusEnd, float radiusDp, int normalStrokeColor) {
        float r = dp(ctx, radiusDp);
        StateListDrawable states = new StateListDrawable();
        GradientDrawable focused = gradientRect(focusStart, focusEnd, r, dp(ctx, 4), COLOR_GOLD_FOCUS);
        GradientDrawable normal = gradientRect(normalStart, normalEnd, r, dp(ctx, 2), normalStrokeColor);
        states.addState(new int[]{android.R.attr.state_focused}, focused);
        states.addState(new int[]{android.R.attr.state_pressed}, focused);
        states.addState(new int[]{android.R.attr.state_selected}, focused);
        states.addState(new int[]{}, normal);
        return states;
    }

    public static void attachFocusScale(View view, float scale, SoundFx sfx, Runnable onFocusExtra) {
        view.setOnFocusChangeListener((v, hasFocus) -> {
            v.animate().scaleX(hasFocus ? scale : 1.0f)
                    .scaleY(hasFocus ? scale : 1.0f)
                    .setDuration(130)
                    .start();
            if (hasFocus) {
                v.setElevation(dp(v.getContext(), 10));
                if (sfx != null) sfx.playFocus();
                if (onFocusExtra != null) onFocusExtra.run();
            } else {
                v.setElevation(dp(v.getContext(), 2));
            }
        });
    }

    public static int roomPrimaryColor(String room) {
        switch (room) {
            case "bedroom_play": return Color.parseColor("#2B5876");
            case "living_tv": return Color.parseColor("#4E347E");
            case "study_desk": return Color.parseColor("#1B6B5A");
            case "kitchen_garden": return Color.parseColor("#8A5A1A");
            default: return Color.parseColor("#283569");
        }
    }

    public static int roomSecondaryColor(String room) {
        switch (room) {
            case "bedroom_play": return Color.parseColor("#4E4376");
            case "living_tv": return Color.parseColor("#8C3B6E");
            case "study_desk": return Color.parseColor("#2D9CDB");
            case "kitchen_garden": return Color.parseColor("#C98A2B");
            default: return Color.parseColor("#4B3F72");
        }
    }
}

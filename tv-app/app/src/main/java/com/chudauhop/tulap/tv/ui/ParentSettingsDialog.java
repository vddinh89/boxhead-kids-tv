package com.chudauhop.tulap.tv.ui;

import android.app.Activity;
import android.app.Dialog;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.text.InputType;
import android.view.Gravity;
import android.view.Window;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import com.chudauhop.tulap.tv.data.CatalogRepository;
import com.chudauhop.tulap.tv.data.ProfileManager;
import com.chudauhop.tulap.tv.model.Episode;

import java.util.List;

/**
 * Parent Settings dialog: daily watch timer, reset today's timer, and HTTPS remote catalog sync.
 */
public final class ParentSettingsDialog {
    public interface OnCatalogUpdated {
        void onUpdated(List<Episode> episodes);
    }

    private static final int[] LIMIT_PRESETS = new int[]{10, 20, 30, 0};

    private ParentSettingsDialog() {}

    public static void show(
            Activity activity,
            ProfileManager profiles,
            CatalogRepository repo,
            SoundFx sfx,
            OnCatalogUpdated onUpdated) {
        Dialog dialog = new Dialog(activity);
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE);
        if (dialog.getWindow() != null) {
            dialog.getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
        }

        LinearLayout root = new LinearLayout(activity);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(TvUiHelper.dp(activity, 28), TvUiHelper.dp(activity, 22),
                TvUiHelper.dp(activity, 28), TvUiHelper.dp(activity, 22));
        root.setMinimumWidth(TvUiHelper.dp(activity, 660));
        root.setBackground(TvUiHelper.roundRect(0xFF1D1A3B, TvUiHelper.dp(activity, 22),
                TvUiHelper.dp(activity, 3), TvUiHelper.COLOR_GOLD));

        TextView title = new TextView(activity);
        title.setText("⚙️ CÀI ĐẶT PHỤ HUYNH");
        title.setTextColor(TvUiHelper.COLOR_GOLD);
        title.setTextSize(22);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        root.addView(title);

        String today = TvUiHelper.todayKey();
        int watchedMin = profiles.getWatchedSecondsToday(today) / 60;
        TextView timerInfo = new TextView(activity);
        timerInfo.setTextSize(15);
        timerInfo.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
        timerInfo.setPadding(0, TvUiHelper.dp(activity, 12), 0, TvUiHelper.dp(activity, 8));
        root.addView(timerInfo);

        Runnable refreshTimerText = () -> {
            int lim = profiles.getDailyLimitMinutes();
            String limStr = lim == 0 ? "Không giới hạn" : (lim + " phút/ngày");
            timerInfo.setText("⏳ Giới hạn xem: " + limStr
                    + "   ·   Hôm nay đã xem: " + (profiles.getWatchedSecondsToday(today) / 60) + " phút");
        };
        refreshTimerText.run();

        LinearLayout limitRow = new LinearLayout(activity);
        limitRow.setOrientation(LinearLayout.HORIZONTAL);
        Button firstBtn = null;
        for (int i = 0; i < LIMIT_PRESETS.length; i++) {
            final int mins = LIMIT_PRESETS[i];
            Button lb = new Button(activity);
            lb.setText(mins == 0 ? "Không giới hạn" : (mins + " phút"));
            lb.setAllCaps(false);
            lb.setTextSize(14);
            lb.setTypeface(Typeface.DEFAULT_BOLD);
            lb.setTextColor(TvUiHelper.COLOR_TEXT);
            lb.setBackground(TvUiHelper.focusableBackground(
                    activity, 0xFF2E2A57, 0xFF221F44, 0xFF0CA678, 0xFF087F5B, 12, 0xFF554E8F));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    0, TvUiHelper.dp(activity, 46), 1.0f);
            lp.rightMargin = TvUiHelper.dp(activity, 8);
            lb.setLayoutParams(lp);
            lb.setOnClickListener(v -> {
                if (sfx != null) sfx.playSelect();
                profiles.setDailyLimitMinutes(mins);
                refreshTimerText.run();
                Toast.makeText(activity, "Đã lưu giới hạn: " + (mins == 0 ? "Không giới hạn" : mins + " phút/ngày"),
                        Toast.LENGTH_SHORT).show();
            });
            TvUiHelper.attachFocusScale(lb, 1.04f, sfx, null);
            limitRow.addView(lb);
            if (firstBtn == null) firstBtn = lb;
        }

        Button resetBtn = new Button(activity);
        resetBtn.setText("↺ Đặt lại hôm nay");
        resetBtn.setAllCaps(false);
        resetBtn.setTextSize(13);
        resetBtn.setTextColor(TvUiHelper.COLOR_TEXT);
        resetBtn.setBackground(TvUiHelper.focusableBackground(
                activity, 0xFF6B3E2E, 0xFF4D2B20, 0xFFFF7B3B, 0xFFE8590C, 12, 0xFF8C5A44));
        resetBtn.setLayoutParams(new LinearLayout.LayoutParams(
                TvUiHelper.dp(activity, 150), TvUiHelper.dp(activity, 46)));
        resetBtn.setOnClickListener(v -> {
            if (sfx != null) sfx.playSelect();
            profiles.resetWatchedToday(today);
            refreshTimerText.run();
            Toast.makeText(activity, "Đã đặt lại thời gian xem hôm nay (" + watchedMin + "→0 phút).",
                    Toast.LENGTH_SHORT).show();
        });
        TvUiHelper.attachFocusScale(resetBtn, 1.04f, sfx, null);
        limitRow.addView(resetBtn);
        root.addView(limitRow);

        // Remote JSON catalog feed URL (HTTPS only)
        TextView feedLbl = new TextView(activity);
        feedLbl.setText("📡 Đường dẫn catalog.json (HTTPS) để tự cập nhật tập mới hằng ngày:");
        feedLbl.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
        feedLbl.setTextSize(14);
        feedLbl.setPadding(0, TvUiHelper.dp(activity, 16), 0, TvUiHelper.dp(activity, 6));
        root.addView(feedLbl);

        EditText feedInput = new EditText(activity);
        feedInput.setHint("https://ten-mien-cua-ban/catalog.json");
        feedInput.setHintTextColor(0xFF8892B0);
        feedInput.setTextColor(TvUiHelper.COLOR_TEXT);
        feedInput.setTextSize(14);
        feedInput.setSingleLine(true);
        feedInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        feedInput.setText(profiles.getRemoteFeedUrl());
        feedInput.setPadding(TvUiHelper.dp(activity, 14), TvUiHelper.dp(activity, 10),
                TvUiHelper.dp(activity, 14), TvUiHelper.dp(activity, 10));
        feedInput.setBackground(TvUiHelper.focusableBackground(
                activity, 0xFF141226, 0xFF100E20, 0xFF1B1934, 0xFF141226, 10, 0xFF554E8F));
        root.addView(feedInput, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, TvUiHelper.dp(activity, 46)));

        TextView syncStatus = new TextView(activity);
        syncStatus.setText("Ghi chú: Ứng dụng KHÔNG thu thập dữ liệu, KHÔNG quảng cáo, lưu cục bộ trên TV. "
                + "Nhạc nền: Kevin MacLeod (incompetech.com), CC BY 4.0.");
        syncStatus.setTextColor(TvUiHelper.COLOR_TEXT_MUTED);
        syncStatus.setTextSize(12);
        syncStatus.setPadding(0, TvUiHelper.dp(activity, 10), 0, TvUiHelper.dp(activity, 14));
        root.addView(syncStatus);

        LinearLayout actionRow = new LinearLayout(activity);
        actionRow.setOrientation(LinearLayout.HORIZONTAL);
        actionRow.setGravity(Gravity.CENTER);

        Button syncBtn = new Button(activity);
        syncBtn.setText("🔄  Lưu & Đồng bộ tập mới");
        syncBtn.setAllCaps(false);
        syncBtn.setTextSize(15);
        syncBtn.setTypeface(Typeface.DEFAULT_BOLD);
        syncBtn.setTextColor(TvUiHelper.COLOR_TEXT);
        syncBtn.setBackground(TvUiHelper.focusableBackground(
                activity, 0xFF0CA678, 0xFF087F5B, 0xFF20C997, 0xFF0CA678, 14, TvUiHelper.COLOR_GOLD));
        LinearLayout.LayoutParams sLp = new LinearLayout.LayoutParams(
                TvUiHelper.dp(activity, 260), TvUiHelper.dp(activity, 48));
        sLp.rightMargin = TvUiHelper.dp(activity, 14);
        syncBtn.setLayoutParams(sLp);
        syncBtn.setOnClickListener(v -> {
            if (sfx != null) sfx.playSelect();
            String url = feedInput.getText().toString().trim();
            if (!profiles.setRemoteFeedUrl(url)) {
                syncStatus.setText("⚠️ Đường dẫn phải bắt đầu bằng https://");
                syncStatus.setTextColor(0xFFFFA94D);
                return;
            }
            if (url.isEmpty()) {
                syncStatus.setText("Đã xóa đường dẫn đồng bộ. Dùng tập cài sẵn offline.");
                syncStatus.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
                return;
            }
            syncStatus.setText("⏳ Đang kết nối và tải catalog.json...");
            syncStatus.setTextColor(TvUiHelper.COLOR_GOLD);
            repo.refreshRemoteAsync(url, (ok, msg, eps) -> {
                syncStatus.setText((ok ? "✅ " : "⚠️ ") + msg);
                syncStatus.setTextColor(ok ? 0xFF63E6BE : 0xFFFFA94D);
                if (ok && onUpdated != null) {
                    onUpdated.onUpdated(eps);
                }
            });
        });
        TvUiHelper.attachFocusScale(syncBtn, 1.05f, sfx, null);
        actionRow.addView(syncBtn);

        Button defaultBtn = new Button(activity);
        defaultBtn.setText("↩  Mặc định");
        defaultBtn.setAllCaps(false);
        defaultBtn.setTextSize(14);
        defaultBtn.setTypeface(Typeface.DEFAULT_BOLD);
        defaultBtn.setTextColor(TvUiHelper.COLOR_TEXT);
        defaultBtn.setBackground(TvUiHelper.focusableBackground(
                activity, 0xFF393463, 0xFF28244A, 0xFF7048E8, 0xFF5F3DC4, 14, 0xFF5B53A1));
        LinearLayout.LayoutParams dLp = new LinearLayout.LayoutParams(
                TvUiHelper.dp(activity, 140), TvUiHelper.dp(activity, 48));
        dLp.rightMargin = TvUiHelper.dp(activity, 14);
        defaultBtn.setLayoutParams(dLp);
        defaultBtn.setOnClickListener(v -> {
            if (sfx != null) sfx.playSelect();
            profiles.resetRemoteFeedUrlToDefault();
            feedInput.setText(ProfileManager.DEFAULT_REMOTE_FEED_URL);
            syncStatus.setText("Đã khôi phục đường dẫn mặc định GitHub (main/docs). Bấm Lưu & Đồng bộ!");
            syncStatus.setTextColor(TvUiHelper.COLOR_GOLD);
        });
        TvUiHelper.attachFocusScale(defaultBtn, 1.05f, sfx, null);
        actionRow.addView(defaultBtn);

        Button closeBtn = new Button(activity);
        closeBtn.setText("✓  Xong");
        closeBtn.setAllCaps(false);
        closeBtn.setTextSize(15);
        closeBtn.setTypeface(Typeface.DEFAULT_BOLD);
        closeBtn.setTextColor(0xFF1F1605);
        closeBtn.setBackground(TvUiHelper.focusableBackground(
                activity, TvUiHelper.COLOR_GOLD, TvUiHelper.COLOR_ORANGE,
                0xFFFFE066, TvUiHelper.COLOR_GOLD, 14, 0xFFFFF3BF));
        closeBtn.setLayoutParams(new LinearLayout.LayoutParams(
                TvUiHelper.dp(activity, 130), TvUiHelper.dp(activity, 48)));
        closeBtn.setOnClickListener(v -> {
            if (sfx != null) sfx.playSelect();
            dialog.dismiss();
        });
        TvUiHelper.attachFocusScale(closeBtn, 1.05f, sfx, null);
        actionRow.addView(closeBtn);

        root.addView(actionRow);
        dialog.setContentView(root);
        dialog.show();
        if (firstBtn != null) firstBtn.post(firstBtn::requestFocus);
    }
}

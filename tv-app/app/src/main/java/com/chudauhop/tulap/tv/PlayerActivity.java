package com.chudauhop.tulap.tv;

import android.app.Activity;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.graphics.Color;
import android.graphics.Typeface;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.SurfaceHolder;
import android.view.SurfaceView;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import com.chudauhop.tulap.tv.data.AndroidPrefsStore;
import com.chudauhop.tulap.tv.data.CatalogRepository;
import com.chudauhop.tulap.tv.data.ProfileManager;
import com.chudauhop.tulap.tv.model.Episode;
import com.chudauhop.tulap.tv.ui.SoundFx;
import com.chudauhop.tulap.tv.ui.TvUiHelper;

import java.net.HttpURLConnection;
import java.net.URI;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Hardware-accelerated interactive branching video player for Android TV.
 * Supports asset:// offline clips and https:// remote streams.
 * Remote controls: DPAD_LEFT = Choice A, DPAD_RIGHT = Choice B, OK = Confirm / Pause.
 */
public class PlayerActivity extends Activity implements SurfaceHolder.Callback {
    public static final String EXTRA_EPISODE_NUMBER = "episode_number";

    private enum Stage {
        INTRO, CHOICE, BRANCH_B, BRANCH_B_END, BRANCH_A, BRANCH_A_END, ERROR
    }

    private ProfileManager profiles;
    private CatalogRepository repo;
    private SoundFx sfx;

    private List<Episode> episodes;
    private Episode episode;
    private Episode nextPlayable;

    private Stage stage = Stage.INTRO;
    private boolean surfaceReady = false;
    private boolean paused = false;
    private long activePlayStartMs = 0L;
    private int pendingVideoW = 1280;
    private int pendingVideoH = 720;
    private final AtomicInteger playSession = new AtomicInteger(0);

    private MediaPlayer mediaPlayer;
    private FrameLayout root;
    private SurfaceView surfaceView;
    private ProgressBar spinner;
    private TextView titleChip;
    private View choiceOverlay;
    private View cardA;
    private View cardB;
    private View pauseOverlay;
    private View branchBEndOverlay;
    private View branchAEndOverlay;
    private View errorOverlay;
    private TextView errorMsgView;
    private TextView starEarnedView;
    private TextView moralTextView;
    private Button resumeBtn;
    private Button tryABtn;
    private Button homeOrNextBtn;
    private Button retryErrBtn;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable hideChipRunnable = () -> {
        if (titleChip != null) {
            titleChip.animate().alpha(0f).setDuration(350).start();
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        TvUiHelper.enableFullscreen(this);

        AndroidPrefsStore store = new AndroidPrefsStore(this);
        profiles = new ProfileManager(store);
        repo = new CatalogRepository(this, store);
        sfx = new SoundFx(this);
        episodes = repo.loadEpisodes();

        int epNum = getIntent().getIntExtra(EXTRA_EPISODE_NUMBER, 1);
        for (Episode e : episodes) {
            if (e.episode == epNum) {
                episode = e;
            } else if (episode != null && nextPlayable == null && e.isPlayable()) {
                nextPlayable = e;
            }
        }
        if (episode == null && !episodes.isEmpty()) {
            episode = episodes.get(0);
        }
        if (episode == null || !episode.isPlayable()) {
            Toast.makeText(this, "Tập này chưa sẵn sàng để phát.", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }

        buildUi();
        surfaceView.getHolder().addCallback(this);
    }

    private void buildUi() {
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        surfaceView = new SurfaceView(this);
        root.addView(surfaceView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT, Gravity.CENTER));

        spinner = new ProgressBar(this);
        spinner.setVisibility(View.GONE);
        root.addView(spinner, new FrameLayout.LayoutParams(
                TvUiHelper.dp(this, 64), TvUiHelper.dp(this, 64), Gravity.CENTER));

        // Auto-fading title chip top-left
        titleChip = new TextView(this);
        titleChip.setText("TẬP " + episode.paddedNumber() + " · " + episode.title);
        titleChip.setTextColor(TvUiHelper.COLOR_GOLD_FOCUS);
        titleChip.setTextSize(15);
        titleChip.setTypeface(Typeface.DEFAULT_BOLD);
        titleChip.setPadding(TvUiHelper.dp(this, 18), TvUiHelper.dp(this, 8),
                TvUiHelper.dp(this, 18), TvUiHelper.dp(this, 8));
        titleChip.setBackground(TvUiHelper.roundRect(0xCC141226, TvUiHelper.dp(this, 99),
                TvUiHelper.dp(this, 2), TvUiHelper.COLOR_GOLD));
        FrameLayout.LayoutParams chipLp = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.TOP | Gravity.START);
        chipLp.leftMargin = TvUiHelper.dp(this, 36);
        chipLp.topMargin = TvUiHelper.dp(this, 22);
        root.addView(titleChip, chipLp);

        choiceOverlay = buildChoiceOverlay();
        pauseOverlay = buildPauseOverlay();
        branchBEndOverlay = buildBranchBEndOverlay();
        branchAEndOverlay = buildBranchAEndOverlay();
        errorOverlay = buildErrorOverlay();

        root.addView(choiceOverlay, matchParent());
        root.addView(pauseOverlay, matchParent());
        root.addView(branchBEndOverlay, matchParent());
        root.addView(branchAEndOverlay, matchParent());
        root.addView(errorOverlay, matchParent());

        hideAllOverlays();
        setContentView(root);
    }

    private FrameLayout.LayoutParams matchParent() {
        return new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT);
    }

    private View buildChoiceOverlay() {
        LinearLayout ov = new LinearLayout(this);
        ov.setOrientation(LinearLayout.VERTICAL);
        ov.setGravity(Gravity.CENTER);
        ov.setBackgroundColor(0xB8101026);
        ov.setPadding(TvUiHelper.dp(this, 44), TvUiHelper.dp(this, 28),
                TvUiHelper.dp(this, 44), TvUiHelper.dp(this, 28));

        TextView header = new TextView(this);
        header.setText("🎮  BÉ CHỌN A HAY B? GIÚP CHÚ ĐẦU HỘP NHÉ!");
        header.setTextColor(TvUiHelper.COLOR_GOLD);
        header.setTextSize(26);
        header.setTypeface(Typeface.DEFAULT_BOLD);
        header.setGravity(Gravity.CENTER);
        header.setPadding(TvUiHelper.dp(this, 26), TvUiHelper.dp(this, 10),
                TvUiHelper.dp(this, 26), TvUiHelper.dp(this, 10));
        header.setBackground(TvUiHelper.roundRect(0xE61E1B38, TvUiHelper.dp(this, 99),
                TvUiHelper.dp(this, 3), TvUiHelper.COLOR_GOLD));
        LinearLayout.LayoutParams hLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        hLp.bottomMargin = TvUiHelper.dp(this, 30);
        ov.addView(header, hLp);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER);

        cardA = makeChoiceCard("◀  BẤM TRÁI · CHỌN A", episode.choiceALabel,
                "Lựa chọn Tự Lập", 0xFF12B886, 0xFF087F5B, 0xFF20C997, 0xFF0CA678,
                () -> startBranchA());
        cardA.setId(View.generateViewId());

        cardB = makeChoiceCard("BẤM PHẢI · CHỌN B  ▶", episode.choiceBLabel,
                "Thử xem sao nhé?", 0xFFFF7B3B, 0xFF7048E8, 0xFFFF922B, 0xFF845EF7,
                () -> startBranchB());
        cardB.setId(View.generateViewId());

        cardA.setNextFocusRightId(cardB.getId());
        cardB.setNextFocusLeftId(cardA.getId());

        LinearLayout.LayoutParams lpA = new LinearLayout.LayoutParams(
                TvUiHelper.dp(this, 380), TvUiHelper.dp(this, 186));
        lpA.rightMargin = TvUiHelper.dp(this, 34);
        row.addView(cardA, lpA);

        LinearLayout.LayoutParams lpB = new LinearLayout.LayoutParams(
                TvUiHelper.dp(this, 380), TvUiHelper.dp(this, 186));
        row.addView(cardB, lpB);

        ov.addView(row);

        TextView legend = new TextView(this);
        legend.setText("◀ ▶ Chọn A hoặc B   ·   [OK] Xác nhận   ·   [1] A   ·   [2] B   ·   [BACK] Về trang chủ");
        legend.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
        legend.setTextSize(14);
        legend.setPadding(0, TvUiHelper.dp(this, 26), 0, 0);
        ov.addView(legend);

        return ov;
    }

    private View makeChoiceCard(
            String keyTag, String mainLabel, String subTag,
            int n1, int n2, int f1, int f2, Runnable onClick) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER);
        card.setFocusable(true);
        card.setClickable(true);
        card.setPadding(TvUiHelper.dp(this, 22), TvUiHelper.dp(this, 18),
                TvUiHelper.dp(this, 22), TvUiHelper.dp(this, 18));
        card.setBackground(TvUiHelper.focusableBackground(
                this, n1, n2, f1, f2, 22, 0xCCFFFFFF));

        TextView tag = new TextView(this);
        tag.setText(keyTag);
        tag.setTextColor(0xFFFFF3BF);
        tag.setTextSize(14);
        tag.setTypeface(Typeface.DEFAULT_BOLD);
        tag.setGravity(Gravity.CENTER);
        tag.setPadding(TvUiHelper.dp(this, 14), TvUiHelper.dp(this, 4),
                TvUiHelper.dp(this, 14), TvUiHelper.dp(this, 4));
        tag.setBackground(TvUiHelper.roundRect(0x66000000, TvUiHelper.dp(this, 99), 0, 0));
        card.addView(tag);

        TextView label = new TextView(this);
        label.setText(mainLabel);
        label.setTextColor(Color.WHITE);
        label.setTextSize(23);
        label.setTypeface(Typeface.DEFAULT_BOLD);
        label.setGravity(Gravity.CENTER);
        label.setPadding(0, TvUiHelper.dp(this, 14), 0, TvUiHelper.dp(this, 6));
        card.addView(label);

        TextView sub = new TextView(this);
        sub.setText(subTag);
        sub.setTextColor(0xE6FFFFFF);
        sub.setTextSize(14);
        sub.setGravity(Gravity.CENTER);
        card.addView(sub);

        card.setOnClickListener(v -> {
            sfx.playSelect();
            onClick.run();
        });
        TvUiHelper.attachFocusScale(card, 1.07f, sfx, null);
        return card;
    }

    private View buildPauseOverlay() {
        LinearLayout ov = new LinearLayout(this);
        ov.setOrientation(LinearLayout.VERTICAL);
        ov.setGravity(Gravity.CENTER);
        ov.setBackgroundColor(0xBA101026);

        TextView t = new TextView(this);
        t.setText("⏸  ĐANG TẠM DỪNG");
        t.setTextColor(TvUiHelper.COLOR_GOLD);
        t.setTextSize(26);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setPadding(0, 0, 0, TvUiHelper.dp(this, 22));
        ov.addView(t);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        resumeBtn = makeActionBtn("▶  Tiếp tục", true, this::resumePlayback);
        Button skipBtn = makeActionBtn("🎮  Chọn A/B ngay", false, this::showChoiceStage);
        Button replayBtn = makeActionBtn("↺  Xem lại từ đầu", false, this::startIntro);
        Button homeBtn = makeActionBtn("🏠  Trang chủ", false, this::finish);

        addSpaced(row, resumeBtn, 12);
        addSpaced(row, skipBtn, 12);
        addSpaced(row, replayBtn, 12);
        addSpaced(row, homeBtn, 0);
        ov.addView(row);
        return ov;
    }

    private View buildBranchBEndOverlay() {
        LinearLayout ov = new LinearLayout(this);
        ov.setOrientation(LinearLayout.VERTICAL);
        ov.setGravity(Gravity.CENTER);
        ov.setBackgroundColor(0xC2101026);
        ov.setPadding(TvUiHelper.dp(this, 44), TvUiHelper.dp(this, 28),
                TvUiHelper.dp(this, 44), TvUiHelper.dp(this, 28));

        TextView t = new TextView(this);
        t.setText("😅 Ôi! Chọn B vui nhưng hơi lộn xộn nhỉ!");
        t.setTextColor(TvUiHelper.COLOR_GOLD);
        t.setTextSize(26);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setGravity(Gravity.CENTER);
        ov.addView(t);

        TextView sub = new TextView(this);
        sub.setText("Bé có muốn quay lại chọn A để nhận Ngôi Sao Tự Lập không?");
        sub.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
        sub.setTextSize(17);
        sub.setPadding(0, TvUiHelper.dp(this, 8), 0, TvUiHelper.dp(this, 24));
        ov.addView(sub);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        tryABtn = makeActionBtn("✨  Thử chọn A (Nhận Sao!)", true, this::startBranchA);
        Button replayBBtn = makeActionBtn("↺  Xem lại nhánh B", false, this::startBranchB);
        Button homeBtn = makeActionBtn("🏠  Trang chủ", false, this::finish);

        addSpaced(row, tryABtn, 14);
        addSpaced(row, replayBBtn, 14);
        addSpaced(row, homeBtn, 0);
        ov.addView(row);
        return ov;
    }

    private View buildBranchAEndOverlay() {
        LinearLayout ov = new LinearLayout(this);
        ov.setOrientation(LinearLayout.VERTICAL);
        ov.setGravity(Gravity.CENTER);
        ov.setBackgroundColor(0xC8101026);
        ov.setPadding(TvUiHelper.dp(this, 48), TvUiHelper.dp(this, 26),
                TvUiHelper.dp(this, 48), TvUiHelper.dp(this, 26));

        starEarnedView = new TextView(this);
        starEarnedView.setText("⭐  " + episode.badgeTitle + "  ⭐");
        starEarnedView.setTextColor(TvUiHelper.COLOR_GOLD);
        starEarnedView.setTextSize(28);
        starEarnedView.setTypeface(Typeface.DEFAULT_BOLD);
        starEarnedView.setGravity(Gravity.CENTER);
        ov.addView(starEarnedView);

        LinearLayout moralBox = new LinearLayout(this);
        moralBox.setOrientation(LinearLayout.VERTICAL);
        moralBox.setGravity(Gravity.CENTER);
        moralBox.setPadding(TvUiHelper.dp(this, 28), TvUiHelper.dp(this, 14),
                TvUiHelper.dp(this, 28), TvUiHelper.dp(this, 14));
        moralBox.setBackground(TvUiHelper.roundRect(0xFFFFF8DC, TvUiHelper.dp(this, 20),
                TvUiHelper.dp(this, 4), TvUiHelper.COLOR_ORANGE));

        TextView kicker = new TextView(this);
        kicker.setText("💡 BÀI HỌC HÔM NAY · Ý NGHĨA CÂU CHUYỆN");
        kicker.setTextColor(0xFFD9480F);
        kicker.setTextSize(13);
        kicker.setTypeface(Typeface.DEFAULT_BOLD);
        kicker.setGravity(Gravity.CENTER);
        moralBox.addView(kicker);

        moralTextView = new TextView(this);
        moralTextView.setText(episode.moralSummary.isEmpty() ? episode.badgeTitle : episode.moralSummary);
        moralTextView.setTextColor(0xFF1F2430);
        moralTextView.setTextSize(22);
        moralTextView.setTypeface(Typeface.DEFAULT_BOLD);
        moralTextView.setGravity(Gravity.CENTER);
        moralTextView.setPadding(0, TvUiHelper.dp(this, 4), 0, 0);
        moralBox.addView(moralTextView);

        LinearLayout.LayoutParams mLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        mLp.topMargin = TvUiHelper.dp(this, 16);
        mLp.bottomMargin = TvUiHelper.dp(this, 24);
        ov.addView(moralBox, mLp);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        if (nextPlayable != null) {
            homeOrNextBtn = makeActionBtn("▶  Tập tiếp theo (" + nextPlayable.paddedNumber() + ")", true, () -> {
                Intent i = new Intent(this, PlayerActivity.class);
                i.putExtra(EXTRA_EPISODE_NUMBER, nextPlayable.episode);
                startActivity(i);
                finish();
            });
        } else {
            homeOrNextBtn = makeActionBtn("🏠  Về danh sách tập", true, this::finish);
        }
        Button tryBBtn = makeActionBtn("🎮  Thử xem nhánh B", false, this::startBranchB);
        Button replayBtn = makeActionBtn("↺  Xem lại từ đầu", false, this::startIntro);

        addSpaced(row, homeOrNextBtn, 14);
        addSpaced(row, tryBBtn, 14);
        addSpaced(row, replayBtn, 0);
        ov.addView(row);
        return ov;
    }

    private View buildErrorOverlay() {
        LinearLayout ov = new LinearLayout(this);
        ov.setOrientation(LinearLayout.VERTICAL);
        ov.setGravity(Gravity.CENTER);
        ov.setBackgroundColor(0xD8141226);
        ov.setPadding(TvUiHelper.dp(this, 40), TvUiHelper.dp(this, 24),
                TvUiHelper.dp(this, 40), TvUiHelper.dp(this, 24));

        errorMsgView = new TextView(this);
        errorMsgView.setText("Không phát được video. Vui lòng kiểm tra mạng hoặc thử lại.");
        errorMsgView.setTextColor(TvUiHelper.COLOR_TEXT);
        errorMsgView.setTextSize(19);
        errorMsgView.setGravity(Gravity.CENTER);
        errorMsgView.setPadding(0, 0, 0, TvUiHelper.dp(this, 20));
        ov.addView(errorMsgView);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        retryErrBtn = makeActionBtn("↺  Thử lại", true, this::startIntro);
        Button backBtn = makeActionBtn("🏠  Trang chủ", false, this::finish);
        addSpaced(row, retryErrBtn, 14);
        addSpaced(row, backBtn, 0);
        ov.addView(row);
        return ov;
    }

    private Button makeActionBtn(String label, boolean primary, Runnable onClick) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setPadding(TvUiHelper.dp(this, 22), 0, TvUiHelper.dp(this, 22), 0);
        b.setTextColor(primary ? 0xFF1F1605 : TvUiHelper.COLOR_TEXT);
        b.setBackground(TvUiHelper.focusableBackground(
                this,
                primary ? TvUiHelper.COLOR_GOLD : 0xFF2D2954,
                primary ? TvUiHelper.COLOR_ORANGE : 0xFF1F1C3C,
                primary ? 0xFFFFE066 : 0xFF0CA678,
                primary ? TvUiHelper.COLOR_GOLD : 0xFF087F5B,
                16,
                primary ? 0xFFFFF3BF : 0xFF554E8F
        ));
        b.setMinimumHeight(TvUiHelper.dp(this, 50));
        b.setOnClickListener(v -> {
            sfx.playSelect();
            onClick.run();
        });
        TvUiHelper.attachFocusScale(b, 1.06f, sfx, null);
        return b;
    }

    private void addSpaced(LinearLayout row, View v, int rightMarginDp) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, TvUiHelper.dp(this, 50));
        lp.rightMargin = TvUiHelper.dp(this, rightMarginDp);
        row.addView(v, lp);
    }

    private void hideAllOverlays() {
        choiceOverlay.setVisibility(View.GONE);
        pauseOverlay.setVisibility(View.GONE);
        branchBEndOverlay.setVisibility(View.GONE);
        branchAEndOverlay.setVisibility(View.GONE);
        errorOverlay.setVisibility(View.GONE);
    }

    private void startIntro() {
        stage = Stage.INTRO;
        paused = false;
        hideAllOverlays();
        titleChip.setAlpha(1f);
        titleChip.setVisibility(View.VISIBLE);
        handler.removeCallbacks(hideChipRunnable);
        handler.postDelayed(hideChipRunnable, 3400);
        playSource(episode.introSource);
    }

    private void showChoiceStage() {
        flushWatchedTime();
        releasePlayer();
        spinner.setVisibility(View.GONE);
        stage = Stage.CHOICE;
        paused = false;
        hideAllOverlays();
        titleChip.setVisibility(View.GONE);
        choiceOverlay.setVisibility(View.VISIBLE);
        cardA.post(cardA::requestFocus);
    }

    private void startBranchA() {
        stage = Stage.BRANCH_A;
        paused = false;
        hideAllOverlays();
        titleChip.setVisibility(View.GONE);
        playSource(episode.branchASource);
    }

    private void startBranchB() {
        stage = Stage.BRANCH_B;
        paused = false;
        hideAllOverlays();
        titleChip.setVisibility(View.GONE);
        playSource(episode.branchBSource);
    }

    private void playSource(String source) {
        flushWatchedTime();
        releasePlayer();
        if (!surfaceReady) return;

        final int sessionId = playSession.incrementAndGet();
        boolean isHttps = source.startsWith("https://");
        spinner.setVisibility(isHttps ? View.VISIBLE : View.GONE);

        if (isHttps) {
            new Thread(() -> {
                final String resolved = resolveHttpsRedirects(source, 4);
                runOnUiThread(() -> {
                    if (playSession.get() != sessionId || isFinishing() || !surfaceReady) {
                        return;
                    }
                    if (resolved == null) {
                        spinner.setVisibility(View.GONE);
                        stage = Stage.ERROR;
                        hideAllOverlays();
                        errorMsgView.setText("Không kết nối được video HTTPS. Bố mẹ kiểm tra mạng hoặc thử lại nhé.");
                        errorOverlay.setVisibility(View.VISIBLE);
                        retryErrBtn.post(retryErrBtn::requestFocus);
                        return;
                    }
                    startMediaPlayer(resolved, true);
                });
            }, "video-redirect").start();
        } else {
            startMediaPlayer(source, false);
        }
    }

    private void startMediaPlayer(String source, boolean isHttps) {
        try {
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setDisplay(surfaceView.getHolder());
            mediaPlayer.setOnVideoSizeChangedListener((mp, w, h) -> {
                if (w > 0 && h > 0) {
                    pendingVideoW = w;
                    pendingVideoH = h;
                    applyAspectFit();
                }
            });
            mediaPlayer.setOnPreparedListener(mp -> {
                spinner.setVisibility(View.GONE);
                applyAspectFit();
                mp.start();
                activePlayStartMs = System.currentTimeMillis();
            });
            mediaPlayer.setOnCompletionListener(mp -> {
                flushWatchedTime();
                onClipCompleted();
            });
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                flushWatchedTime();
                spinner.setVisibility(View.GONE);
                stage = Stage.ERROR;
                hideAllOverlays();
                errorMsgView.setText("Không phát được video (mã " + what + "). Bố mẹ kiểm tra mạng hoặc bấm Thử lại nhé.");
                errorOverlay.setVisibility(View.VISIBLE);
                retryErrBtn.post(retryErrBtn::requestFocus);
                return true;
            });

            if (source.startsWith("asset://")) {
                String assetPath = source.substring("asset://".length());
                try (AssetFileDescriptor afd = getAssets().openFd(assetPath)) {
                    mediaPlayer.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                }
            } else if (isHttps) {
                mediaPlayer.setDataSource(this, Uri.parse(source));
            } else {
                throw new IllegalArgumentException("Nguồn video không được hỗ trợ");
            }
            mediaPlayer.prepareAsync();
        } catch (Exception ex) {
            spinner.setVisibility(View.GONE);
            stage = Stage.ERROR;
            hideAllOverlays();
            errorMsgView.setText("Lỗi mở video: " + ex.getMessage());
            errorOverlay.setVisibility(View.VISIBLE);
            retryErrBtn.post(retryErrBtn::requestFocus);
        }
    }

    private String resolveHttpsRedirects(String startUrl, int maxHops) {
        String current = startUrl;
        for (int hop = 0; hop <= maxHops; hop++) {
            if (current == null || !current.toLowerCase().startsWith("https://")) {
                return null;
            }
            HttpURLConnection conn = null;
            try {
                URI uri = new URI(current);
                conn = (HttpURLConnection) uri.toURL().openConnection();
                conn.setRequestMethod("HEAD");
                conn.setInstanceFollowRedirects(false);
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                int code = conn.getResponseCode();
                if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                    String loc = conn.getHeaderField("Location");
                    if (loc == null || loc.trim().isEmpty()) return null;
                    current = uri.resolve(loc.trim()).toString();
                    continue;
                }
                if (code >= 200 && code < 300) {
                    return current;
                }
                // Some CDNs reject HEAD with 403/405; hand off original HTTPS URL to MediaPlayer directly.
                if (code == 403 || code == 405) {
                    return current;
                }
                return null;
            } catch (Exception ex) {
                // Fall back to passing the HTTPS URL directly so MediaPlayer handles transient quirks.
                return hop == 0 ? startUrl : current;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        return current;
    }

    private void onClipCompleted() {
        if (stage == Stage.INTRO) {
            showChoiceStage();
        } else if (stage == Stage.BRANCH_B) {
            stage = Stage.BRANCH_B_END;
            hideAllOverlays();
            branchBEndOverlay.setVisibility(View.VISIBLE);
            tryABtn.post(tryABtn::requestFocus);
        } else if (stage == Stage.BRANCH_A) {
            stage = Stage.BRANCH_A_END;
            boolean newlyEarned = profiles.awardStar(episode.episode);
            sfx.playStar();
            starEarnedView.setText(newlyEarned
                    ? ("🎉 NHẬN MỚI: ⭐ " + episode.badgeTitle + " ⭐")
                    : ("⭐  " + episode.badgeTitle + "  ⭐"));
            hideAllOverlays();
            branchAEndOverlay.setVisibility(View.VISIBLE);
            homeOrNextBtn.post(homeOrNextBtn::requestFocus);
        }
    }

    private void applyAspectFit() {
        int parentW = root.getWidth();
        int parentH = root.getHeight();
        if (parentW <= 0 || parentH <= 0 || pendingVideoW <= 0 || pendingVideoH <= 0) return;

        float videoRatio = (float) pendingVideoW / pendingVideoH;
        float parentRatio = (float) parentW / parentH;
        int outW, outH;
        if (parentRatio > videoRatio) {
            outH = parentH;
            outW = Math.round(parentH * videoRatio);
        } else {
            outW = parentW;
            outH = Math.round(parentW / videoRatio);
        }
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) surfaceView.getLayoutParams();
        lp.width = outW;
        lp.height = outH;
        lp.gravity = Gravity.CENTER;
        surfaceView.setLayoutParams(lp);
    }

    private void togglePause() {
        if (mediaPlayer == null) return;
        if (stage != Stage.INTRO && stage != Stage.BRANCH_A && stage != Stage.BRANCH_B) return;
        if (!paused) {
            paused = true;
            flushWatchedTime();
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.pause();
            } catch (IllegalStateException ignored) {}
            pauseOverlay.setVisibility(View.VISIBLE);
            resumeBtn.post(resumeBtn::requestFocus);
        } else {
            resumePlayback();
        }
    }

    private void resumePlayback() {
        paused = false;
        pauseOverlay.setVisibility(View.GONE);
        try {
            if (mediaPlayer != null) {
                mediaPlayer.start();
                activePlayStartMs = System.currentTimeMillis();
            }
        } catch (IllegalStateException ignored) {}
    }

    private void flushWatchedTime() {
        if (activePlayStartMs > 0L) {
            int secs = (int) ((System.currentTimeMillis() - activePlayStartMs) / 1000L);
            activePlayStartMs = 0L;
            if (secs > 0) {
                profiles.addWatchedSeconds(TvUiHelper.todayKey(), secs);
            }
        }
    }

    private void releasePlayer() {
        if (mediaPlayer != null) {
            try {
                mediaPlayer.stop();
            } catch (IllegalStateException ignored) {}
            try {
                mediaPlayer.release();
            } catch (RuntimeException ignored) {}
            mediaPlayer = null;
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (stage == Stage.CHOICE) {
            if (keyCode == KeyEvent.KEYCODE_1 || keyCode == KeyEvent.KEYCODE_NUMPAD_1) {
                sfx.playSelect();
                startBranchA();
                return true;
            }
            if (keyCode == KeyEvent.KEYCODE_2 || keyCode == KeyEvent.KEYCODE_NUMPAD_2) {
                sfx.playSelect();
                startBranchB();
                return true;
            }
        }
        if (keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || keyCode == KeyEvent.KEYCODE_SPACE) {
            if (stage == Stage.INTRO || stage == Stage.BRANCH_A || stage == Stage.BRANCH_B) {
                togglePause();
                return true;
            }
        }
        if (keyCode == KeyEvent.KEYCODE_DPAD_CENTER || keyCode == KeyEvent.KEYCODE_ENTER) {
            if ((stage == Stage.INTRO || stage == Stage.BRANCH_A || stage == Stage.BRANCH_B) && !paused) {
                togglePause();
                return true;
            }
        }
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            if (paused) {
                resumePlayback();
                return true;
            }
            finish();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public void surfaceCreated(SurfaceHolder holder) {
        surfaceReady = true;
        if (stage == Stage.INTRO && mediaPlayer == null) {
            startIntro();
        }
    }

    @Override
    public void surfaceChanged(SurfaceHolder holder, int format, int width, int height) {
        applyAspectFit();
    }

    @Override
    public void surfaceDestroyed(SurfaceHolder holder) {
        surfaceReady = false;
        flushWatchedTime();
        releasePlayer();
    }

    @Override
    protected void onPause() {
        super.onPause();
        flushWatchedTime();
        if (mediaPlayer != null && !paused) {
            try {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.pause();
                    paused = true;
                }
            } catch (IllegalStateException ignored) {}
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        TvUiHelper.enableFullscreen(this);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        handler.removeCallbacksAndMessages(null);
        flushWatchedTime();
        releasePlayer();
        if (sfx != null) sfx.release();
    }
}

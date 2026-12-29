package com.chudauhop.tulap.tv;

import android.app.Activity;
import android.app.Dialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.TextUtils;
import android.util.LruCache;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import com.chudauhop.tulap.tv.data.AndroidPrefsStore;
import com.chudauhop.tulap.tv.data.CatalogRepository;
import com.chudauhop.tulap.tv.data.ProfileManager;
import com.chudauhop.tulap.tv.model.Episode;
import com.chudauhop.tulap.tv.model.KidProfile;
import com.chudauhop.tulap.tv.ui.ParentGateDialog;
import com.chudauhop.tulap.tv.ui.ParentSettingsDialog;
import com.chudauhop.tulap.tv.ui.ProfilePickerDialog;
import com.chudauhop.tulap.tv.ui.SoundFx;
import com.chudauhop.tulap.tv.ui.StarsBoardDialog;
import com.chudauhop.tulap.tv.ui.TvUiHelper;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;

/**
 * Netflix Kids-style Android TV Home Screen with dynamic Hero Banner,
 * 15-episode horizontal D-pad carousel, Star Board, multi-kid profiles,
 * and Families-compliant Parent Gate.
 */
public class MainActivity extends Activity {
    private ProfileManager profiles;
    private CatalogRepository repo;
    private SoundFx sfx;

    private List<Episode> episodes = new ArrayList<>();
    private Episode selectedEpisode;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final LruCache<String, Bitmap> thumbCache = new LruCache<>(16);

    private Button profileBtn;
    private Button starsBtn;
    private Button parentBtn;
    private Button heroCtaBtn;

    private FrameLayout heroBgBox;
    private ImageView heroBgImage;
    private TextView heroBgEmoji;
    private TextView heroBadge;
    private TextView heroTitle;
    private TextView heroDesc;
    private TextView heroMeta;

    private HorizontalScrollView carouselScroll;
    private LinearLayout carouselRow;
    private View firstCardView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        TvUiHelper.enableFullscreen(this);

        AndroidPrefsStore store = new AndroidPrefsStore(this);
        profiles = new ProfileManager(store);
        repo = new CatalogRepository(this, store);
        sfx = new SoundFx(this);
        episodes = repo.loadEpisodes();
        if (!episodes.isEmpty()) {
            selectedEpisode = episodes.get(0);
        }

        buildUi();
        refreshHeader();
        rebuildCarousel();
        if (selectedEpisode != null) {
            updateHero(selectedEpisode);
        }

        // Optional silent daily episode sync if parent configured an HTTPS catalog URL
        String remoteUrl = profiles.getRemoteFeedUrl();
        if (remoteUrl != null && !remoteUrl.trim().isEmpty()) {
            repo.refreshRemoteAsync(remoteUrl, (ok, msg, updated) -> {
                if (ok && updated != null && !updated.isEmpty()) {
                    episodes = updated;
                    int keepEp = selectedEpisode != null ? selectedEpisode.episode : 1;
                    selectedEpisode = findEpisode(keepEp);
                    rebuildCarousel();
                    updateHero(selectedEpisode);
                    refreshHeader();
                }
            });
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        TvUiHelper.enableFullscreen(this);
        episodes = repo.loadEpisodes();
        refreshHeader();
        rebuildCarousel();
        if (selectedEpisode != null) {
            selectedEpisode = findEpisode(selectedEpisode.episode);
            updateHero(selectedEpisode);
        }
        if (firstCardView != null && getCurrentFocus() == null) {
            firstCardView.post(firstCardView::requestFocus);
        }
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (sfx != null) sfx.release();
    }

    private void buildUi() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(TvUiHelper.COLOR_BG_DARK);
        root.setPadding(
                TvUiHelper.dp(this, 36), TvUiHelper.dp(this, 18),
                TvUiHelper.dp(this, 36), TvUiHelper.dp(this, 16));

        // === TOP BAR ===
        LinearLayout topBar = new LinearLayout(this);
        topBar.setOrientation(LinearLayout.HORIZONTAL);
        topBar.setGravity(Gravity.CENTER_VERTICAL);
        topBar.setPadding(0, 0, 0, TvUiHelper.dp(this, 12));

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.mipmap.ic_launcher);
        LinearLayout.LayoutParams logoLp = new LinearLayout.LayoutParams(
                TvUiHelper.dp(this, 42), TvUiHelper.dp(this, 42));
        logoLp.rightMargin = TvUiHelper.dp(this, 12);
        topBar.addView(logo, logoLp);

        LinearLayout brandCol = new LinearLayout(this);
        brandCol.setOrientation(LinearLayout.VERTICAL);
        TextView brandTitle = new TextView(this);
        brandTitle.setText("Chú Đầu Hộp TV");
        brandTitle.setTextColor(TvUiHelper.COLOR_GOLD);
        brandTitle.setTextSize(20);
        brandTitle.setTypeface(Typeface.DEFAULT_BOLD);
        brandCol.addView(brandTitle);
        TextView brandSub = new TextView(this);
        brandSub.setText("Phiêu Lưu Tự Lập · Không Quảng Cáo");
        brandSub.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
        brandSub.setTextSize(11);
        brandCol.addView(brandSub);
        topBar.addView(brandCol, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1.0f));

        profileBtn = makeTopPill("🐶 Bé Ngoan");
        profileBtn.setId(View.generateViewId());
        profileBtn.setOnClickListener(v -> {
            sfx.playSelect();
            ProfilePickerDialog.show(this, profiles, sfx, () -> {
                refreshHeader();
                rebuildCarousel();
                if (selectedEpisode != null) updateHero(selectedEpisode);
            });
        });

        starsBtn = makeTopPill("⭐ Sưu Tầm Sao");
        starsBtn.setId(View.generateViewId());
        starsBtn.setOnClickListener(v -> {
            sfx.playSelect();
            StarsBoardDialog.show(this, profiles, episodes, sfx);
        });

        parentBtn = makeTopPill("🔒 Phụ huynh");
        parentBtn.setId(View.generateViewId());
        parentBtn.setOnClickListener(v -> {
            sfx.playSelect();
            ParentGateDialog.show(this, sfx, () ->
                    ParentSettingsDialog.show(this, profiles, repo, sfx, updated -> {
                        episodes = updated;
                        rebuildCarousel();
                        if (selectedEpisode != null) {
                            selectedEpisode = findEpisode(selectedEpisode.episode);
                            updateHero(selectedEpisode);
                        }
                        refreshHeader();
                    }));
        });

        LinearLayout.LayoutParams pillLp1 = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, TvUiHelper.dp(this, 40));
        pillLp1.rightMargin = TvUiHelper.dp(this, 10);
        topBar.addView(profileBtn, pillLp1);

        LinearLayout.LayoutParams pillLp2 = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, TvUiHelper.dp(this, 40));
        pillLp2.rightMargin = TvUiHelper.dp(this, 10);
        topBar.addView(starsBtn, pillLp2);

        topBar.addView(parentBtn, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, TvUiHelper.dp(this, 40)));

        root.addView(topBar, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        // === HERO BANNER ===
        heroBgBox = new FrameLayout(this);
        heroBgBox.setClipToOutline(true);
        heroBgBox.setBackground(TvUiHelper.roundRect(0xFF1F1C3C, TvUiHelper.dp(this, 20),
                TvUiHelper.dp(this, 2), 0xFF3E3A66));

        heroBgImage = new ImageView(this);
        heroBgImage.setScaleType(ImageView.ScaleType.CENTER_CROP);
        heroBgBox.addView(heroBgImage, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        heroBgEmoji = new TextView(this);
        heroBgEmoji.setTextSize(88);
        heroBgEmoji.setGravity(Gravity.CENTER);
        heroBgEmoji.setTextColor(0xFFFFFFFF);
        heroBgEmoji.setAlpha(0.85f);
        FrameLayout.LayoutParams emojiLp = new FrameLayout.LayoutParams(
                TvUiHelper.dp(this, 220), TvUiHelper.dp(this, 220), Gravity.END | Gravity.CENTER_VERTICAL);
        emojiLp.rightMargin = TvUiHelper.dp(this, 44);
        heroBgBox.addView(heroBgEmoji, emojiLp);

        View scrim = new View(this);
        GradientDrawable scrimGrad = new GradientDrawable(
                GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{0xF2121028, 0xCC121028, 0x33121028, 0x10121028});
        scrimGrad.setCornerRadius(TvUiHelper.dp(this, 20));
        scrim.setBackground(scrimGrad);
        heroBgBox.addView(scrim, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        LinearLayout heroContent = new LinearLayout(this);
        heroContent.setOrientation(LinearLayout.VERTICAL);
        heroContent.setGravity(Gravity.CENTER_VERTICAL);
        heroContent.setPadding(
                TvUiHelper.dp(this, 28), TvUiHelper.dp(this, 18),
                TvUiHelper.dp(this, 28), TvUiHelper.dp(this, 18));

        heroBadge = new TextView(this);
        heroBadge.setTextColor(0xFF261B08);
        heroBadge.setTextSize(12);
        heroBadge.setTypeface(Typeface.DEFAULT_BOLD);
        heroBadge.setPadding(TvUiHelper.dp(this, 14), TvUiHelper.dp(this, 5),
                TvUiHelper.dp(this, 14), TvUiHelper.dp(this, 5));
        heroBadge.setBackground(TvUiHelper.roundRect(TvUiHelper.COLOR_GOLD, TvUiHelper.dp(this, 99), 0, 0));
        LinearLayout.LayoutParams badgeLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        badgeLp.bottomMargin = TvUiHelper.dp(this, 8);
        heroContent.addView(heroBadge, badgeLp);

        heroTitle = new TextView(this);
        heroTitle.setTextColor(TvUiHelper.COLOR_TEXT);
        heroTitle.setTextSize(30);
        heroTitle.setTypeface(Typeface.DEFAULT_BOLD);
        heroTitle.setMaxLines(1);
        heroTitle.setEllipsize(TextUtils.TruncateAt.END);
        heroContent.addView(heroTitle, new LinearLayout.LayoutParams(
                TvUiHelper.dp(this, 620), LinearLayout.LayoutParams.WRAP_CONTENT));

        heroDesc = new TextView(this);
        heroDesc.setTextColor(TvUiHelper.COLOR_TEXT_SOFT);
        heroDesc.setTextSize(15);
        heroDesc.setMaxLines(2);
        heroDesc.setPadding(0, TvUiHelper.dp(this, 6), 0, TvUiHelper.dp(this, 6));
        heroContent.addView(heroDesc, new LinearLayout.LayoutParams(
                TvUiHelper.dp(this, 580), LinearLayout.LayoutParams.WRAP_CONTENT));

        heroMeta = new TextView(this);
        heroMeta.setTextColor(TvUiHelper.COLOR_GOLD_FOCUS);
        heroMeta.setTextSize(13);
        heroMeta.setPadding(0, 0, 0, TvUiHelper.dp(this, 12));
        heroContent.addView(heroMeta);

        heroCtaBtn = new Button(this);
        heroCtaBtn.setId(View.generateViewId());
        heroCtaBtn.setAllCaps(false);
        heroCtaBtn.setTextSize(16);
        heroCtaBtn.setTypeface(Typeface.DEFAULT_BOLD);
        heroCtaBtn.setPadding(TvUiHelper.dp(this, 24), 0, TvUiHelper.dp(this, 24), 0);
        heroCtaBtn.setOnClickListener(v -> {
            if (selectedEpisode != null) onEpisodeClicked(selectedEpisode);
        });
        TvUiHelper.attachFocusScale(heroCtaBtn, 1.05f, sfx, null);
        heroContent.addView(heroCtaBtn, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, TvUiHelper.dp(this, 48)));

        heroBgBox.addView(heroContent, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        LinearLayout.LayoutParams heroLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 0, 1.05f);
        heroLp.bottomMargin = TvUiHelper.dp(this, 14);
        root.addView(heroBgBox, heroLp);

        // === CAROUSEL SECTION ===
        LinearLayout labelRow = new LinearLayout(this);
        labelRow.setOrientation(LinearLayout.HORIZONTAL);
        labelRow.setGravity(Gravity.CENTER_VERTICAL);
        TextView secTitle = new TextView(this);
        secTitle.setText("DANH SÁCH 15 TẬP · BÉ CHỌN A HAY B");
        secTitle.setTextColor(TvUiHelper.COLOR_TEXT);
        secTitle.setTextSize(15);
        secTitle.setTypeface(Typeface.DEFAULT_BOLD);
        labelRow.addView(secTitle, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1.0f));

        TextView hint = new TextView(this);
        hint.setText(R.string.remote_hint);
        hint.setTextColor(TvUiHelper.COLOR_TEXT_MUTED);
        hint.setTextSize(12);
        labelRow.addView(hint);
        root.addView(labelRow, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        carouselScroll = new HorizontalScrollView(this);
        carouselScroll.setHorizontalScrollBarEnabled(false);
        carouselScroll.setClipChildren(false);
        carouselScroll.setClipToPadding(false);
        carouselScroll.setPadding(TvUiHelper.dp(this, 6), TvUiHelper.dp(this, 10),
                TvUiHelper.dp(this, 12), TvUiHelper.dp(this, 10));

        carouselRow = new LinearLayout(this);
        carouselRow.setOrientation(LinearLayout.HORIZONTAL);
        carouselRow.setClipChildren(false);
        carouselRow.setClipToPadding(false);
        carouselScroll.addView(carouselRow);

        LinearLayout.LayoutParams carLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, TvUiHelper.dp(this, 152));
        root.addView(carouselScroll, carLp);

        // Wire D-pad vertical flow cleanly
        profileBtn.setNextFocusDownId(heroCtaBtn.getId());
        starsBtn.setNextFocusDownId(heroCtaBtn.getId());
        parentBtn.setNextFocusDownId(heroCtaBtn.getId());
        heroCtaBtn.setNextFocusUpId(profileBtn.getId());

        setContentView(root);
    }

    private Button makeTopPill(String text) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(13);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setTextColor(TvUiHelper.COLOR_TEXT);
        b.setPadding(TvUiHelper.dp(this, 16), 0, TvUiHelper.dp(this, 16), 0);
        b.setBackground(TvUiHelper.focusableBackground(
                this, 0xFF28244A, 0xFF1E1B38, 0xFF7048E8, 0xFF5F3DC4, 99, 0xFF4F4880));
        TvUiHelper.attachFocusScale(b, 1.06f, sfx, null);
        return b;
    }

    private void refreshHeader() {
        KidProfile p = profiles.getActiveProfile();
        profileBtn.setText(p.avatarEmoji + "  " + p.name + "  ·  ★ " + p.starCount() + "/" + episodes.size());
    }

    private void updateHero(Episode ep) {
        if (ep == null) return;
        selectedEpisode = ep;
        boolean earned = profiles.hasStar(ep.episode);

        if ("thumb_tap_01".equals(ep.thumbDrawable)) {
            heroBgImage.setTag(null);
            heroBgImage.setVisibility(View.VISIBLE);
            heroBgImage.setImageResource(R.drawable.thumb_tap_01);
            heroBgEmoji.setVisibility(View.GONE);
            heroBgBox.setBackground(TvUiHelper.roundRect(0xFF1F1C3C, TvUiHelper.dp(this, 20),
                    TvUiHelper.dp(this, 2), 0xFF3E3A66));
        } else {
            heroBgImage.setVisibility(View.GONE);
            heroBgEmoji.setVisibility(View.VISIBLE);
            heroBgEmoji.setText(ep.roomEmoji());
            heroBgBox.setBackground(TvUiHelper.gradientRect(
                    TvUiHelper.roomPrimaryColor(ep.room),
                    TvUiHelper.roomSecondaryColor(ep.room),
                    TvUiHelper.dp(this, 20),
                    TvUiHelper.dp(this, 2),
                    0xFF554E8F));
            if (ep.thumbUrl != null && ep.thumbUrl.startsWith("https://")) {
                loadRemoteThumbAsync(ep.thumbUrl, heroBgImage, heroBgEmoji, ep.episode, true);
            } else {
                heroBgImage.setTag(null);
            }
        }

        String statusTag = ep.isPlayable()
                ? (earned ? "★ ĐÃ ĐẠT NGÔI SAO" : "● SẴN SÀNG XEM")
                : "🕒 SẮP RA MẮT";
        heroBadge.setText("TẬP " + ep.paddedNumber() + "  ·  " + ep.roomLabel().toUpperCase()
                + "  ·  " + ep.habit.toUpperCase() + "  ·  " + statusTag);
        heroTitle.setText(ep.title);
        heroDesc.setText(ep.moralSummary.isEmpty()
                ? ("Tình huống: " + ep.dilemma + " — Bé sẽ chọn A hay B?")
                : ("💡 " + ep.moralSummary));
        heroMeta.setText(ep.choiceALabel + "    |    " + ep.choiceBLabel);

        if (ep.isPlayable()) {
            heroCtaBtn.setText(earned ? "▶  XEM LẠI TẬP " + ep.paddedNumber() : "▶  XEM & TƯƠNG TÁC NGAY");
            heroCtaBtn.setTextColor(0xFF1F1605);
            heroCtaBtn.setBackground(TvUiHelper.focusableBackground(
                    this, TvUiHelper.COLOR_GOLD, TvUiHelper.COLOR_ORANGE,
                    0xFFFFE066, TvUiHelper.COLOR_GOLD, 16, 0xFFFFF3BF));
        } else {
            heroCtaBtn.setText("🕒  Sắp ra mắt · Đồng bộ trong Phụ huynh");
            heroCtaBtn.setTextColor(TvUiHelper.COLOR_TEXT);
            heroCtaBtn.setBackground(TvUiHelper.focusableBackground(
                    this, 0xFF393463, 0xFF28244A, 0xFF5B53A1, 0xFF3E3875, 16, 0xFF6A62A6));
        }
    }

    private void loadRemoteThumbAsync(String urlStr, ImageView target, View fallback, int expectedEp, boolean isHero) {
        Bitmap cached = thumbCache.get(urlStr);
        if (cached != null) {
            target.setTag(urlStr);
            target.setImageBitmap(cached);
            target.setVisibility(View.VISIBLE);
            if (fallback != null) fallback.setVisibility(View.GONE);
            return;
        }
        target.setTag(urlStr);
        new Thread(() -> {
            Bitmap bmp = downloadHttpsBitmap(urlStr, 3);
            if (bmp == null) return;
            thumbCache.put(urlStr, bmp);
            mainHandler.post(() -> {
                if (isFinishing()) return;
                if (isHero && (selectedEpisode == null || selectedEpisode.episode != expectedEp)) return;
                if (!urlStr.equals(target.getTag())) return;
                target.setImageBitmap(bmp);
                target.setVisibility(View.VISIBLE);
                if (fallback != null) fallback.setVisibility(View.GONE);
            });
        }, "thumb-load").start();
    }

    private Bitmap downloadHttpsBitmap(String startUrl, int maxHops) {
        String current = startUrl;
        for (int hop = 0; hop <= maxHops; hop++) {
            if (current == null || !current.toLowerCase().startsWith("https://")) return null;
            HttpURLConnection conn = null;
            try {
                URI uri = new URI(current);
                conn = (HttpURLConnection) uri.toURL().openConnection();
                conn.setRequestMethod("GET");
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
                    try (InputStream is = conn.getInputStream()) {
                        return BitmapFactory.decodeStream(is);
                    }
                }
                return null;
            } catch (Exception ignored) {
                return null;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        return null;
    }

    private void rebuildCarousel() {
        carouselRow.removeAllViews();
        firstCardView = null;
        for (int i = 0; i < episodes.size(); i++) {
            final Episode ep = episodes.get(i);
            final boolean earned = profiles.hasStar(ep.episode);

            LinearLayout card = new LinearLayout(this);
            card.setId(View.generateViewId());
            card.setOrientation(LinearLayout.VERTICAL);
            card.setFocusable(true);
            card.setClickable(true);
            card.setPadding(TvUiHelper.dp(this, 6), TvUiHelper.dp(this, 6),
                    TvUiHelper.dp(this, 6), TvUiHelper.dp(this, 8));
            card.setBackground(TvUiHelper.focusableBackground(
                    this,
                    ep.isPlayable() ? 0xFF272348 : 0xFF1B1932,
                    ep.isPlayable() ? 0xFF1E1B38 : 0xFF16142A,
                    ep.isPlayable() ? 0xFF0CA678 : 0xFF3E3875,
                    ep.isPlayable() ? 0xFF087F5B : 0xFF2A2650,
                    14,
                    ep.isPlayable() ? TvUiHelper.COLOR_GOLD : 0xFF343059
            ));

            FrameLayout art = new FrameLayout(this);
            art.setClipToOutline(true);
            if ("thumb_tap_01".equals(ep.thumbDrawable)) {
                ImageView iv = new ImageView(this);
                iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
                iv.setImageResource(R.drawable.thumb_tap_01);
                art.addView(iv, new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
            } else {
                art.setBackground(TvUiHelper.gradientRect(
                        TvUiHelper.roomPrimaryColor(ep.room),
                        TvUiHelper.roomSecondaryColor(ep.room),
                        TvUiHelper.dp(this, 9), 0, 0));
                TextView emo = new TextView(this);
                emo.setText(ep.roomEmoji());
                emo.setTextSize(32);
                emo.setGravity(Gravity.CENTER);
                art.addView(emo, new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
                if (ep.thumbUrl != null && ep.thumbUrl.startsWith("https://")) {
                    ImageView iv = new ImageView(this);
                    iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
                    iv.setVisibility(View.GONE);
                    art.addView(iv, new FrameLayout.LayoutParams(
                            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
                    loadRemoteThumbAsync(ep.thumbUrl, iv, emo, ep.episode, false);
                }
            }

            TextView cornerBadge = new TextView(this);
            cornerBadge.setText(ep.isPlayable() ? (earned ? "★" : "● HD") : "🔒");
            cornerBadge.setTextSize(11);
            cornerBadge.setTypeface(Typeface.DEFAULT_BOLD);
            cornerBadge.setTextColor(ep.isPlayable() ? 0xFF1F1605 : TvUiHelper.COLOR_TEXT_SOFT);
            cornerBadge.setPadding(TvUiHelper.dp(this, 7), TvUiHelper.dp(this, 2),
                    TvUiHelper.dp(this, 7), TvUiHelper.dp(this, 2));
            cornerBadge.setBackground(TvUiHelper.roundRect(
                    ep.isPlayable() ? TvUiHelper.COLOR_GOLD : 0xAA141226, TvUiHelper.dp(this, 99), 0, 0));
            FrameLayout.LayoutParams cbLp = new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT,
                    Gravity.TOP | Gravity.END);
            cbLp.topMargin = TvUiHelper.dp(this, 5);
            cbLp.rightMargin = TvUiHelper.dp(this, 5);
            art.addView(cornerBadge, cbLp);

            card.addView(art, new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT, TvUiHelper.dp(this, 86)));

            TextView numLbl = new TextView(this);
            numLbl.setText("Tập " + ep.paddedNumber() + " · " + ep.habit);
            numLbl.setTextColor(ep.isPlayable() ? TvUiHelper.COLOR_GOLD_FOCUS : TvUiHelper.COLOR_TEXT_MUTED);
            numLbl.setTextSize(10);
            numLbl.setTypeface(Typeface.DEFAULT_BOLD);
            numLbl.setPadding(TvUiHelper.dp(this, 4), TvUiHelper.dp(this, 4), TvUiHelper.dp(this, 4), 0);
            card.addView(numLbl);

            TextView tLbl = new TextView(this);
            tLbl.setText(ep.title);
            tLbl.setTextColor(ep.isPlayable() ? TvUiHelper.COLOR_TEXT : 0xFFCBD5E1);
            tLbl.setTextSize(12);
            tLbl.setTypeface(Typeface.DEFAULT_BOLD);
            tLbl.setSingleLine(true);
            tLbl.setEllipsize(TextUtils.TruncateAt.END);
            tLbl.setPadding(TvUiHelper.dp(this, 4), 0, TvUiHelper.dp(this, 4), 0);
            card.addView(tLbl);

            card.setNextFocusUpId(heroCtaBtn.getId());
            card.setOnClickListener(v -> onEpisodeClicked(ep));
            final int cardIndex = i;
            TvUiHelper.attachFocusScale(card, 1.07f, sfx, () -> {
                updateHero(ep);
                if (cardIndex == 0 || firstCardView == null) {
                    heroCtaBtn.setNextFocusDownId(card.getId());
                }
                int targetX = Math.max(0, card.getLeft() - (carouselScroll.getWidth() - card.getWidth()) / 2);
                carouselScroll.smoothScrollTo(targetX, 0);
            });

            LinearLayout.LayoutParams cLp = new LinearLayout.LayoutParams(
                    TvUiHelper.dp(this, 186), TvUiHelper.dp(this, 132));
            cLp.rightMargin = TvUiHelper.dp(this, 12);
            carouselRow.addView(card, cLp);

            if (firstCardView == null) {
                firstCardView = card;
                heroCtaBtn.setNextFocusDownId(card.getId());
            }
        }
        if (firstCardView != null) {
            firstCardView.post(firstCardView::requestFocus);
        }
    }

    private void onEpisodeClicked(Episode ep) {
        sfx.playSelect();
        if (!ep.isPlayable()) {
            Toast.makeText(this,
                    "Tập " + ep.paddedNumber() + " sắp ra mắt! Bố mẹ có thể gắn link catalog.json trong mục Phụ huynh để tự động cập nhật.",
                    Toast.LENGTH_LONG).show();
            return;
        }
        String today = TvUiHelper.todayKey();
        if (profiles.isDailyLimitReached(today)) {
            showBedtimeLimitDialog(today);
            return;
        }
        Intent intent = new Intent(this, PlayerActivity.class);
        intent.putExtra(PlayerActivity.EXTRA_EPISODE_NUMBER, ep.episode);
        startActivity(intent);
    }

    private void showBedtimeLimitDialog(String today) {
        Dialog d = new Dialog(this);
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        if (d.getWindow() != null) {
            d.getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
        }
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        box.setPadding(TvUiHelper.dp(this, 30), TvUiHelper.dp(this, 24),
                TvUiHelper.dp(this, 30), TvUiHelper.dp(this, 24));
        box.setBackground(TvUiHelper.roundRect(0xFF1D1A3B, TvUiHelper.dp(this, 22),
                TvUiHelper.dp(this, 3), TvUiHelper.COLOR_GOLD));

        TextView msg = new TextView(this);
        msg.setText("🌙 Bé đã xem đủ " + profiles.getDailyLimitMinutes() + " phút hôm nay rồi!\nNghỉ mắt một chút nhé, hẹn bé ngày mai!");
        msg.setTextColor(TvUiHelper.COLOR_TEXT);
        msg.setTextSize(19);
        msg.setTypeface(Typeface.DEFAULT_BOLD);
        msg.setGravity(Gravity.CENTER);
        msg.setPadding(0, 0, 0, TvUiHelper.dp(this, 18));
        box.addView(msg);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        Button okBtn = new Button(this);
        okBtn.setText("✓  Dạ vâng!");
        okBtn.setAllCaps(false);
        okBtn.setTextColor(0xFF1F1605);
        okBtn.setTypeface(Typeface.DEFAULT_BOLD);
        okBtn.setBackground(TvUiHelper.focusableBackground(
                this, TvUiHelper.COLOR_GOLD, TvUiHelper.COLOR_ORANGE,
                0xFFFFE066, TvUiHelper.COLOR_GOLD, 14, 0xFFFFF3BF));
        LinearLayout.LayoutParams lp1 = new LinearLayout.LayoutParams(
                TvUiHelper.dp(this, 180), TvUiHelper.dp(this, 48));
        lp1.rightMargin = TvUiHelper.dp(this, 12);
        okBtn.setOnClickListener(v -> d.dismiss());
        TvUiHelper.attachFocusScale(okBtn, 1.05f, sfx, null);
        row.addView(okBtn, lp1);

        Button unlockBtn = new Button(this);
        unlockBtn.setText("🔒  Phụ huynh mở thêm");
        unlockBtn.setAllCaps(false);
        unlockBtn.setTextColor(TvUiHelper.COLOR_TEXT);
        unlockBtn.setBackground(TvUiHelper.focusableBackground(
                this, 0xFF393463, 0xFF28244A, 0xFF7048E8, 0xFF5F3DC4, 14, 0xFF5B53A1));
        unlockBtn.setOnClickListener(v -> {
            d.dismiss();
            ParentGateDialog.show(this, sfx, () -> {
                profiles.resetWatchedToday(today);
                Toast.makeText(this, "Đã đặt lại giới hạn xem hôm nay!", Toast.LENGTH_SHORT).show();
            });
        });
        TvUiHelper.attachFocusScale(unlockBtn, 1.05f, sfx, null);
        row.addView(unlockBtn, new LinearLayout.LayoutParams(
                TvUiHelper.dp(this, 220), TvUiHelper.dp(this, 48)));

        box.addView(row);
        d.setContentView(box);
        d.show();
        okBtn.post(okBtn::requestFocus);
    }

    private Episode findEpisode(int num) {
        for (Episode e : episodes) {
            if (e.episode == num) return e;
        }
        return episodes.isEmpty() ? null : episodes.get(0);
    }
}

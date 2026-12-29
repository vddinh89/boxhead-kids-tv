package com.chudauhop.tulap.tv.ui;

import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.SoundPool;

/**
 * Lightweight UI SFX player backed by SoundPool (bundled CC0 WAV files).
 * Fails silently if audio output is unavailable on a device.
 */
public final class SoundFx {
    private SoundPool pool;
    private int idFocus = 0;
    private int idSelect = 0;
    private int idStar = 0;

    public SoundFx(Context context) {
        try {
            AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
            pool = new SoundPool.Builder()
                    .setMaxStreams(4)
                    .setAudioAttributes(attrs)
                    .build();
            idFocus = loadAsset(context, "sfx/focus.wav");
            idSelect = loadAsset(context, "sfx/select.wav");
            idStar = loadAsset(context, "sfx/star.wav");
        } catch (RuntimeException ignored) {
            pool = null;
        }
    }

    private int loadAsset(Context context, String path) {
        try (AssetFileDescriptor afd = context.getAssets().openFd(path)) {
            return pool.load(afd, 1);
        } catch (Exception ignored) {
            return 0;
        }
    }

    public void playFocus() {
        play(idFocus, 0.50f);
    }

    public void playSelect() {
        play(idSelect, 0.72f);
    }

    public void playStar() {
        play(idStar, 0.90f);
    }

    private void play(int id, float volume) {
        if (pool != null && id != 0) {
            try {
                pool.play(id, volume, volume, 1, 0, 1.0f);
            } catch (RuntimeException ignored) {}
        }
    }

    public void release() {
        if (pool != null) {
            try {
                pool.release();
            } catch (RuntimeException ignored) {}
            pool = null;
        }
    }
}

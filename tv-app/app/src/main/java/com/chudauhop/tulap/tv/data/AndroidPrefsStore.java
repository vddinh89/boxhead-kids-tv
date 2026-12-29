package com.chudauhop.tulap.tv.data;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * SharedPreferences-backed implementation of KeyValueStore.
 */
public final class AndroidPrefsStore implements KeyValueStore {
    private static final String PREF_NAME = "chu_dau_hop_tv_prefs";
    private final SharedPreferences prefs;

    public AndroidPrefsStore(Context context) {
        this.prefs = context.getApplicationContext().getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
    }

    @Override
    public String getString(String key, String defaultValue) {
        return prefs.getString(key, defaultValue);
    }

    @Override
    public void putString(String key, String value) {
        prefs.edit().putString(key, value).apply();
    }

    @Override
    public int getInt(String key, int defaultValue) {
        return prefs.getInt(key, defaultValue);
    }

    @Override
    public void putInt(String key, int value) {
        prefs.edit().putInt(key, value).apply();
    }
}

package com.chudauhop.tulap.tv.data;

/**
 * Simple persistent key-value abstraction so data logic is unit-testable on JVM.
 */
public interface KeyValueStore {
    String getString(String key, String defaultValue);
    void putString(String key, String value);
    int getInt(String key, int defaultValue);
    void putInt(String key, int value);
}

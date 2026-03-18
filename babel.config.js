module.exports = function (api) {
    // Do NOT call api.cache() here — babel-preset-expo already configures it
    // internally. Calling it again causes the "Caching has already been
    // configured" conflict error.

    // Use api.caller() for per-bundle platform detection.
    // process.env.EXPO_PLATFORM is a process-level env var set once at server
    // startup (e.g. --web), so ALL bundles (including Android/iOS) would see
    // isWeb=true and skip the reanimated plugin → NullPointerException crash.
    // api.caller() is evaluated per-bundle, correctly identifying the target.
    return {
        presets: ['babel-preset-expo'],
        plugins: ['react-native-reanimated/plugin'],
    };
};


import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoadingScreen from '../screens/LoadingScreen';
import { useApp } from '../context/AppContext';

interface Props {
    children: React.ReactNode;
}

const SPLASH_PLAYED_KEY = 'bingo_splash_has_played';
// Reduced from 10000ms to 2500ms — the 10s splash was making Expo Go feel stuck/unresponsive.
// On web the app enters mock mode instantly so splash is skipped entirely there.
const SPLASH_DURATION = 7000;

export default function IntroController({ children }: Props) {
    const { justLoggedOut } = useApp();
    const [isRendered, setIsRendered] = useState(true);
    const [shouldShowSplash, setShouldShowSplash] = useState(true);
    const opacity = useSharedValue(1);

    // Check if splash has been shown before and skip it on return visits
    useEffect(() => {
        const checkSplashStatus = async () => {
            try {
                // If user just logged out, always show splash again
                if (justLoggedOut) {
                    setShouldShowSplash(true);
                    return;
                }

                // Check if splash was already played
                const hasPlayed = await AsyncStorage.getItem(SPLASH_PLAYED_KEY);
                if (hasPlayed === 'true') {
                    // Splash already shown on first app launch - skip it
                    setIsRendered(false);
                    setShouldShowSplash(false);
                } else {
                    // First app launch - show splash
                    setShouldShowSplash(true);
                }
            } catch (err) {
                console.error('Error checking splash status:', err);
                // On error, show splash anyway
                setShouldShowSplash(true);
            }
        };

        checkSplashStatus();
    }, [justLoggedOut]);

    const completeSplash = async () => {
        setIsRendered(false);
        try {
            await AsyncStorage.setItem(SPLASH_PLAYED_KEY, 'true');
        } catch (err) {
            console.error('Error saving splash status:', err);
        }
    };

    // Run the splash animation for exactly 10 seconds on cold start
    useEffect(() => {
        if (!shouldShowSplash || !isRendered) return;

        // After duration, fade out the splash
        const timer = setTimeout(() => {
            opacity.value = withTiming(0, { duration: 500 }, (finished) => {
                if (finished) {
                    runOnJS(completeSplash)();
                }
            });
        }, SPLASH_DURATION);

        return () => clearTimeout(timer);
    }, [shouldShowSplash, isRendered]);

    const animatedOverlayStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
    }));

    return (
        <View style={styles.container}>
            {/* 
            Render children immediately so AppContext hydration occurs in the background
            and navigation routing settles. This ensures a seamless transition with no
            white screen or delay.
            */}
            {children}

            {/* 
            Absolute overlay rendering the 5-second splash on first app launch.
            pointerEvents="auto" prevents touches from passing through while active.
            On return visits, this is skipped entirely.
            */}
            {isRendered && (
                <Animated.View
                    style={[StyleSheet.absoluteFill, styles.overlay, animatedOverlayStyle]}
                    pointerEvents="auto"
                >
                    <LoadingScreen />
                </Animated.View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#041321',
    },
    overlay: {
        zIndex: 99999,
        elevation: 99999,
    },
});

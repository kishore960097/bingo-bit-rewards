import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoadingScreen from '../screens/LoadingScreen';
import { useApp } from '../context/AppContext';

// Only import Reanimated on native — it causes web bundle failures.
let AnimatedRN: any = null;
let _useSharedValue: any = null;
let _useAnimatedStyle: any = null;
let _withTiming: any = null;
let _runOnJS: any = null;

if (Platform.OS !== 'web') {
    const Reanimated = require('react-native-reanimated');
    // v3: Animated is a named export; v4: it's the default
    AnimatedRN = Reanimated.Animated || Reanimated.default;
    _useSharedValue = Reanimated.useSharedValue;
    _useAnimatedStyle = Reanimated.useAnimatedStyle;
    _withTiming = Reanimated.withTiming;
    _runOnJS = Reanimated.runOnJS;
}

interface Props {
    children: React.ReactNode;
}

const SPLASH_PLAYED_KEY = 'bingo_splash_has_played';
const SPLASH_DURATION = 3000;

export default function IntroController({ children }: Props) {
    const { justLoggedOut } = useApp();

    // On web, skip the splash entirely — just render children immediately.
    if (Platform.OS === 'web') {
        return <View style={styles.container}>{children}</View>;
    }

    return (
        <NativeIntroController justLoggedOut={justLoggedOut}>
            {children}
        </NativeIntroController>
    );
}

interface NativeProps {
    children: React.ReactNode;
    justLoggedOut: boolean;
}

function NativeIntroController({ children, justLoggedOut }: NativeProps) {
    const [isRendered, setIsRendered] = useState(true);
    const [shouldShowSplash, setShouldShowSplash] = useState(true);
    const opacity = _useSharedValue(1);

    useEffect(() => {
        const checkSplashStatus = async () => {
            try {
                if (justLoggedOut) {
                    setShouldShowSplash(true);
                    return;
                }
                const hasPlayed = await AsyncStorage.getItem(SPLASH_PLAYED_KEY);
                if (hasPlayed === 'true') {
                    setIsRendered(false);
                    setShouldShowSplash(false);
                } else {
                    setShouldShowSplash(true);
                }
            } catch (err) {
                console.error('Error checking splash status:', err);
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

    useEffect(() => {
        if (!shouldShowSplash || !isRendered) return;
        const timer = setTimeout(() => {
            opacity.value = _withTiming(0, { duration: 500 }, (finished: boolean) => {
                if (finished) {
                    _runOnJS(completeSplash)();
                }
            });
        }, SPLASH_DURATION);
        return () => clearTimeout(timer);
    }, [shouldShowSplash, isRendered]);

    const animatedOverlayStyle = _useAnimatedStyle(() => ({
        opacity: opacity.value,
    }));

    return (
        <View style={styles.container}>
            {children}
            {isRendered && (
                <AnimatedRN.View
                    style={[StyleSheet.absoluteFill, styles.overlay, animatedOverlayStyle]}
                    pointerEvents="auto"
                >
                    <LoadingScreen />
                </AnimatedRN.View>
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

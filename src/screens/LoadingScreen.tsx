import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated, Easing, Dimensions, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const { width, height } = Dimensions.get("window");

export default function LoadingScreen() {
    const orbitAnim = useRef(new Animated.Value(0)).current;
    const progressAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Orbit animation for the orange dot
        Animated.loop(
            Animated.timing(orbitAnim, {
                toValue: 1,
                duration: 4000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        ).start();

        // Progress bar animation (10 seconds to full)
        Animated.timing(progressAnim, {
            toValue: 1,
            duration: 9000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false, // width property
        }).start();

        // Entrance fade
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
        }).start();
    }, []);

    const rotation = orbitAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "360deg"],
    });

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ["0%", "100%"],
    });

    return (
        <View style={s.container}>
            <LinearGradient
                colors={["#041321", "#081b2d", "#020617"]}
                style={StyleSheet.absoluteFill}
            />

            {/* Bubble Background Patterns */}
            <View style={[s.bubble, { width: 300, height: 300, top: 40, left: -50, opacity: 0.05 }]} />
            <View style={[s.bubble, { width: 200, height: 200, top: 150, right: -30, opacity: 0.04 }]} />
            <View style={[s.bubble, { width: 400, height: 400, bottom: -100, left: -80, opacity: 0.06 }]} />
            <View style={[s.bubble, { width: 250, height: 250, bottom: 200, right: 40, opacity: 0.03 }]} />

            <Animated.View style={[s.main, { opacity: fadeAnim }]}>
                {/* Logo Section */}
                <View style={s.logoContainer}>
                    {/* Ring and Orbit */}
                    <Animated.View style={[s.orbitPath, { transform: [{ rotate: rotation }] }]}>
                        <View style={s.orangeDot} />
                    </Animated.View>

                    <View style={s.innerRing} />

                    {/* The "B" Icon */}
                    <View style={s.iconBox}>
                        <LinearGradient
                            colors={["#22C55E", "#16A34A"]}
                            style={s.iconGradient}
                        >
                            <Text style={s.iconB}>B</Text>
                        </LinearGradient>
                    </View>
                </View>

                {/* Brand Text */}
                <View style={s.titleRow}>
                    <Text style={s.bingo}>BINGO </Text>
                    <Text style={s.pipe}>|</Text>
                    <Text style={s.bit}> BIT</Text>
                </View>
                <Text style={s.rewards}>REWARDS</Text>
                <Text style={s.tagline}>Campus Rewards & Impact Tracker</Text>
            </Animated.View>

            {/* Footer and Progress */}
            <View style={s.footerContainer}>
                <Text style={s.initializing}>Initializing...</Text>
                <View style={s.progressTrack}>
                    <Animated.View style={[s.progressFill, { width: progressWidth }]} />
                </View>
                <Text style={s.version}>v1.0.0 · BIT Campus ECO-NODE</Text>
                <Text style={s.copyright}>© 2026 BINGO / BIT Rewards. All rights reserved.</Text>
            </View>
        </View>
    );
}

const s = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#041321",
        alignItems: "center",
        justifyContent: "center",
    },
    bubble: {
        position: "absolute",
        borderRadius: 999,
        borderWidth: 1,
        borderColor: "#94A3B8",
    },
    main: {
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 100,
    },
    logoContainer: {
        width: 220,
        height: 220,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 20,
    },
    orbitPath: {
        position: "absolute",
        width: 180,
        height: 180,
        borderRadius: 90,
        borderWidth: 1,
        borderColor: "rgba(34, 197, 94, 0.4)",
        justifyContent: "center",
    },
    orangeDot: {
        width: 10,
        height: 10,
        backgroundColor: "#F97316",
        borderRadius: 5,
        position: "absolute",
        right: -5,
        shadowColor: "#F97316",
        shadowRadius: 5,
        shadowOpacity: 0.8,
        elevation: 5,
    },
    innerRing: {
        position: "absolute",
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 1,
        borderColor: "rgba(34, 197, 94, 0.1)",
    },
    iconBox: {
        width: 90,
        height: 90,
        borderRadius: 24,
        backgroundColor: "#041321",
        padding: 4,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        shadowColor: "#22C55E",
        shadowRadius: 20,
        shadowOpacity: 0.3,
        elevation: 10,
    },
    iconGradient: {
        flex: 1,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
    },
    iconB: {
        fontSize: 42,
        fontWeight: "bold",
        color: "#FFFFFF",
    },
    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 10,
    },
    bingo: {
        fontSize: 48,
        fontWeight: "900",
        color: "#FFFFFF",
        letterSpacing: 2,
    },
    pipe: {
        fontSize: 40,
        color: "#22C55E",
        fontWeight: "300",
        marginHorizontal: 5,
    },
    bit: {
        fontSize: 40,
        fontWeight: "300",
        color: "#22C55E",
        letterSpacing: 4,
    },
    rewards: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#94A3B8",
        letterSpacing: 12,
        marginTop: -5,
    },
    tagline: {
        fontSize: 14,
        color: "#64748B",
        marginTop: 20,
        letterSpacing: 1,
    },
    footerContainer: {
        position: "absolute",
        bottom: 40,
        width: "80%",
        alignItems: "center",
    },
    initializing: {
        color: "#334155",
        fontSize: 12,
        marginBottom: 8,
        letterSpacing: 1,
    },
    progressTrack: {
        width: "100%",
        height: 2,
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 1,
        marginBottom: 15,
        overflow: "hidden",
    },
    progressFill: {
        height: "100%",
        backgroundColor: "#22C55E",
    },
    version: {
        color: "#334155",
        fontSize: 10,
        letterSpacing: 1,
        marginBottom: 5,
    },
    copyright: {
        color: "#1E293B",
        fontSize: 9,
    },
});

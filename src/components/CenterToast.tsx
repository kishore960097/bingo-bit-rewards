// src/components/CenterToast.tsx
import React, { useEffect, useRef } from "react";
import { Animated, Text, StyleSheet } from "react-native";

type Props = {
    message: string;
    type: "success" | "error" | "info";
    visible: boolean;
    onHide?: () => void;
    duration?: number;
};

export default function CenterToast({ message, type, visible, onHide, duration = 1800 }: Props) {
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(18)).current;

    useEffect(() => {
        if (visible) {
            opacity.setValue(0);
            translateY.setValue(18);
            Animated.parallel([
                Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
                Animated.spring(translateY, { toValue: 0, friction: 10, tension: 80, useNativeDriver: true }),
            ]).start();

            const timer = setTimeout(() => {
                Animated.parallel([
                    Animated.timing(opacity, { toValue: 0, duration: 260, useNativeDriver: true }),
                    Animated.timing(translateY, { toValue: -12, duration: 260, useNativeDriver: true }),
                ]).start(() => onHide?.());
            }, duration);

            return () => clearTimeout(timer);
        }
    }, [visible, message]);

    if (!visible) return null;

    const bg =
        type === "success" ? "rgba(34,197,94,0.92)" :
            type === "info" ? "rgba(245,158,11,0.92)" :
                "rgba(239,68,68,0.92)";

    return (
        <Animated.View
            pointerEvents="none"
            style={[s.wrap, { opacity, transform: [{ translateY }] }]}
        >
            <Text style={[s.pill, { backgroundColor: bg }]}>{message}</Text>
        </Animated.View>
    );
}

const s = StyleSheet.create({
    wrap: {
        position: "absolute",
        left: 0, right: 0, top: 0, bottom: 0,
        alignItems: "center", justifyContent: "center",
        zIndex: 999, elevation: 999,
    },
    pill: {
        paddingHorizontal: 24, paddingVertical: 14,
        borderRadius: 22,
        color: "#fff", fontWeight: "900", fontSize: 15,
        letterSpacing: 0.5, textAlign: "center",
        overflow: "hidden",
        shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 }, elevation: 20,
    },
});

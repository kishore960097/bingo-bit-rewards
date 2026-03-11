// src/components/PrimaryButton.tsx
import React from "react";
import { Pressable, Text, StyleSheet, ActivityIndicator, ViewStyle } from "react-native";

type Props = {
    label: string;
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
    variant?: "green" | "dark" | "outline";
    style?: ViewStyle;
};

export default function PrimaryButton({ label, onPress, loading, disabled, variant = "green", style }: Props) {
    const bg = variant === "green" ? "#28C75A" : variant === "dark" ? "#0B1220" : "transparent";
    const fg = variant === "dark" ? "#fff" : "#0B1220";
    const border = variant === "outline" ? "#EEF2F6" : "transparent";

    return (
        <Pressable
            onPress={onPress}
            disabled={disabled || loading}
            style={({ pressed }) => [
                s.btn,
                { backgroundColor: bg, borderColor: border, borderWidth: variant === "outline" ? 1 : 0 },
                disabled && { opacity: 0.45 },
                pressed && !disabled && { opacity: 0.8 },
                style
            ]}
        >
            {loading ? (
                <ActivityIndicator color={fg} />
            ) : (
                <Text style={[s.txt, { color: fg }]}>{label}</Text>
            )}
        </Pressable>
    );
}

const s = StyleSheet.create({
    btn: { height: 56, borderRadius: 22, alignItems: "center", justifyContent: "center" },
    txt: { fontWeight: "900", letterSpacing: 1 },
});

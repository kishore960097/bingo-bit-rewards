// src/components/RoundedRow.tsx
import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

type Props = {
    icon: string;
    iconColor?: string;
    label: string;
    onPress?: () => void;
    rightIcon?: string;
};

export default function RoundedRow({ icon, iconColor = "#16A34A", label, onPress, rightIcon = "chevron-right" }: Props) {
    return (
        <Pressable onPress={onPress} style={s.row}>
            <View style={s.left}>
                <View style={[s.iconWrap, { backgroundColor: `${iconColor}18` }]}>
                    <Feather name={icon as any} size={18} color={iconColor} />
                </View>
                <Text style={s.txt}>{label}</Text>
            </View>
            <Feather name={rightIcon as any} size={18} color="#CBD5E1" />
        </Pressable>
    );
}

const s = StyleSheet.create({
    row: {
        borderRadius: 28, backgroundColor: "#fff", padding: 16,
        borderWidth: 1, borderColor: "#EEF2F6",
        flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    },
    left: { flexDirection: "row", alignItems: "center", gap: 12 },
    iconWrap: { width: 44, height: 44, borderRadius: 18, alignItems: "center", justifyContent: "center" },
    txt: { fontWeight: "900", color: "#0B1220", letterSpacing: 1 },
});

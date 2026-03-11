// src/components/SegmentedTabs.tsx
import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

type Tab = { key: string; label: string; icon: string };

type Props = {
    tabs: Tab[];
    active: string;
    onChange: (key: string) => void;
};

export default function SegmentedTabs({ tabs, active, onChange }: Props) {
    return (
        <View style={s.wrap}>
            {tabs.map((t) => {
                const on = t.key === active;
                return (
                    <Pressable key={t.key} onPress={() => onChange(t.key)} style={[s.tab, on && s.on]}>
                        <Feather name={t.icon as any} size={16} color={on ? "#0B1220" : "#94A3B8"} />
                        <Text style={[s.txt, on && s.txtOn]}>{t.label}</Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const s = StyleSheet.create({
    wrap: { flexDirection: "row", backgroundColor: "#EFF3F8", borderRadius: 18, padding: 6 },
    tab: { flex: 1, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
    on: { backgroundColor: "#fff" },
    txt: { fontWeight: "900", letterSpacing: 1, color: "#94A3B8" },
    txtOn: { color: "#0B1220" },
});

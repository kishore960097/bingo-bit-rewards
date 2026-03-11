// src/components/BackButton.tsx
import React from "react";
import { Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

export default function BackButton() {
    const nav = useNavigation();
    return (
        <Pressable onPress={() => nav.goBack()} style={s.btn}>
            <Feather name="arrow-left" size={20} color="#0B1220" />
        </Pressable>
    );
}

const s = StyleSheet.create({
    btn: {
        width: 44, height: 44, borderRadius: 16,
        backgroundColor: "#EFF3F8",
        alignItems: "center", justifyContent: "center",
    },
});

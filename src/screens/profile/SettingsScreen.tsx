// src/screens/profile/SettingsScreen.tsx
import React from "react";
import { View, Text, StyleSheet, Pressable, Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useApp } from "../../context/AppContext";

export default function SettingsScreen() {
    const nav = useNavigation<any>();
    const { terminateMyAccount, signOut } = useApp();

    async function onTerminate() {
        const res = await terminateMyAccount();
        Alert.alert("Info", res.message);
    }

    async function onSignOut() {
        await signOut();
    }

    return (
        <View style={s.wrap}>
            <Pressable onPress={() => nav.goBack()} style={s.back}>
                <Feather name="arrow-left" size={20} color="#0B1220" />
            </Pressable>

            <Text style={s.head}>SETTINGS</Text>

            <View style={s.card}>
                <Pressable style={s.row} onPress={() => Alert.alert("Info", "Identity is collected during account creation")}>
                    <Text style={s.rowTxt}>IDENTITY & CAMPUS INFO</Text>
                    <Text style={s.chev}>›</Text>
                </Pressable>

                <Pressable style={[s.row, s.danger]} onPress={onTerminate}>
                    <Text style={[s.rowTxt, { color: "#EF4444" }]}>TERMINATE ACCOUNT</Text>
                    <Text style={[s.chev, { color: "#EF4444" }]}>›</Text>
                </Pressable>



                <Text style={s.note}>Terminate permanently deletes your profile + logs.</Text>
            </View>
        </View>
    );
}

const s = StyleSheet.create({
    wrap: { flex: 1, backgroundColor: "#F6FAFF", padding: 18, paddingTop: 54 },
    back: { width: 44, height: 44, borderRadius: 16, backgroundColor: "#EFF3F8", alignItems: "center", justifyContent: "center" },
    head: { marginTop: 18, fontSize: 20, fontWeight: "900", color: "#0B1220" },

    card: { marginTop: 18, backgroundColor: "#fff", borderRadius: 28, padding: 14 },
    row: { height: 66, borderRadius: 22, backgroundColor: "#F8FAFC", marginBottom: 12, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    rowTxt: { fontWeight: "900", letterSpacing: 1, color: "#0B1220" },
    chev: { fontSize: 26, fontWeight: "900", color: "#94A3B8" },
    danger: { borderWidth: 1, borderColor: "rgba(239,68,68,0.35)", backgroundColor: "rgba(239,68,68,0.06)" },
    dark: { backgroundColor: "#0B1220" },
    note: { marginTop: 6, color: "#94A3B8", fontWeight: "800" },
});
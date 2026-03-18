// src/screens/profile/ProfileHomeScreen.tsx
import React from "react";
import { View, Text, StyleSheet, Pressable, Platform, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp } from "../../context/AppContext";

export default function ProfileHomeScreen() {
    const nav = useNavigation<any>();
    const { session, profile, walletRP, impactPoints, logs } = useApp();

    const name = profile?.full_name ?? "Student";
    const userId = session?.user?.id?.slice(-6)?.toUpperCase() ?? "000000";

    // Calculate days streak
    const streak = React.useMemo(() => {
        if (!logs.length) return 0;
        const daySet = new Set<string>();
        for (const l of logs) {
            const d = new Date(l.created_at || l.createdAt);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            daySet.add(key);
        }
        let count = 0;
        const today = new Date();
        for (let i = 0; i < 365; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            if (daySet.has(key)) count++;
            else break;
        }
        return count;
    }, [logs]);

    return (
        <ScrollView
            style={s.scrollWrap}
            contentContainerStyle={s.scrollContent}
            showsVerticalScrollIndicator={false}
        >
            {/* Green header */}
            <View style={s.headerGradient}>
                <View style={s.avatarCard}>
                    <View style={s.avatar}>
                        <Feather name="user" size={32} color="#22C55E" />
                    </View>
                </View>
                <Text style={s.name}>{name}</Text>
                <View style={s.idPill}>
                    <Feather name="hash" size={12} color="#16A34A" />
                    <Text style={s.idTxt}>{userId}</Text>
                </View>
            </View>

            {/* Wallet card */}
            <View style={s.walletCard}>
                <View>
                    <Text style={s.walletLabel}>WALLET BALANCE</Text>
                    <View style={s.walletRow}>
                        <Text style={s.walletVal}>{walletRP}</Text>
                        <Text style={s.walletRp}>RP</Text>
                    </View>
                </View>
                <View style={s.walletIcon}>
                    <Feather name="credit-card" size={22} color="#E2E8F0" />
                </View>
            </View>

            {/* Stats */}
            <View style={s.statsRow}>
                <View style={s.statCard}>
                    <View style={s.statIconWrap}>
                        <Feather name="award" size={18} color="#16A34A" />
                    </View>
                    <Text style={s.statVal}>{impactPoints}</Text>
                    <Text style={s.statLabel}>IMPACT PTS</Text>
                </View>
                <View style={s.statCard}>
                    <View style={s.statIconWrap}>
                        <Feather name="trending-up" size={18} color="#16A34A" />
                    </View>
                    <Text style={s.statVal}>{streak}</Text>
                    <Text style={s.statLabel}>DAYS STREAK</Text>
                </View>
            </View>

            {/* Audit Logs */}
            <Pressable onPress={() => nav.navigate("AuditLogs")} style={s.auditBtn}>
                <View style={s.auditIconWrap}>
                    <Feather name="clock" size={20} color="#fff" />
                </View>
                <Text style={s.auditTxt}>AUDIT LOGS</Text>
                <Feather name="chevron-right" size={20} color="rgba(255,255,255,0.5)" />
            </Pressable>

            {/* Scan History */}
            <Pressable onPress={() => nav.navigate("ScanHistory")} style={s.settRow}>
                <Feather name="list" size={18} color="#16A34A" />
                <Text style={s.settTxt}>SCAN HISTORY</Text>
                <View style={{ flex: 1 }} />
                <Feather name="chevron-right" size={18} color="#CBD5E1" />
            </Pressable>

            {/* Settings / Preferences */}
            <Pressable onPress={() => nav.navigate("Settings")} style={s.settRow}>
                <Feather name="settings" size={18} color="#64748B" />
                <Text style={s.settTxt}>PREFERENCES</Text>
                <View style={{ flex: 1 }} />
                <Feather name="chevron-right" size={18} color="#CBD5E1" />
            </Pressable>
        </ScrollView>
    );
}

const s = StyleSheet.create({
    scrollWrap: { flex: 1, backgroundColor: "#F7FAFF" },
    scrollContent: { flexGrow: 1, paddingBottom: 140 },
    headerGradient: {
        paddingTop: Platform.OS === "android" ? 44 : 56,
        paddingBottom: 22, alignItems: "center",
        backgroundColor: "#DCFCE7",
    },
    avatarCard: {
        width: 88, height: 88, borderRadius: 28,
        backgroundColor: "#fff", alignItems: "center", justifyContent: "center",
        shadowColor: "#0B1220", shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 4,
        borderWidth: 4, borderColor: "rgba(34,197,94,0.08)",
    },
    avatar: { width: 60, height: 60, borderRadius: 20, backgroundColor: "rgba(34,197,94,0.1)", alignItems: "center", justifyContent: "center" },
    name: { marginTop: 12, fontSize: 24, fontWeight: "900", color: "#0B1220" },
    idPill: { marginTop: 8, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(34,197,94,0.12)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
    idTxt: { color: "#16A34A", fontWeight: "900", letterSpacing: 2, fontSize: 12 },
    walletCard: { margin: 16, marginTop: 0, backgroundColor: "#fff", borderRadius: 28, padding: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: "#EEF2F6", shadowColor: "#0B1220", shadowOpacity: 0.04, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
    walletLabel: { color: "#94A3B8", fontWeight: "900", letterSpacing: 3, fontSize: 11 },
    walletRow: { marginTop: 6, flexDirection: "row", alignItems: "baseline", gap: 8 },
    walletVal: { fontSize: 42, fontWeight: "900", color: "#0B1220" },
    walletRp: { fontSize: 18, fontWeight: "900", color: "#F59E0B", letterSpacing: 2 },
    walletIcon: { width: 52, height: 52, borderRadius: 20, backgroundColor: "#F8FAFC", alignItems: "center", justifyContent: "center" },
    statsRow: { flexDirection: "row", gap: 12, marginHorizontal: 16 },
    statCard: { flex: 1, backgroundColor: "#fff", borderRadius: 24, padding: 16, alignItems: "center", borderWidth: 1, borderColor: "#EEF2F6", shadowColor: "#0B1220", shadowOpacity: 0.03, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
    statIconWrap: { width: 40, height: 40, borderRadius: 14, backgroundColor: "rgba(34,197,94,0.1)", alignItems: "center", justifyContent: "center", marginBottom: 8 },
    statVal: { fontSize: 26, fontWeight: "900", color: "#0B1220" },
    statLabel: { marginTop: 4, color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 10 },
    auditBtn: { margin: 16, height: 72, borderRadius: 28, backgroundColor: "#0B1220", flexDirection: "row", alignItems: "center", paddingHorizontal: 18, gap: 14 },
    auditIconWrap: { width: 44, height: 44, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
    auditTxt: { flex: 1, color: "#fff", fontWeight: "900", letterSpacing: 2 },
    settRow: { marginHorizontal: 16, marginTop: 10, height: 56, borderRadius: 22, backgroundColor: "#fff", borderWidth: 1, borderColor: "#EEF2F6", flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 10 },
    settTxt: { color: "#0B1220", fontWeight: "900", letterSpacing: 1 },
});
// src/admin/AdminTerminal.tsx
import React, { useCallback, useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet, Platform, StatusBar, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Feather } from "@expo/vector-icons";

import AdminDashboard from "./screens/AdminDashboard";
import GlobalSync from "./screens/GlobalSync";
import StudentRegistry from "./screens/StudentRegistry";
import SendNotification from "./screens/SendNotification";
import ScanHistoryScreen from "./screens/ScanHistoryScreen";
import LoginsTodayScreen from "./screens/LoginsTodayScreen";
import { useApp } from "../context/AppContext";

export type AdminTabKey = "dashboard" | "students" | "sync" | "notify" | "scans" | "logins";

export default function AdminTerminal() {
    const { signOut } = useApp();
    const [tab, setTab] = useState<AdminTabKey>("dashboard");

    const ObjectTabs: { key: AdminTabKey; label: string }[] = [
        { key: "dashboard", label: "Dashboard" },
        { key: "students", label: "Students" },
        { key: "sync", label: "System Sync" },
        { key: "notify", label: "Notifications" },
    ];

    const renderBody = useCallback(() => {
        if (tab === "dashboard") return <AdminDashboard onNavigateScans={() => setTab("scans")} onNavigateLogins={() => setTab("logins")} />;
        if (tab === "students") return <StudentRegistry />;
        if (tab === "sync") return <GlobalSync />;
        if (tab === "notify") return <SendNotification />;
        if (tab === "scans") return <ScanHistoryScreen onBack={() => setTab("dashboard")} />;
        if (tab === "logins") return <LoginsTodayScreen onBack={() => setTab("dashboard")} />;
        return <GlobalSync />;
    }, [tab]);

    return (
        <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
            {Platform.OS === "android" ? <StatusBar barStyle="dark-content" /> : null}
            <View style={styles.container}>
                {/* HEADER */}
                <View style={styles.headerRow}>
                    <Text style={styles.title}>Admin Terminal.</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        {/* REFRESH ICON */}
                        <Pressable
                            onPress={() => window.location?.reload()}
                            style={({ pressed, hovered }: any) => [
                                styles.logoutBox, 
                                { borderRadius: 22, backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 1 },
                                hovered && { transform: [{ scale: 1.05 }], shadowOpacity: 0.1 },
                                pressed && { transform: [{ scale: 0.95 }], opacity: 0.8 },
                                Platform.OS === 'web' && { transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' } as any
                            ]}
                            accessibilityRole="button"
                        >
                            <Feather name="refresh-cw" size={18} color="#1D1D1F" />
                        </Pressable>

                        <Pressable
                            onPress={signOut}
                            style={({ pressed, hovered }: any) => [
                                styles.logoutBox, 
                                hovered && { transform: [{ scale: 1.05 }] },
                                pressed && { transform: [{ scale: 0.95 }], opacity: 0.8 },
                                Platform.OS === 'web' && { transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' } as any
                            ]}
                            accessibilityRole="button"
                        >
                            <Ionicons name="log-out-outline" size={24} color="#1D1D1F" />
                        </Pressable>
                    </View>
                </View>

                {/* PILLS — Segmented control style */}
                <View style={styles.pillWrap}>
                    <View style={styles.pillTrack}>
                        {ObjectTabs.map((t) => {
                            const active = tab === t.key;
                            return (
                                <Pressable
                                    key={t.key}
                                    onPress={() => setTab(t.key)}
                                    accessibilityRole="button"
                                    style={({ pressed, hovered }: any) => [
                                        (pressed || hovered) && { opacity: 0.7 },
                                        Platform.OS === 'web' && { transition: 'opacity 0.2s ease' } as any
                                    ]}
                                >
                                    <View style={[
                                        styles.pill, 
                                        active ? styles.pillActive : styles.pillInactive,
                                        Platform.OS === 'web' && { transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' } as any
                                    ]}>
                                        <Text style={[
                                            styles.pillText, 
                                            active ? styles.pillTextActive : styles.pillTextInactive,
                                            Platform.OS === 'web' && { transition: 'color 0.3s ease' } as any
                                        ]}>
                                            {t.label}
                                        </Text>
                                    </View>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>

                {/* BODY */}
                <View style={styles.body}>{renderBody()}</View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: "#F5F5F7" },
    container: { flex: 1, paddingHorizontal: 40, paddingTop: 40, maxWidth: 1100, alignSelf: "center", width: "100%" },
    headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 32 },
    title: { fontSize: 44, fontWeight: "700", color: "#1D1D1F", letterSpacing: -1 },
    logoutBox: { width: 44, height: 44, alignItems: "center", justifyContent: "center", backgroundColor: "transparent" },
    pressed: { opacity: 0.6 },
    pillWrap: { marginBottom: 40, flexDirection: "row" },
    pillTrack: { flexDirection: "row", backgroundColor: "#E5E5EA", borderRadius: 999, padding: 4 },
    pill: { height: 36, borderRadius: 18, paddingHorizontal: 20, alignItems: "center", justifyContent: "center" },
    pillActive: { backgroundColor: "#1D1D1F" },
    pillInactive: { backgroundColor: "transparent" },
    pillText: { fontSize: 14, fontWeight: "500" },
    pillTextActive: { color: "#FFFFFF" },
    pillTextInactive: { color: "#1D1D1F" },
    body: { flex: 1 },
});

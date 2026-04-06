// src/screens/main/ScanHistoryScreen.tsx
import React, { useMemo } from "react";
import { View, Text, StyleSheet, Pressable, FlatList, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp, ScanLog } from "../../context/AppContext";
import { filterLogsByDay, getTodayImpactPoints, getTodayKey } from "../../services/activity";

export default function ScanHistoryScreen() {
    const nav = useNavigation<any>();
    const { logs } = useApp();
    const todayLogs = useMemo(() => filterLogsByDay(logs, getTodayKey()), [logs]);
    const todayImpact = useMemo(() => getTodayImpactPoints(logs), [logs]);

    const renderItem = ({ item }: { item: ScanLog }) => {
        const d = new Date(item.scannedAt || item.created_at || item.createdAt);
        const time = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
        const location = item.binName || item.binId || "Unknown bin";
        const earnedIp = Number(item.points ?? item.ipEarned ?? 0) || 0;
        const earnedRp = Number(item.rp_earned ?? 0) || 0;

        return (
            <Pressable onPress={() => nav.navigate('ScanDetails' as never, { logId: item.id } as never)} style={s.logCard}>
                <View style={s.logDot} />
                <View style={{ flex: 1 }}>
                    <Text style={s.logName}>{item.barcode || "Unknown barcode"}</Text>
                    <Text style={s.logDate}>{location} • {time}</Text>
                </View>
                <View style={s.logPts}>
                    <Text style={s.logPtsTxt}>+{earnedIp} IP / +{earnedRp} RP</Text>
                </View>
            </Pressable>
        );
    };

    return (
        <View style={s.wrap}>
            <View style={s.header}>
                <Pressable onPress={() => nav.goBack()} style={s.back}>
                    <Feather name="arrow-left" size={20} color="#0B1220" />
                </Pressable>
                <Text style={s.title}>Scan History</Text>
                <View style={{ width: 44 }} />
            </View>

            <View style={s.countRow}>
                <Text style={s.countLbl}>TODAY'S SCANS</Text>
                <Text style={s.countVal}>{todayLogs.length}</Text>
            </View>

            <View style={s.countRow}>
                <Text style={s.countLbl}>TODAY IMPACT</Text>
                <Text style={s.countVal}>{todayImpact}</Text>
            </View>

            {todayLogs.length === 0 ? (
                <View style={s.empty}>
                    <Feather name="inbox" size={40} color="#E2E8F0" />
                    <Text style={s.emptyTxt}>NO SCANS TODAY</Text>
                </View>
            ) : (
                <FlatList
                    data={todayLogs}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={{ paddingBottom: 120 }}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </View>
    );
}

const s = StyleSheet.create({
    wrap: { flex: 1, backgroundColor: "#F7FAFF", padding: 18, paddingTop: Platform.OS === "android" ? 54 : 18 },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    back: { width: 44, height: 44, borderRadius: 16, backgroundColor: "#EFF3F8", alignItems: "center", justifyContent: "center" },
    title: { fontSize: 18, fontWeight: "900", color: "#0B1220", userSelect: "none" } as any,
    countRow: { marginTop: 14, backgroundColor: "#fff", borderRadius: 22, padding: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1, borderColor: "#EEF2F6" },
    countLbl: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 11, userSelect: "none" } as any,
    countVal: { color: "#0B1220", fontWeight: "900", fontSize: 18, userSelect: "none" } as any,
    empty: { marginTop: 40, alignItems: "center" },
    emptyTxt: { marginTop: 10, color: "#CBD5E1", fontWeight: "900", letterSpacing: 2, userSelect: "none" } as any,
    logCard: { marginTop: 10, backgroundColor: "#fff", borderRadius: 22, padding: 14, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#EEF2F6" },
    logDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#22C55E", marginRight: 12 },
    logName: { fontWeight: "900", color: "#0B1220", userSelect: "none" } as any,
    logDate: { marginTop: 2, color: "#94A3B8", fontWeight: "700", fontSize: 12, userSelect: "none" } as any,
    logPts: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: "rgba(34,197,94,0.12)" },
    logPtsTxt: { color: "#16A34A", fontWeight: "900", fontSize: 13, userSelect: "none" } as any,
});

// src/components/LogDetailModal.tsx
import React from "react";
import { View, Text, StyleSheet, Pressable, Modal, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ScanLog } from "../context/AppContext";

type Props = {
    visible: boolean;
    log: ScanLog | null;
    onClose: () => void;
};

function Row({ label, value }: { label: string; value?: string }) {
    return (
        <View style={s.fieldRow}>
            <Text style={s.fieldLabel}>{label}</Text>
            <Text style={s.fieldValue}>{value || "-"}</Text>
        </View>
    );
}

export default function LogDetailModal({ visible, log, onClose }: Props) {
    if (!log) return null;

    const time = new Date(log.created_at || log.createdAt);
    const dateStr = time.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const timeStr = time.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <Pressable style={s.backdrop} onPress={onClose}>
                <Pressable style={s.card}>
                    <View style={s.handle} />

                    <View style={s.header}>
                        <View style={s.iconWrap}>
                            <Feather name="package" size={20} color="#22C55E" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.title}>{log.product_name || `Item ${log.barcode?.slice(-4)}`}</Text>
                            <Text style={s.sub}>{dateStr} • {timeStr}</Text>
                        </View>
                        <Pressable onPress={onClose} style={s.closeBtn}>
                            <Feather name="x" size={18} color="#64748B" />
                        </Pressable>
                    </View>

                    <View style={s.pointsBadge}>
                        <Feather name="zap" size={14} color="#16A34A" />
                        <Text style={s.pointsTxt}>+{log.rp_earned} Impact Points</Text>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <Row label="BARCODE" value={log.barcode} />
                        <Row label="PRODUCT NAME" value={log.product_name} />
                        <Row label="BRAND" value={log.brand} />
                        <Row label="EARNED ON" value={`${dateStr} ${timeStr}`} />
                    </ScrollView>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const s = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: "rgba(11,18,32,0.4)", justifyContent: "flex-end" },
    card: { backgroundColor: "#fff", borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 18, maxHeight: "80%" as any },
    handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "#E2E8F0", marginBottom: 16 },

    header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
    iconWrap: { width: 48, height: 48, borderRadius: 18, backgroundColor: "rgba(34,197,94,0.12)", alignItems: "center", justifyContent: "center" },
    title: { fontSize: 18, fontWeight: "900", color: "#0B1220" },
    sub: { marginTop: 2, color: "#94A3B8", fontWeight: "700", fontSize: 13 },
    closeBtn: { width: 36, height: 36, borderRadius: 14, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },

    pointsBadge: {
        flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start",
        backgroundColor: "rgba(34,197,94,0.1)", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16,
        marginBottom: 18,
    },
    pointsTxt: { color: "#16A34A", fontWeight: "900", fontSize: 13 },

    fieldRow: {
        paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#F1F5F9",
    },
    fieldLabel: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 11, marginBottom: 4 },
    fieldValue: { color: "#0B1220", fontWeight: "800", fontSize: 15 },
});

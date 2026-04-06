// src/screens/main/ManualBarcodeEntry.tsx
import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, TextInput, Platform, KeyboardAvoidingView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp, POINTS_PER_SCAN } from "../../context/AppContext";

export default function ManualBarcodeEntry() {
    const nav = useNavigation<any>();
    const { addScan, session } = useApp();
    const [barcode, setBarcode] = useState("");
    const [msg, setMsg] = useState("");
    const [msgType, setMsgType] = useState<"success" | "error" | "info" | "">("");

    const onSubmit = async () => {
        const code = barcode.trim();
        if (!code) { setMsg("Enter a barcode"); setMsgType("error"); return; }

        const res = await (addScan(code, { name: "Manual", brand: "Self" }));
        if (res.ok) {
            setMsg(`Saved! +${POINTS_PER_SCAN} IP ✅`);
            setMsgType("success");
            setBarcode("");
        } else {
            const reason = res.reason || "Error";
            setMsg(reason === "ALREADY_SCANNED" ? "Already scanned! 🔄" : reason);
            setMsgType(reason === "ALREADY_SCANNED" ? "info" : "error");
        }
    };

    return (
        <KeyboardAvoidingView style={s.wrap} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={s.header}>
                <Pressable onPress={() => nav.goBack()} style={s.back}>
                    <Feather name="arrow-left" size={20} color="#0B1220" />
                </Pressable>
                <Text style={s.title}>Manual Entry</Text>
                <View style={{ width: 44 }} />
            </View>

            <View style={s.card}>
                <View style={s.iconRow}>
                    <View style={s.iconWrap}>
                        <Feather name="edit-3" size={24} color="#22C55E" />
                    </View>
                </View>
                <Text style={s.label}>ENTER BARCODE NUMBER</Text>
                <View style={s.inputWrap}>
                    <TextInput
                        value={barcode}
                        onChangeText={setBarcode}
                        placeholder="e.g. 8901234567890"
                        placeholderTextColor="#CBD5E1"
                        keyboardType="number-pad"
                        style={s.input}
                        autoFocus
                    />
                </View>

                {!!msg && (
                    <View style={[
                        s.msgBox,
                        msgType === "success" && { borderColor: "#22C55E", backgroundColor: "rgba(34,197,94,0.08)" },
                        msgType === "info" && { borderColor: "#F59E0B", backgroundColor: "rgba(245,158,11,0.08)" },
                        msgType === "error" && { borderColor: "#EF4444", backgroundColor: "rgba(239,68,68,0.08)" },
                    ]}>
                        <Text style={[
                            s.msgTxt,
                            msgType === "success" && { color: "#16A34A" },
                            msgType === "info" && { color: "#D97706" },
                            msgType === "error" && { color: "#EF4444" },
                        ]}>{msg}</Text>
                    </View>
                )}

                <Pressable onPress={onSubmit} style={s.btn}>
                    <Feather name="check" size={18} color="#0B1220" />
                    <Text style={s.btnTxt}>SUBMIT BARCODE</Text>
                </Pressable>
            </View>
        </KeyboardAvoidingView>
    );
}

const s = StyleSheet.create({
    wrap: { flex: 1, backgroundColor: "#F7FAFF", padding: 18, paddingTop: Platform.OS === "android" ? 54 : 18 },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    back: { width: 44, height: 44, borderRadius: 16, backgroundColor: "#EFF3F8", alignItems: "center", justifyContent: "center" },
    title: { fontSize: 18, fontWeight: "900", color: "#0B1220", userSelect: "none" } as any,
    card: { marginTop: 24, backgroundColor: "#fff", borderRadius: 34, padding: 18, borderWidth: 1, borderColor: "#EEF2F6" },
    iconRow: { alignItems: "center", marginBottom: 18 },
    iconWrap: { width: 64, height: 64, borderRadius: 24, backgroundColor: "rgba(34,197,94,0.12)", alignItems: "center", justifyContent: "center" },
    label: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, marginBottom: 12, textAlign: "center", userSelect: "none" } as any,
    inputWrap: { borderRadius: 24, backgroundColor: "#F3F6FB", borderWidth: 1, borderColor: "#EEF2F6", paddingHorizontal: 16, height: 64, justifyContent: "center" },
    input: { fontSize: 20, fontWeight: "900", color: "#0B1220", textAlign: "center" },
    msgBox: { marginTop: 14, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: "#EEF2F6", alignItems: "center" },
    msgTxt: { fontWeight: "900", fontSize: 13, userSelect: "none" } as any,
    btn: { marginTop: 18, height: 56, borderRadius: 22, backgroundColor: "#22C55E", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
    btnTxt: { color: "#0B1220", fontWeight: "900", letterSpacing: 2, userSelect: "none" } as any,
});

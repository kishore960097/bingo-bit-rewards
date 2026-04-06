// src/screens/main/ConfirmDetailsScreen.tsx
import React, { useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    TextInput,
    ScrollView,
    Platform,
    ActivityIndicator,
    Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useApp, POINTS_PER_SCAN } from "../../context/AppContext";
import { showToast } from "../../utils";
export type CameraStackParamList = {
    ConfirmDetails: {
        barcode: string;
        source: "camera" | "manual";
    };
};

// ── Typed screen props from the CameraStack param list ────────────────────────
type Props = NativeStackScreenProps<CameraStackParamList, "ConfirmDetails">;

// ── Inline field component ────────────────────────────────────────────────────
interface FieldProps {
    label: string;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    keyboardType?: "default" | "email-address" | "numeric" | "decimal-pad";
    autoCapitalize?: "none" | "sentences" | "words" | "characters";
}

function Field({ label, value, onChange, placeholder, keyboardType = "default", autoCapitalize = "sentences" }: FieldProps) {
    return (
        <View style={s.field}>
            <Text style={s.fieldLbl}>{label}</Text>
            <TextInput
                value={value}
                onChangeText={onChange}
                placeholder={placeholder ?? "-"}
                placeholderTextColor="#CBD5E1"
                style={s.fieldInput}
                keyboardType={keyboardType}
                autoCapitalize={autoCapitalize}
            />
        </View>
    );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function ConfirmDetailsScreen({ navigation, route }: Props) {
    const { session, profile, addScan } = useApp();

    const { barcode, source } = route.params;

    if (!barcode) {
        return (
            <View style={s.errorWrap}>
                <Feather name="alert-circle" size={48} color="#EF4444" />
                <Text style={s.errorTitle}>Invalid Barcode</Text>
                <Text style={s.errorSub}>No barcode data was received. Please scan again.</Text>
                <Pressable onPress={() => navigation.goBack()} style={s.errorBtn}>
                    <Text style={s.errorBtnTxt}>GO BACK</Text>
                </Pressable>
            </View>
        );
    }

    const [itemName, setItemName] = useState("");
    const [brand, setBrand] = useState("");
    const [category, setCategory] = useState("Food & Snacks");
    const [packSize, setPackSize] = useState("");
    const [mrp, setMrp] = useState("");
    const [mfgDate, setMfgDate] = useState("");
    const [expDate, setExpDate] = useState("");
    const [recycleTip, setRecycleTip] = useState("Rinse and recycle the packaging");
    const [notes, setNotes] = useState("");
    const [saving, setSaving] = useState(false);

    const onSave = async () => {
        setSaving(true);
        try {
            const out = await addScan(barcode, {
                name: itemName.trim() || `Item ${barcode.slice(-4)}`,
                brand: brand.trim() || "Unknown",
            });

            if (out.ok) {
                showToast(`Saved! +${POINTS_PER_SCAN} IP ✓`, "success");
                navigation.popToTop();
            } else {
                let msg = out.reason || "Failed to save.";
                if (out.reason === 'ALREADY_SCANNED') msg = "Item already scanned! 🔄";
                else if (out.reason === 'DAILY_LIMIT_REACHED') msg = "Daily limit of 10 reached! 🎯";
                showToast(msg, "error");
            }
        } catch (err) {
            console.error("Failed to save log entry:", err);
            showToast("Connection error", "error");
        } finally {
            setSaving(false);
        }
    };

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <ScrollView
            style={{ flex: 1, backgroundColor: "#F7FAFF" }}
            contentContainerStyle={s.wrap}
            keyboardShouldPersistTaps="handled"
        >
            {/* Header */}
            <View style={s.header}>
                <Pressable onPress={() => navigation.goBack()} style={s.back}>
                    <Feather name="arrow-left" size={20} color="#0B1220" />
                </Pressable>
                <Text style={s.title}>Confirm Details</Text>
                <View style={{ width: 44 }} />
            </View>

            {/* Barcode badge */}
            <View style={s.barcodeCard}>
                <Feather name="maximize" size={18} color="#22C55E" />
                <Text style={s.barcodeVal}>{barcode}</Text>
                <View style={s.srcPill}>
                    <Text style={s.srcTxt}>{source.toUpperCase()}</Text>
                </View>
            </View>

            {/* Form */}
            <View style={s.formCard}>
                <Field label="ITEM NAME" value={itemName} onChange={setItemName} placeholder="e.g. Lay's Classic Chips" />
                <Field label="BRAND" value={brand} onChange={setBrand} placeholder="e.g. Lay's" />
                <Field label="CATEGORY" value={category} onChange={setCategory} placeholder="Food & Snacks" />
                <Field label="PACK SIZE" value={packSize} onChange={setPackSize} placeholder="e.g. 52g" />
                <Field label="MRP (₹)" value={mrp} onChange={setMrp} placeholder="e.g. 20" keyboardType="decimal-pad" />
                <Field label="MANUFACTURE DATE" value={mfgDate} onChange={setMfgDate} placeholder="e.g. 01/2026" />
                <Field label="EXPIRY DATE" value={expDate} onChange={setExpDate} placeholder="e.g. 06/2026" />
                <Field label="RECYCLE TIP" value={recycleTip} onChange={setRecycleTip} />
                <Field label="NOTES (optional)" value={notes} onChange={setNotes} placeholder="Any extra info" />
            </View>

            {/* Save button */}
            <Pressable
                onPress={onSave}
                disabled={saving}
                style={[s.saveBtn, saving && { opacity: 0.6 }]}
            >
                {saving ? (
                    <ActivityIndicator color="#0B1220" />
                ) : (
                    <>
                        <Feather name="check-circle" size={18} color="#0B1220" />
                        <Text style={s.saveTxt}>SAVE LOG ENTRY</Text>
                    </>
                )}
            </Pressable>

            {/* Skip button */}
            <Pressable onPress={() => navigation.popToTop()} style={s.skipBtn}>
                <Text style={s.skipTxt}>SKIP &amp; GO HOME</Text>
            </Pressable>
        </ScrollView>
    );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
    wrap: { padding: 18, paddingTop: Platform.OS === "android" ? 54 : 18, paddingBottom: 60 },

    // Error state
    errorWrap: { flex: 1, backgroundColor: "#F7FAFF", alignItems: "center", justifyContent: "center", padding: 32 },
    errorTitle: { marginTop: 16, fontSize: 20, fontWeight: "900", color: "#0B1220", userSelect: "none" } as any,
    errorSub: { marginTop: 8, color: "#64748B", fontWeight: "700", textAlign: "center", userSelect: "none" } as any,
    errorBtn: { marginTop: 24, height: 52, paddingHorizontal: 32, borderRadius: 18, backgroundColor: "#0B1220", alignItems: "center", justifyContent: "center" },
    errorBtnTxt: { color: "#fff", fontWeight: "900", letterSpacing: 2, userSelect: "none" } as any,

    // Header
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    back: { width: 44, height: 44, borderRadius: 16, backgroundColor: "#EFF3F8", alignItems: "center", justifyContent: "center" },
    title: { fontSize: 18, fontWeight: "900", color: "#0B1220", userSelect: "none" } as any,

    // Barcode badge
    barcodeCard: {
        marginTop: 18, borderRadius: 24, backgroundColor: "#fff", padding: 16,
        borderWidth: 1, borderColor: "#EEF2F6",
        flexDirection: "row", alignItems: "center", gap: 12,
    },
    barcodeVal: { flex: 1, fontWeight: "900", fontSize: 16, color: "#0B1220", letterSpacing: 1, userSelect: "none" } as any,
    srcPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: "rgba(34,197,94,0.12)" },
    srcTxt: { fontWeight: "900", color: "#16A34A", fontSize: 11, letterSpacing: 1, userSelect: "none" } as any,

    // Form
    formCard: {
        marginTop: 14, borderRadius: 28, backgroundColor: "#fff", padding: 16,
        borderWidth: 1, borderColor: "#EEF2F6",
    },
    field: { marginBottom: 14 },
    fieldLbl: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 10, marginBottom: 6, userSelect: "none" } as any,
    fieldInput: {
        borderRadius: 16, backgroundColor: "#F3F6FB", borderWidth: 1, borderColor: "#EEF2F6",
        paddingHorizontal: 14, height: 48, fontWeight: "800", color: "#0B1220",
    },

    // Buttons
    saveBtn: {
        marginTop: 18, height: 56, borderRadius: 22, backgroundColor: "#22C55E",
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    },
    saveTxt: { color: "#0B1220", fontWeight: "900", letterSpacing: 2, userSelect: "none" } as any,
    skipBtn: { marginTop: 10, height: 48, borderRadius: 18, backgroundColor: "#F3F6FB", alignItems: "center", justifyContent: "center" },
    skipTxt: { color: "#94A3B8", fontWeight: "900", letterSpacing: 1, userSelect: "none" } as any,
});

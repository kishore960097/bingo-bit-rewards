// src/config/styles.ts
import { Platform, StyleSheet } from "react-native";
import { C } from "./colors";
import { shadow } from "../utils/shadow";

export const G = StyleSheet.create({
    page: { flex: 1, backgroundColor: C.bg },
    pagePad: { flex: 1, backgroundColor: C.bg, padding: 18, paddingTop: Platform.OS === "android" ? 54 : 18 },
    row: { flexDirection: "row", alignItems: "center" },
    center: { alignItems: "center", justifyContent: "center" },
    card: {
        backgroundColor: C.card, borderRadius: 28, padding: 18,
        borderWidth: 1, borderColor: C.border,
        ...shadow({ color: C.dark, opacity: 0.04, radius: 12, offsetY: 6, elevation: 2 }),
    },
    backBtn: {
        width: 44, height: 44, borderRadius: 16,
        backgroundColor: C.headerBg,
        alignItems: "center", justifyContent: "center",
    },
    headerRow: {
        flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    },
    headerTitle: { fontSize: 18, fontWeight: "900", color: C.dark },
    label: { color: C.muted, fontWeight: "900", letterSpacing: 2, fontSize: 11 },
    value: { color: C.dark, fontWeight: "900", fontSize: 26 },
});

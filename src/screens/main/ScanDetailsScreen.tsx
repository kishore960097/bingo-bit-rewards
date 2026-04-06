// src/screens/main/ScanDetailsScreen.tsx
import React, { useMemo } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useApp } from "../../context/AppContext";

export default function ScanDetailsScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { logs } = useApp();

  const logId = String(route.params?.logId ?? "");

  const log = useMemo(() => {
    const arr = Array.isArray(logs) ? logs : [];
    return arr.find((l: any) => String(l.id) === logId) ?? null;
  }, [logs, logId]);

  if (!log) {
    return (
      <View style={[s.wrap, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ fontWeight: "900", color: "#0B1220" }}>Scan not found</Text>
        <Pressable onPress={() => nav.goBack()} style={[s.btn, { marginTop: 12 }]}>
          <Text style={s.btnTxt}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const earnedImpact = Number((log as any).points ?? (log as any).awardedImpact ?? 0) || 0;
  const earnedRp = Number((log as any).rp_earned ?? 0) || 0;
  const isValid = earnedImpact > 0 || earnedRp >= 0;
  const displayDate = String((log as any).createdAt || (log as any).created_at || "-");

  return (
    <View style={s.wrap}>
      <View style={s.top}>
        <Pressable onPress={() => nav.goBack()} style={s.back}>
          <Feather name="arrow-left" size={20} color="#0B1220" />
        </Pressable>
        <Text style={s.head}>SCAN DETAILS</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={[s.status, isValid ? s.ok : s.bad]}>
          <Text style={s.statusTxt}>{isValid ? "VALID SCAN" : "INVALID SCAN"}</Text>
        </View>

        <View style={s.card}>
          <Text style={s.label}>BARCODE</Text>
          <Text style={s.value}>{String((log as any).barcode || "-")}</Text>

          <View style={s.hr} />

          <Text style={s.label}>DATE</Text>
          <Text style={s.value}>{displayDate}</Text>

          <View style={s.hr} />

          <Text style={s.label}>IMPACT AWARDED</Text>
          <Text style={s.value}>{earnedImpact}</Text>

          <View style={s.hr} />

          <Text style={s.label}>RP AWARDED</Text>
          <Text style={s.value}>{earnedRp}</Text>

          {!isValid ? (
            <>
              <View style={s.hr} />
              <Text style={s.label}>REASON</Text>
              <Text style={s.value}>{String((log as any).reason || "Not eligible")}</Text>
            </>
          ) : null}
        </View>

        <Pressable onPress={() => nav.goBack()} style={s.btn}>
          <Text style={s.btnTxt}>BACK</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#F6FAFF", paddingTop: 54, paddingHorizontal: 18 },
  top: { flexDirection: "row", alignItems: "center" },
  back: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "#EFF3F8",
    alignItems: "center",
    justifyContent: "center",
  },
  head: { flex: 1, textAlign: "center", fontWeight: "900", color: "#0B1220", fontSize: 18 },
  content: { paddingVertical: 18 },
  status: {
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  ok: { backgroundColor: "rgba(34,197,94,0.18)" },
  bad: { backgroundColor: "rgba(239,68,68,0.18)" },
  statusTxt: { fontWeight: "900", color: "#0B1220", letterSpacing: 1 },
  card: { marginTop: 14, backgroundColor: "#fff", borderRadius: 26, padding: 16 },
  label: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 12 },
  value: { marginTop: 6, fontWeight: "900", color: "#0B1220", fontSize: 16 },
  hr: { height: 1, backgroundColor: "#EEF2F7", marginVertical: 14 },
  btn: {
    marginTop: 18,
    height: 54,
    borderRadius: 22,
    backgroundColor: "#0B1220",
    alignItems: "center",
    justifyContent: "center",
  },
  btnTxt: { color: "#E5E7EB", fontWeight: "900", letterSpacing: 2 },
});

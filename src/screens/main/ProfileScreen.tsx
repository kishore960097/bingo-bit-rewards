// src/screens/main/ProfileScreen.tsx
import React, { useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp } from "../../context/AppContext";

function isoDay(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function ProfileScreen() {
  const nav = useNavigation<any>();
  const { profile, logs, scansToday, signOut } = useApp();

  const name = useMemo(() => {
    const full = String(profile?.full_name || "Student").trim();
    const first = full.split(/\s+/)[0] || "Student";
    return first;
  }, [profile?.full_name]);

  return (
    <View style={s.wrap}>
      <Text style={s.title}>Profile</Text>
      <Text style={s.sub}>Hello, {name}</Text>

      <View style={s.card}>
        <Text style={s.k}>Today scans</Text>
        <Text style={s.v}>{scansToday}</Text>
      </View>

      <Pressable
        style={s.row}
        onPress={() => nav.navigate("IdentityDetails" as never)}
      >
        <View style={s.rowLeft}>
          <Feather name="user" size={18} color="#16A34A" />
          <Text style={s.rowTxt}>Identity & Campus Info</Text>
        </View>
        <Feather name="chevron-right" size={18} color="#94A3B8" />
      </Pressable>

      <Pressable
        style={s.row}
        onPress={() => nav.navigate("AuditLogs" as never)}
      >
        <View style={s.rowLeft}>
          <Feather name="list" size={18} color="#16A34A" />
          <Text style={s.rowTxt}>Audit Logs</Text>
        </View>
        <Feather name="chevron-right" size={18} color="#94A3B8" />
      </Pressable>

      <Pressable style={[s.row, { borderColor: "rgba(239,68,68,0.25)" }]} onPress={signOut}>
        <View style={s.rowLeft}>
          <Feather name="log-out" size={18} color="#EF4444" />
          <Text style={[s.rowTxt, { color: "#EF4444" }]}>Sign Out</Text>
        </View>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#F7FAFF", padding: 18, paddingTop: 54 },
  title: { fontSize: 22, fontWeight: "900", color: "#0B1220", userSelect: "none" } as any,
  sub: { marginTop: 6, color: "#64748B", fontWeight: "800", userSelect: "none" } as any,

  card: {
    marginTop: 18,
    borderRadius: 22,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#EEF2F6",
    padding: 16,
  },
  k: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 12, userSelect: "none" } as any,
  v: { marginTop: 8, fontSize: 34, fontWeight: "900", color: "#0B1220", userSelect: "none" } as any,

  row: {
    marginTop: 14,
    borderRadius: 18,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#EEF2F6",
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  rowTxt: { fontWeight: "900", color: "#0B1220", userSelect: "none" } as any,
});
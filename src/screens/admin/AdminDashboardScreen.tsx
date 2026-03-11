import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { useApp } from "../../context/AppContext";
import { useNavigation } from "@react-navigation/native";
import { BigButton } from "../../components/Ui";
import { supabase } from "../../lib/supabase";

export default function AdminDashboardScreen() {
  const { session, profile, signOut } = useApp();
  const nav = useNavigation<any>();

  const [stats, setStats] = useState({ totalStudents: 0, systemRP: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { count: totalStudents } = await supabase
          .from("profiles")
          .select("*", { count: "exact", head: true });

        const { data: rpData } = await supabase
          .from("profiles")
          .select("rp");

        const systemRP = (rpData || []).reduce((acc: number, row: any) => acc + (row.rp || 0), 0);

        setStats({ totalStudents: totalStudents || 0, systemRP });
      } catch (e) {
        console.log("Stats error", e);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <View style={s.wrap}>
      <View style={s.top}>
        <Text style={s.title}>BINGO TERMINAL</Text>
        <Text style={s.sub}>AUTHORITY MASTER</Text>
        <Pressable onPress={signOut} style={s.out}>
          <Text style={{ fontWeight: "900" }}>↗</Text>
        </Pressable>
      </View>

      <View style={s.tabs}>
        <Pressable style={[s.tab, s.tabOn]} onPress={() => nav.navigate("AdminDashboard")}>
          <Text style={[s.tabText, s.tabTextOn]}>DASHBOARD</Text>
        </Pressable>
        <Pressable style={s.tab} onPress={() => nav.navigate("StudentList")}>
          <Text style={s.tabText}>STUDENTS</Text>
        </Pressable>
        <Pressable style={s.tab} onPress={() => nav.navigate("GlobalSync")}>
          <Text style={s.tabText}>GLOBAL SYNC</Text>
        </Pressable>
      </View>

      <View style={s.row}>
        <View style={s.stat}>
          <Text style={s.statLbl}>TOTAL STUDENTS</Text>
          {loading ? <ActivityIndicator /> : <Text style={s.statVal}>{stats.totalStudents}</Text>}
        </View>
        <View style={s.stat}>
          <Text style={s.statLbl}>SYSTEM RP</Text>
          {loading ? <ActivityIndicator /> : <Text style={s.statVal}>{stats.systemRP}</Text>}
        </View>
      </View>

      <View style={s.audit}>
        <Text style={s.auditTitle}>ADMINISTRATIVE AUDIT</Text>
        <Text style={s.auditLine}>Registry Heartbeat: ACTIVE</Text>
        <Text style={s.auditLine}>Wallet Authority: {profile?.role || "ADMIN"}</Text>
        <Text style={s.auditLine}>Logged as: {session?.user.email}</Text>
      </View>

      <View style={{ height: 14 }} />
      <BigButton title="MANAGE STUDENTS" onPress={() => nav.navigate("StudentList")} variant="dark" />
      <View style={{ height: 14 }} />
      <BigButton title="AUTHORITY LIST" onPress={() => nav.navigate("AuthorityList")} variant="primary" />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#F7FAFF", padding: 18, paddingTop: 50 },
  top: { position: "relative" },
  title: { fontSize: 22, fontWeight: "900" },
  sub: { marginTop: 6, color: "#FF8A00", fontWeight: "900", letterSpacing: 3 },
  out: { position: "absolute", right: 0, top: 0, width: 44, height: 44, borderRadius: 14, backgroundColor: "#EFF3F8", alignItems: "center", justifyContent: "center" },

  tabs: { flexDirection: "row", backgroundColor: "#EFF3F8", borderRadius: 18, padding: 6, marginTop: 18 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 14, alignItems: "center" },
  tabOn: { backgroundColor: "#0B1220" },
  tabText: { fontWeight: "900", color: "#9AA6B2", fontSize: 12 },
  tabTextOn: { color: "#fff" },

  row: { flexDirection: "row", gap: 12, marginTop: 18 },
  stat: { flex: 1, borderRadius: 24, backgroundColor: "#FFFFFF", padding: 18, borderWidth: 1, borderColor: "#EEF2F6" },
  statLbl: { color: "#98A3AE", fontWeight: "900", letterSpacing: 2, fontSize: 12 },
  statVal: { fontSize: 32, fontWeight: "900", marginTop: 10 },

  audit: { marginTop: 18, borderRadius: 30, backgroundColor: "#0B1220", padding: 20 },
  auditTitle: { color: "#fff", fontWeight: "900", letterSpacing: 2 },
  auditLine: { marginTop: 10, color: "rgba(255,255,255,0.7)", fontWeight: "800" },
});
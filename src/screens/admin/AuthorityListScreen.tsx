import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, FlatList, ActivityIndicator } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { supabase } from "../../lib/supabase";

export default function AuthorityListScreen() {
  const nav = useNavigation<any>();
  const [q, setQ] = useState("");
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAdmins = async () => {
    setLoading(true);
    try {
      let query = supabase.from("profiles").select("*").eq("role", "admin");
      if (q.trim()) {
        query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%`);
      }
      const { data, error } = await query;
      if (!error) setAdmins(data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, [q]);

  return (
    <View style={s.wrap}>
      <View style={s.tabs}>
        <Pressable style={s.tab} onPress={() => nav.navigate("AdminDashboard")}>
          <Text style={s.tabText}>DASHBOARD</Text>
        </Pressable>
        <Pressable style={[s.tab, s.tabOn]} onPress={() => nav.navigate("AuthorityList")}>
          <Text style={[s.tabText, s.tabTextOn]}>AUTHORITY LIST</Text>
        </Pressable>
        <Pressable style={s.tab} onPress={() => nav.navigate("GlobalSync")}>
          <Text style={s.tabText}>GLOBAL SYNC</Text>
        </Pressable>
      </View>

      <TextInput
        placeholder="ID, Name, or Email..."
        value={q}
        onChangeText={setQ}
        style={s.search}
      />

      <View style={s.headRow}>
        <Text style={s.headText}>ADMIN / AUTHORITY</Text>
        <Text style={s.headText}>EMAIL</Text>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={admins}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={s.item}>
              <View>
                <Text style={s.itemName}>{item.full_name}</Text>
                <Text style={s.itemId}>ID: {item.id.slice(0, 8).toUpperCase()}</Text>
              </View>
              <Text style={s.itemEmail}>{item.email}</Text>
            </View>
          )}
          ListEmptyComponent={
            <View style={s.emptyBox}>
              <Text style={s.emptyTxt}>NO ADMIS FOUND</Text>
              <Text style={s.emptyHint}>Check registry or search filters.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#F7FAFF", padding: 18, paddingTop: 50 },
  tabs: { flexDirection: "row", backgroundColor: "#EFF3F8", borderRadius: 18, padding: 6 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 14, alignItems: "center" },
  tabOn: { backgroundColor: "#0B1220" },
  tabText: { fontWeight: "900", color: "#9AA6B2", fontSize: 12 },
  tabTextOn: { color: "#fff" },
  search: { marginTop: 16, borderRadius: 18, backgroundColor: "#FFFFFF", padding: 14, borderWidth: 1, borderColor: "#EEF2F6", fontWeight: "800" },
  headRow: { marginTop: 16, flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4 },
  headText: { color: "#98A3AE", fontWeight: "900", letterSpacing: 2, fontSize: 12 },
  item: { marginTop: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, backgroundColor: "#fff", borderRadius: 18, borderWidth: 1, borderColor: "#EEF2F6" },
  itemName: { fontWeight: "900", color: "#0B1220", fontSize: 14 },
  itemId: { color: "#94A3B8", fontSize: 10, fontWeight: "800", marginTop: 2 },
  itemEmail: { color: "#64748B", fontWeight: "800", fontSize: 12 },
  emptyBox: { marginTop: 24, alignItems: "center", padding: 24, borderRadius: 22, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#EEF2F6" },
  emptyTxt: { fontWeight: "900", color: "#0B1220", letterSpacing: 1 },
  emptyHint: { marginTop: 8, color: "#98A3AE", fontWeight: "800" },
});
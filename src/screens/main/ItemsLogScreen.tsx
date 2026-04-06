import React, { useMemo } from "react";
import { View, Text, StyleSheet, Pressable, FlatList, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp } from "../../context/AppContext";
import { ScanLog } from "../../types/types";
import { getCo2SavedForLogs, getItemsLogCount, sortLogsByLatest } from "../../services/activity";

export default function ItemsLogScreen() {
  const nav = useNavigation<any>();
  const { logs } = useApp();
  const items = useMemo(
    () => sortLogsByLatest(logs).filter((log) => (Number(log.points ?? log.ipEarned ?? 0) || 0) > 0),
    [logs]
  );
  const totalItems = useMemo(() => getItemsLogCount(logs), [logs]);
  const totalCo2 = useMemo(() => getCo2SavedForLogs(logs), [logs]);

  const renderItem = ({ item }: { item: ScanLog }) => {
    const timestamp = new Date(item.scannedAt || item.createdAt || item.created_at || 0);
    const time = timestamp.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const date = timestamp.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    const productName = item.product_name || "Unknown Product";
    const barcode = item.barcode || "Unknown barcode";
    const location = item.binName || item.binId || "Unknown bin";
    const earnedIp = Number(item.points ?? item.ipEarned ?? 0) || 0;
    const co2 = Number(item.co2Saved ?? 0) || (earnedIp > 0 ? 0.12 : 0);

    return (
      <Pressable onPress={() => nav.navigate("ScanDetails", { logId: item.id })} style={s.card}>
        <View style={s.iconWrap}>
          <Feather name="package" size={18} color="#16A34A" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{productName}</Text>
          <Text style={s.sub}>{barcode}</Text>
          <Text style={s.meta}>{location} | {date} | {time}</Text>
        </View>
        <View style={s.right}>
          <Text style={s.ip}>+{earnedIp} IP</Text>
          <Text style={s.co2}>{co2.toFixed(2)}kg</Text>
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
        <Text style={s.headerTitle}>Items Log</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={s.summary}>
        <View>
          <Text style={s.label}>TOTAL ITEMS</Text>
          <Text style={s.value}>{totalItems}</Text>
        </View>
        <View>
          <Text style={s.label}>CO2 SAVED</Text>
          <Text style={s.value}>{totalCo2.toFixed(1)}kg</Text>
        </View>
      </View>

      {items.length === 0 ? (
        <View style={s.empty}>
          <Feather name="inbox" size={40} color="#CBD5E1" />
          <Text style={s.emptyText}>NO SCANNED ITEMS YET</Text>
        </View>
      ) : (
        <FlatList
          data={items}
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
  headerTitle: { fontSize: 18, fontWeight: "900", color: "#0B1220" },
  summary: {
    marginTop: 14,
    marginBottom: 10,
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#EEF2F6",
  },
  label: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 11 },
  value: { marginTop: 4, color: "#0B1220", fontWeight: "900", fontSize: 22 },
  empty: { marginTop: 40, alignItems: "center" },
  emptyText: { marginTop: 10, color: "#CBD5E1", fontWeight: "900", letterSpacing: 2 },
  card: {
    marginTop: 10,
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 14,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EEF2F6",
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: "rgba(34,197,94,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontWeight: "900", color: "#0B1220" },
  sub: { marginTop: 2, color: "#64748B", fontWeight: "700", fontSize: 12 },
  meta: { marginTop: 2, color: "#94A3B8", fontWeight: "700", fontSize: 12 },
  right: { alignItems: "flex-end", gap: 4 },
  ip: { color: "#16A34A", fontWeight: "900", fontSize: 12 },
  co2: { color: "#0B1220", fontWeight: "900", fontSize: 12 },
});

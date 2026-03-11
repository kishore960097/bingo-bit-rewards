// src/navigation/LogsNavigator.tsx
import React, { useMemo } from "react";
import { View, Text, StyleSheet, FlatList, Pressable } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useApp } from "../context/AppContext";

type LogsStackParamList = {
  LogsHome: undefined;
  LogDetails: { logId: string };
};

const Stack = createNativeStackNavigator<LogsStackParamList>();

function LogsHomeScreen({ navigation }: any) {
  const { logs } = useApp();

  const items = useMemo(() => (Array.isArray(logs) ? logs : []), [logs]);

  return (
    <View style={s.screen}>
      <Text style={s.h1}>Audit Logs</Text>
      <Text style={s.sub}>Tap a log to view details</Text>

      <FlatList
        contentContainerStyle={{ paddingBottom: 16, paddingTop: 14 }}
        data={items}
        keyExtractor={(x: any) => String(x.id)}
        ListEmptyComponent={
          <View style={s.card}>
            <Text style={s.cardTitle}>No logs yet</Text>
            <Text style={s.cardSub}>Add a scan first.</Text>
          </View>
        }
        renderItem={({ item }: { item: any }) => (
          <Pressable
            onPress={() => navigation.navigate("LogDetails", { logId: String(item.id) })}
            style={({ pressed }: { pressed: boolean }) => [s.row, pressed && { opacity: 0.85 }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>{String(item.barcode)}</Text>
              <Text style={s.rowSub}>
                +{Number(item.rp_earned) || 0} pts • {new Date(item.created_at || Date.now()).toLocaleString()}
              </Text>
            </View>
            <Text style={s.open}>Open</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

function LogDetailsScreen({ route }: any) {
  const { logs } = useApp();
  const logId = String(route?.params?.logId ?? "");

  const item = useMemo(() => {
    const arr = Array.isArray(logs) ? logs : [];
    return arr.find((x: any) => String(x.id) === logId) ?? null;
  }, [logs, logId]);

  return (
    <View style={s.screen}>
      <Text style={s.h1}>Log Details</Text>

      <View style={s.card}>
        {!item ? (
          <>
            <Text style={s.cardTitle}>Not found</Text>
            <Text style={s.cardSub}>This log does not exist.</Text>
          </>
        ) : (
          <>
            <Text style={s.cardTitle}>Barcode</Text>
            <Text style={s.value}>{String(item.barcode)}</Text>

            <Text style={[s.cardTitle, { marginTop: 14 }]}>Awarded</Text>
            <Text style={s.value}>{Number(item.rp_earned) || 0} impact points</Text>

            <Text style={[s.cardTitle, { marginTop: 14 }]}>Time</Text>
            <Text style={s.value}>{new Date(item.created_at || Date.now()).toLocaleString()}</Text>

            <Text style={[s.cardTitle, { marginTop: 14 }]}>Log ID</Text>
            <Text style={s.value}>{String(item.id)}</Text>
          </>
        )}
      </View>
    </View>
  );
}

export default function LogsNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: "#0B1220" },
        headerTintColor: "#fff",
        headerTitleStyle: { fontWeight: "900" },
      }}
    >
      <Stack.Screen name="LogsHome" component={LogsHomeScreen} options={{ title: "Audit Logs" }} />
      <Stack.Screen name="LogDetails" component={LogDetailsScreen} options={{ title: "Details" }} />
    </Stack.Navigator>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F6FAFF", padding: 16 },
  h1: { fontSize: 22, fontWeight: "900", color: "#0B1220" },
  sub: { marginTop: 6, color: "#6B7A99", fontWeight: "800" },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#EEF2F7",
    marginBottom: 10,
  },
  rowTitle: { fontWeight: "900", color: "#0B1220", fontSize: 16 },
  rowSub: { marginTop: 4, color: "#7A8AA8", fontWeight: "800" },
  open: { color: "#0B1220", fontWeight: "900" },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#EEF2F7",
    marginTop: 14,
  },
  cardTitle: { color: "#0B1220", fontWeight: "900" },
  cardSub: { marginTop: 6, color: "#7A8AA8", fontWeight: "800" },
  value: { marginTop: 6, color: "#0B1220", fontWeight: "900", fontSize: 16 },
});
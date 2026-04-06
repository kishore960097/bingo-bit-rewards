import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useApp } from "../../context/AppContext";

function formatWindowLabel(value: number | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MaintenanceScreen() {
  const { maintenanceState, signOut } = useApp();
  const startLabel = formatWindowLabel(maintenanceState.config.maintenanceStartAtMs);
  const endLabel = formatWindowLabel(maintenanceState.config.maintenanceEndAtMs);
  const isStudentWindowLock = maintenanceState.source === "student-window";

  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <Text style={styles.kicker}>{isStudentWindowLock ? "STUDENT ACCESS WINDOW" : "SYSTEM MAINTENANCE"}</Text>
        <Text style={styles.title}>{isStudentWindowLock ? "Student app access is currently closed" : "Student access is temporarily paused"}</Text>
        <Text style={styles.body}>
          {maintenanceState.reason || "Maintenance mode is active. Please try again later."}
        </Text>
        {!!startLabel && !!endLabel && (
          <Text style={styles.window}>
            Window: {startLabel} to {endLabel}
          </Text>
        )}
        <Pressable style={styles.button} onPress={signOut}>
          <Text style={styles.buttonText}>SIGN OUT</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: "#0B1220",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 28,
    backgroundColor: "#111827",
    padding: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  kicker: {
    color: "#F59E0B",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 3,
    userSelect: "none",
  } as any,
  title: {
    marginTop: 14,
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    userSelect: "none",
  } as any,
  body: {
    marginTop: 12,
    color: "#CBD5E1",
    fontSize: 15,
    lineHeight: 24,
  },
  window: {
    marginTop: 10,
    color: "#FCD34D",
    fontSize: 13,
    fontWeight: "700",
  },
  button: {
    marginTop: 24,
    height: 50,
    borderRadius: 16,
    backgroundColor: "#F59E0B",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "#111827",
    fontWeight: "900",
    letterSpacing: 1.4,
    userSelect: "none",
  } as any,
});

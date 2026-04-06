import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type AccessDeniedScreenProps = {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export default function AccessDeniedScreen({
  title,
  message,
  actionLabel,
  onAction,
}: AccessDeniedScreenProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>ACCESS RESTRICTED</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        {!!actionLabel && !!onAction && (
          <Pressable style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]} onPress={onAction}>
            <Text style={styles.buttonText}>{actionLabel}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: "#08121b",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#0f1d2b",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.22)",
    paddingHorizontal: 24,
    paddingVertical: 28,
    shadowColor: "#020617",
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
    elevation: 14,
  },
  eyebrow: {
    color: "#38bdf8",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2.2,
    marginBottom: 12,
  },
  title: {
    color: "#f8fafc",
    fontSize: 26,
    fontWeight: "900",
    lineHeight: 30,
    marginBottom: 14,
  },
  message: {
    color: "#cbd5e1",
    fontSize: 15,
    lineHeight: 24,
  },
  button: {
    marginTop: 24,
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: "#22c55e",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  buttonPressed: {
    opacity: 0.88,
  },
  buttonText: {
    color: "#06210f",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
});

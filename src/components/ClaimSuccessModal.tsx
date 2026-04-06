import React from "react";
import { Modal, View, Text, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

export default function ClaimSuccessModal({
  visible,
  rpGained,
  pointsDeducted,
  onClose,
}: {
  visible: boolean;
  rpGained: number;
  pointsDeducted: number;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={s.backdrop}>
        <View style={s.card}>
          <View style={s.iconWrap}>
            <Feather name="gift" size={28} color="#0B1220" />
          </View>

          <Text style={s.title}>Reward Claimed!</Text>
          <Text style={s.sub}>
            🎉 You got <Text style={s.bold}>{rpGained} RP</Text>
          </Text>

          <View style={s.line} />

          <Text style={s.meta}>Points Deducted: {pointsDeducted}</Text>

          <Pressable style={s.btn} onPress={onClose}>
            <Text style={s.btnTxt}>OK</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 28,
    backgroundColor: "#fff",
    padding: 18,
    alignItems: "center",
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: "rgba(34,197,94,0.18)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: { fontSize: 20, fontWeight: "900", color: "#0B1220" },
  sub: { marginTop: 8, fontWeight: "800", color: "#334155" },
  bold: { fontWeight: "900", color: "#16A34A" },
  line: { width: "100%", height: 1, backgroundColor: "#EEF2F6", marginVertical: 14 },
  meta: { fontWeight: "800", color: "#64748B" },
  btn: {
    marginTop: 16,
    width: "100%",
    height: 52,
    borderRadius: 18,
    backgroundColor: "#22C55E",
    alignItems: "center",
    justifyContent: "center",
  },
  btnTxt: { fontWeight: "900", letterSpacing: 2, color: "#0B1220" },
});
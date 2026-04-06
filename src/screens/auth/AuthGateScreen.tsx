// src/screens/auth/AuthGateScreen.tsx
import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";

export default function AuthGateScreen() {
  const nav = useNavigation<any>();

  return (
    <View style={s.wrap}>
      <Text style={s.title}>BINGO</Text>
      <Text style={s.sub}>BIT REWARDS</Text>

      <View style={s.switchRow}>
        <Pressable onPress={() => nav.navigate("SignIn")} style={[s.switchBtn, s.switchOn]}>
          <Text style={[s.switchTxt, s.switchTxtOn]}>SIGN IN</Text>
        </Pressable>
        <Pressable onPress={() => nav.navigate("JoinBit")} style={s.switchBtn}>
          <Text style={s.switchTxt}>JOIN</Text>
        </Pressable>
      </View>

      <Pressable
        onPress={() => nav.navigate("SignIn")}
        style={s.primary}
      >
        <Text style={s.primaryTxt}>CONTINUE TO SIGN IN</Text>
      </Pressable>

    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#F6FAFF", padding: 22, justifyContent: "center" },
  title: { fontSize: 44, fontWeight: "900", color: "#0B1220", textAlign: "center" },
  sub: { marginTop: 6, fontSize: 16, fontWeight: "900", letterSpacing: 4, color: "#64748B", textAlign: "center" },

  switchRow: { marginTop: 26, flexDirection: "row", backgroundColor: "#EAF0F7", borderRadius: 22, padding: 6 },
  switchBtn: { flex: 1, height: 48, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  switchOn: { backgroundColor: "#0B1220" },
  switchTxt: { fontWeight: "900", letterSpacing: 1, color: "#0B1220" },
  switchTxtOn: { color: "#fff" },

  primary: { marginTop: 18, height: 56, borderRadius: 22, backgroundColor: "#22C55E", alignItems: "center", justifyContent: "center" },
  primaryTxt: { fontWeight: "900", letterSpacing: 1, color: "#0B1220" },

  devBtn: { marginTop: 32, alignSelf: "center", paddingVertical: 8, paddingHorizontal: 20, borderRadius: 12, backgroundColor: "#1E3A5F", borderWidth: 1, borderColor: "#2D5986" },
  devTxt: { color: "#60A5FA", fontWeight: "800", fontSize: 12, letterSpacing: 1 },
});

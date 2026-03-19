import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { shadow } from "../../utils/shadow";

function BrandMark() {
  return (
    <View style={s.logoBlock}>
      <Text style={s.authTitle}>
        BINGO <Text style={s.authPipe}>|</Text> BIT
      </Text>
      <Text style={s.authSub}>REWARDS</Text>
    </View>
  );
}

export default function AuthLanding() {
  const navigation = useNavigation<any>();

  return (
    <View style={s.root}>
      <View style={s.centerArea}>
        <BrandMark />
      </View>

      <View style={s.bottomArea}>
        <View style={s.segment}>
          <Pressable
            onPress={() => navigation.navigate("SignIn")}
            style={[s.segmentBtn, s.segmentBtnActive]}
          >
            <Text style={[s.segmentTxt, s.segmentTxtActive]}>SIGN IN</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate("JoinBit")} style={s.segmentBtn}>
            <Text style={s.segmentTxt}>JOIN</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => navigation.navigate("SignIn")}
          style={({ pressed }) => [s.primaryBtn, pressed && { opacity: 0.9 }]}
        >
          <Text style={s.primaryTxt}>CONTINUE TO SIGN IN</Text>
          <Feather name="chevron-down" size={24} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 40,
  },
  centerArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomArea: {
    gap: 24,
  },
  logoBlock: {
    alignItems: "center",
  },
  authTitle: {
    color: "#0F172A",
    fontSize: 44,
    fontWeight: "900",
    letterSpacing: 1,
  },
  authPipe: {
    color: "#A7F3D0",
    fontWeight: "300",
  },
  authSub: {
    marginTop: 8,
    color: "#0F172A",
    opacity: 0.9,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 7,
  },
  segment: {
    flexDirection: "row",
    backgroundColor: "#EEF3FB",
    borderRadius: 28,
    padding: 7,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 60,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentBtnActive: {
    backgroundColor: "#111827",
  },
  segmentTxt: {
    color: "#5E789B",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  segmentTxtActive: {
    color: "#FFFFFF",
  },
  primaryBtn: {
    minHeight: 70,
    borderRadius: 24,
    backgroundColor: "#19AA43",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    ...shadow({ color: "#19AA43", opacity: 0.28, radius: 12, offsetY: 7, elevation: 10 }),
  },
  primaryTxt: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
});

import React from "react";
import { View, Text, StyleSheet, Alert } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp } from "../../context/AppContext";
import HapticPressable from "../../components/HapticPressable"; // ✅ ADD THIS

export default function SettingsScreen() {
  const nav = useNavigation<any>();
  const { signOut, terminateMyAccount } = useApp();

  function doTerminate() {
    Alert.alert(
      "Sign Out This Device",
      "This will sign you out on this device only. It will not delete your account or scan history.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          onPress: async () => {
            const res = await terminateMyAccount();
            Alert.alert("Done", res.message);
          },
        },
      ]
    );
  }

  async function doSignOut() {
    await signOut();
  }

  return (
    <View style={s.page}>
      <View style={s.header}>
        {/* ✅ Back button haptic */}
        <HapticPressable haptic="selection" style={s.backBtn} onPress={() => nav.goBack()}>
          <Feather name="arrow-left" size={18} color="#0B1220" />
        </HapticPressable>

        <Text style={s.title}>SETTINGS</Text>

        <View style={{ width: 44 }} />
      </View>

      <View style={s.body}>
        <Text style={s.smallHead}>MANAGEMENT NODE</Text>

        {/* ✅ Normal row haptic (light) */}
        <HapticPressable
          haptic="light"
          style={s.whiteRow}
          onPress={() => nav.navigate("IdentityDetails")}
        >
          <View style={s.rowIcon}>
            <Feather name="user" size={18} color="#2563EB" />
          </View>

          <Text style={s.rowTxt}>IDENTITY & CAMPUS INFO</Text>

          <Feather name="chevron-right" size={18} color="#CBD5E1" />
        </HapticPressable>

        {/* ✅ Device-only sign-out explanation */}
        <HapticPressable haptic="warning" style={s.redRow} onPress={doTerminate}>
          <View style={s.redIcon}>
            <Feather name="smartphone" size={18} color="#EF4444" />
          </View>

          <Text style={s.redTxt}>SIGN OUT THIS DEVICE</Text>

          <Feather name="chevron-right" size={18} color="#FCA5A5" />
        </HapticPressable>

        {/* ✅ Sign out haptic (medium) */}
        <HapticPressable haptic="medium" style={s.darkRow} onPress={doSignOut}>
          <View style={s.darkIcon}>
            <Feather name="log-out" size={18} color="#fff" />
          </View>

          <Text style={s.darkTxt}>SIGN OUT NODE</Text>

          <Feather name="chevron-right" size={18} color="rgba(255,255,255,0.5)" />
        </HapticPressable>

        <Text style={s.footerHint}>
          Account deletion is not enabled here yet. Use sign out to leave this device safely.
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8FAFC" },

  header: {
    paddingTop: 54,
    paddingHorizontal: 18,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#EEF2F6",
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 20, fontWeight: "900", color: "#0B1220", letterSpacing: 2, userSelect: 'none' } as any,

  body: { padding: 18 },

  smallHead: {
    marginTop: 10,
    marginBottom: 12,
    color: "#94A3B8",
    fontWeight: "900",
    letterSpacing: 3,
    userSelect: 'none',
  } as any,

  whiteRow: {
    height: 76,
    borderRadius: 28,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#EEF2F6",
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
  },
  rowTxt: {
    flex: 1,
    marginLeft: 14,
    fontWeight: "900",
    letterSpacing: 1,
    color: "#0B1220",
    userSelect: 'none',
  } as any,

  redRow: {
    marginTop: 14,
    height: 76,
    borderRadius: 28,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#FEE2E2",
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  redIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },
  redTxt: {
    flex: 1,
    marginLeft: 14,
    fontWeight: "900",
    letterSpacing: 1,
    color: "#EF4444",
    userSelect: 'none',
  } as any,

  darkRow: {
    marginTop: 14,
    height: 76,
    borderRadius: 28,
    backgroundColor: "#0B1220",
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  darkIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  darkTxt: {
    flex: 1,
    marginLeft: 14,
    fontWeight: "900",
    letterSpacing: 2,
    color: "#fff",
    userSelect: 'none',
  } as any,

  footerHint: {
    marginTop: 14,
    color: "#94A3B8",
    fontWeight: "800",
    letterSpacing: 0.5,
    userSelect: 'none',
  } as any,
});

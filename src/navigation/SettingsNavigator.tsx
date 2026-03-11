// src/navigation/SettingsNavigator.tsx
import React from "react";
import { View, Text, StyleSheet, Pressable, Alert } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useApp } from "../context/AppContext";

type SettingsStackParamList = {
  SettingsHome: undefined;
  About: undefined;
};

const Stack = createNativeStackNavigator<SettingsStackParamList>();

function SettingsHomeScreen({ navigation }: any) {
  const { session, profile, signOut, impactPoints, walletRP, scansToday, rpClaimedThisMonth } = useApp();

  const onSignOut = async () => {
    await signOut();
  };

  const onAbout = () => navigation.navigate("About");

  return (
    <View style={s.screen}>
      <Text style={s.h1}>Settings</Text>

      <View style={s.card}>
        <Text style={s.k}>Account</Text>
        <Text style={s.v}>Name: {profile?.full_name ?? "-"}</Text>
        <Text style={s.v}>Email: {session?.user?.email ?? "-"}</Text>
        <Text style={s.v}>Role: {profile?.role ?? "-"}</Text>
      </View>

      <View style={s.card}>
        <Text style={s.k}>Stats</Text>
        <Text style={s.v}>Impact Points: {impactPoints ?? 0}</Text>
        <Text style={s.v}>Wallet RP: {walletRP ?? 0}</Text>
        <Text style={s.v}>Scans Today: {scansToday ?? 0}</Text>
        <Text style={s.v}>RP Claimed This Month: {rpClaimedThisMonth ?? 0}</Text>
      </View>

      <Pressable style={s.btn} onPress={onAbout}>
        <Text style={s.btnTxt}>About</Text>
      </Pressable>

      <Pressable
        style={[s.btn, s.btnDanger]}
        onPress={() =>
          Alert.alert("Sign out?", "You will return to the login screens.", [
            { text: "Cancel", style: "cancel" },
            { text: "Sign Out", style: "destructive", onPress: onSignOut },
          ])
        }
      >
        <Text style={[s.btnTxt, { color: "#fff" }]}>Sign Out</Text>
      </Pressable>
    </View>
  );
}

function AboutScreen() {
  return (
    <View style={s.screen}>
      <Text style={s.h1}>About</Text>
      <View style={s.card}>
        <Text style={s.k}>Bingo Bit Rewards</Text>
        <Text style={s.v}>Demo settings screen (no crash / no undefined imports).</Text>
      </View>
    </View>
  );
}

export default function SettingsNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: "#0B1220" },
        headerTintColor: "#fff",
        headerTitleStyle: { fontWeight: "900" },
      }}
    >
      <Stack.Screen name="SettingsHome" component={SettingsHomeScreen} options={{ title: "Settings" }} />
      <Stack.Screen name="About" component={AboutScreen} options={{ title: "About" }} />
    </Stack.Navigator>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F6FAFF", padding: 16 },
  h1: { fontSize: 22, fontWeight: "900", color: "#0B1220" },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#EEF2F7",
    marginTop: 14,
  },
  k: { color: "#0B1220", fontWeight: "900", marginBottom: 8 },
  v: { color: "#6B7A99", fontWeight: "800", marginTop: 4 },

  btn: {
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#EEF2F7",
    alignItems: "center",
  },
  btnDanger: { backgroundColor: "#D23B3B", borderColor: "#D23B3B" },
  btnTxt: { fontWeight: "900", color: "#0B1220" },
});
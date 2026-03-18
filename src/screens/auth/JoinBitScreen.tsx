import React, { useMemo, useState } from "react";
import {
  View, Text, StyleSheet, Pressable, TextInput, ScrollView,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useApp } from "../../context/AppContext";
import { Dept, Year } from "../../types/types";
import { shadow } from "../../utils/shadow";

const YEARS: Year[] = [1, 2, 3, 4];

const DEPTS: Dept[] = [
  "CSE", "IT", "ECE", "EEE", "MECH", "CIVIL", "AI&DS", "AI&ML",
  "BT", "CT", "FD", "FT", "ISE", "CSBS", "CSD", "EIE", "BM", "AG"
];

function isCampusEmail(email: string) {
  return String(email || "").trim().toLowerCase().endsWith("@bitsathy.ac.in");
}

export default function JoinBitScreen() {
  const nav = useNavigation<any>();
  const { join } = useApp();

  const [fullName, setFullName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [dept, setDept] = useState<Dept>("CSE");
  const [year, setYear] = useState<Year>(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const canCreate = useMemo(() => {
    if (!fullName.trim() || !rollNumber.trim()) return false;
    if (!isCampusEmail(email) || password.trim().length < 4) return false;
    return true;
  }, [fullName, rollNumber, email, password]);

  const btnDisabled = !canCreate || loading;

  async function onCreate() {
    if (btnDisabled) return;
    setLoading(true);
    setErrorMsg("");

    try {
      const result = await join({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password: password.trim(),
        dept,
        year,
        rollNo: rollNumber.trim(),
      });
      setLoading(false);

      if (!result.ok) {
        setErrorMsg(result.error || "Unable to create account.");
      }
    } catch (err: any) {
      setLoading(false);
      setErrorMsg(err.message || "Sign up failed.");
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "#FFFFFF" }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={s.topBar}>
          <Pressable onPress={() => nav.goBack()} style={({ pressed }) => [s.back, pressed && { opacity: 0.7 }]}>
            <Feather name="arrow-left" size={22} color="#0B1220" />
          </Pressable>
        </View>

        <View style={s.logoCenterBlock}>
          <View style={s.authLogo}>
            <LinearGradient colors={["#28C75A", "#1DAB4B"]} style={s.brandIconBg}>
              <Text style={s.brandIconTxt}>B</Text>
            </LinearGradient>
          </View>
          <Text style={s.title}>Create Account</Text>
          <Text style={s.subTitle}>Enter details to join Bingo Bit Rewards</Text>
        </View>

        {!!errorMsg && (
          <View style={s.errorBox}>
            <Text style={s.errorTxt}>{errorMsg}</Text>
          </View>
        )}

        <Text style={s.label}>FULL NAME</Text>
        <TextInput value={fullName} onChangeText={setFullName} placeholder="Student Name" placeholderTextColor="#A7B2C5" style={s.input} editable={!loading} />

        <Text style={s.label}>ROLL NUMBER</Text>
        <TextInput value={rollNumber} onChangeText={setRollNumber} placeholder="e.g. 21CS101" placeholderTextColor="#A7B2C5" style={s.input} autoCapitalize="characters" editable={!loading} />

        <Text style={s.label}>YEAR</Text>
        <View style={s.chipGrid}>
          {YEARS.map((y) => {
            const active = year === y;
            return (
              <Pressable key={`year-${y}`} onPress={() => setYear(y)} style={[s.chip, active && s.chipActive]} disabled={loading}>
                <Text style={[s.chipTxt, active && s.chipTxtActive]}>{y}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={s.label}>DEPARTMENT</Text>
        <View style={s.chipGrid}>
          {DEPTS.map((d) => {
            const active = dept === d;
            return (
              <Pressable key={d} onPress={() => setDept(d)} style={[s.chipDept, active && s.chipActive]} disabled={loading}>
                <Text style={[s.chipTxt, active && s.chipTxtActive]}>{d}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={s.label}>CAMPUS EMAIL</Text>
        <TextInput value={email} onChangeText={setEmail} placeholder="name@bitsathy.ac.in" placeholderTextColor="#A7B2C5" style={s.input} autoCapitalize="none" keyboardType="email-address" editable={!loading} />

        <Text style={s.label}>PASSWORD</Text>
        <TextInput value={password} onChangeText={setPassword} placeholder="Min 4 chars" placeholderTextColor="#A7B2C5" style={s.input} secureTextEntry editable={!loading} />

        <Pressable style={({ pressed }) => [s.btn, btnDisabled && s.btnDisabled, pressed && { opacity: 0.85 }]} onPress={onCreate} disabled={btnDisabled}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>CREATE ACCOUNT</Text>}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  content: { padding: 24, paddingBottom: 60, paddingTop: Platform.OS === "android" ? 40 : 60, flexGrow: 1, backgroundColor: "#FFFFFF" },
  topBar: { marginBottom: 20 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  logoCenterBlock: { alignItems: "flex-start", marginBottom: 32 },
  authLogo: {
    width: 48,
    height: 48,
    borderRadius: 14,
    ...shadow({ color: "#28C75A", opacity: 0.3, radius: 8, offsetY: 4, elevation: 6 }),
    marginBottom: 16,
  },
  brandIconBg: { flex: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  brandIconTxt: { color: '#fff', fontSize: 24, fontWeight: '900' },
  title: { color: "#0B1220", fontSize: 28, fontWeight: "900", letterSpacing: 0.5 },
  subTitle: { color: "#64748B", fontSize: 14, fontWeight: "600", marginTop: 4 },

  label: { color: "#94A3B8", fontWeight: "900", fontSize: 11, letterSpacing: 1.5, marginBottom: 8, marginTop: 16 },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: "#0B1220",
    fontSize: 16,
    fontWeight: "600",
  },
  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: { paddingVertical: 12, paddingHorizontal: 18, backgroundColor: "#F8FAFC", borderRadius: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  chipDept: { paddingVertical: 10, paddingHorizontal: 14, backgroundColor: "#F8FAFC", borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  chipActive: { backgroundColor: "#28C75A", borderColor: "#28C75A" },
  chipTxt: { color: "#64748B", fontWeight: "800", fontSize: 13 },
  chipTxtActive: { color: "#fff" },
  btn: {
    marginTop: 32,
    backgroundColor: "#28C75A",
    borderRadius: 16,
    alignItems: "center",
    height: 56,
    justifyContent: "center",
    ...shadow({ color: "#28C75A", opacity: 0.3, radius: 10, offsetY: 4, elevation: 4 })
  },
  btnDisabled: { backgroundColor: "#A7F3D0", elevation: 0, shadowOpacity: 0 },
  btnTxt: { color: "#fff", fontWeight: "900", fontSize: 16, letterSpacing: 1.5 },
  errorBox: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.2)",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  errorTxt: { color: "#EF4444", fontWeight: "700", fontSize: 13, lineHeight: 20 },
});

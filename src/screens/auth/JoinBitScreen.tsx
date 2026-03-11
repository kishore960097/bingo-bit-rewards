import React, { useMemo, useState } from "react";
import {
  View, Text, StyleSheet, Pressable, TextInput, ScrollView,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useApp } from "../../context/AppContext";
import { Dept, Year } from "../../types/types";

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
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "#F6FAFF" }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => nav.goBack()} style={s.back}>
          <Feather name="arrow-left" size={20} color="#0B1220" />
        </Pressable>

        <Text style={s.title}>CREATE ACCOUNT</Text>
        <Text style={s.sub}>Enter identity details during account creation</Text>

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

        <Pressable style={[s.btn, btnDisabled && s.btnDisabled]} onPress={onCreate} disabled={btnDisabled}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>CREATE ACCOUNT</Text>}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  content: { padding: 24, paddingBottom: 60, paddingTop: Platform.OS === "android" ? 40 : 60 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", marginBottom: 24, elevation: 1 },
  title: { fontSize: 24, fontWeight: "900", color: "#0B1220", letterSpacing: 0.5 },
  sub: { color: "#64748B", fontSize: 13, fontWeight: "600", marginTop: 4, marginBottom: 24 },
  label: { color: "#94A3B8", fontWeight: "900", fontSize: 11, letterSpacing: 1.5, marginBottom: 8, marginTop: 12 },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 14, padding: 14, fontSize: 15, fontWeight: "600", color: "#0B1220", elevation: 1 },
  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingVertical: 10, paddingHorizontal: 16, backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  chipDept: { paddingVertical: 8, paddingHorizontal: 12, backgroundColor: "#fff", borderRadius: 10, borderWidth: 1, borderColor: "#E2E8F0" },
  chipActive: { backgroundColor: "#22C55E", borderColor: "#22C55E" },
  chipTxt: { color: "#64748B", fontWeight: "700", fontSize: 13 },
  chipTxtActive: { color: "#0B1220" },
  btn: { backgroundColor: "#22C55E", borderRadius: 16, height: 56, alignItems: "center", justifyContent: "center", marginTop: 32, elevation: 2 },
  btnDisabled: { backgroundColor: "#CBD5E1" },
  btnTxt: { color: "#0B1220", fontWeight: "900", fontSize: 16, letterSpacing: 1 },
  errorBox: { backgroundColor: "rgba(239, 68, 68, 0.1)", borderWidth: 1, borderColor: "rgba(239, 68, 68, 0.3)", borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 12, marginTop: 4 },
  errorTxt: { color: "#EF4444", fontWeight: "700", fontSize: 13, textAlign: "center" },
});

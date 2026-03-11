import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator, Alert } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { supabase } from "../../lib/supabase";
import { BigButton } from "../../components/Ui";

export default function GrantRewardsScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const studentId = route.params?.studentId;

  const [student, setStudent] = useState<any>(null);
  const [amount, setAmount] = useState("30");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!studentId) return;
    const fetchStudent = async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", studentId).single();
      setStudent(data);
      setLoading(false);
    };
    fetchStudent();
  }, [studentId]);

  const onGrant = async () => {
    const rpNum = parseInt(amount);
    if (isNaN(rpNum) || rpNum <= 0) {
      Alert.alert("Invalid Amount", "Enter a positive number.");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ rp: (student?.rp || 0) + rpNum })
        .eq("id", studentId);

      if (error) throw error;

      Alert.alert("Success", `Granted ${rpNum} RP to ${student?.full_name || "student"}.`);
      nav.goBack();
    } catch (e: any) {
      Alert.alert("Error", e.message || "Grant failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <View style={s.wrap}><ActivityIndicator /></View>;

  return (
    <View style={s.wrap}>
      <Pressable onPress={() => nav.goBack()} style={s.back}>
        <Text style={{ fontWeight: "900" }}>←</Text>
      </Pressable>

      <Text style={s.darkHead}>LEDGER AUTHORITY</Text>
      <Text style={s.sub}>Grant Rewards to Student Registry</Text>

      <View style={s.dark}>
        <Text style={s.lbl}>STUDENT: {student?.full_name || "Unknown"}</Text>
        <Text style={s.lbl}>CURRENT RP: {student?.rp || 0}</Text>

        <View style={s.inputBox}>
          <TextInput
            style={s.input}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="Amount"
            placeholderTextColor="rgba(255,255,255,0.3)"
          />
          <Text style={s.inputUnit}>RP</Text>
        </View>

        <View style={{ height: 20 }} />
        {saving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <BigButton title="CONFIRM GRANT" onPress={onGrant} variant="primary" />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#F7FAFF", padding: 18, paddingTop: 50 },
  back: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#EFF3F8", alignItems: "center", justifyContent: "center" },
  darkHead: { marginTop: 14, fontSize: 20, fontWeight: "900" },
  sub: { marginTop: 4, color: "#98A3AE", fontWeight: "900", marginBottom: 20 },
  dark: { borderRadius: 30, backgroundColor: "#0B1220", padding: 24 },
  lbl: { color: "rgba(255,255,255,0.7)", fontWeight: "900", letterSpacing: 2, marginBottom: 10 },
  inputBox: { marginTop: 18, flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 18, paddingHorizontal: 16, height: 60 },
  input: { flex: 1, color: "#fff", fontSize: 22, fontWeight: "900" },
  inputUnit: { color: "#22C55E", fontWeight: "900", fontSize: 18, marginLeft: 10 },
});
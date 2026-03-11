import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { BigButton } from "../../components/Ui";
import { supabase } from "../../lib/supabase";

export default function StudentDetailScreen() {
  const route = useRoute<any>();
  const nav = useNavigation<any>();
  const studentId = (route.params?.studentId as string) ?? "";

  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!studentId) return;

    const fetchStudent = async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", studentId)
          .single();

        if (!error && data) setStudent(data);
      } catch (e) {
        console.log(e);
      } finally {
        setLoading(false);
      }
    };

    fetchStudent();
  }, [studentId]);

  if (loading) {
    return <View style={s.wrap}><ActivityIndicator /></View>;
  }

  if (!student) {
    return (
      <View style={s.wrap}>
        <Pressable onPress={() => nav.goBack()} style={s.back}>
          <Text style={{ fontWeight: "900" }}>←</Text>
        </Pressable>
        <Text style={s.head}>STUDENT NOT FOUND</Text>
      </View>
    );
  }

  return (
    <ScrollView style={s.wrap} contentContainerStyle={{ paddingBottom: 40 }}>
      <Pressable onPress={() => nav.goBack()} style={s.back}>
        <Text style={{ fontWeight: "900" }}>←</Text>
      </Pressable>

      <Text style={s.head}>IDENTITY DETAIL</Text>
      <Text style={s.name}>{student.full_name || student.fullName || "Unknown"}</Text>
      <Text style={s.email}>{student.email}</Text>

      <View style={s.card}>
        <Text style={s.lbl}>STUDENT METRICS</Text>
        <Text style={s.line}>Impact Points: {student.rp || 0}</Text>
        <Text style={s.line}>RP Wallet: {Math.floor((student.rp || 0) / 30)} RP</Text>
        <Text style={s.line}>Department: {student.dept || "N/A"}</Text>
        <Text style={s.line}>Year: {student.year || "N/A"}</Text>
        <Text style={s.line}>Roll No: {student.roll_no || "N/A"}</Text>
        <Text style={s.line}>Joined: {student.created_at ? new Date(student.created_at).toLocaleDateString() : "N/A"}</Text>
      </View>

      <View style={{ height: 12 }} />
      <BigButton
        title="OPEN LEDGER AUTHORITY"
        variant="dark"
        onPress={() => nav.navigate("GrantRewards", { studentId })}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#F7FAFF", padding: 18, paddingTop: 50 },
  back: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#EFF3F8", alignItems: "center", justifyContent: "center" },
  head: { textAlign: "center", marginTop: -40, fontWeight: "900", letterSpacing: 3, color: "#FF8A00" },
  name: { textAlign: "center", fontSize: 22, fontWeight: "900", marginTop: 10 },
  email: { textAlign: "center", color: "#98A3AE", fontWeight: "900", marginTop: 6 },
  card: { marginTop: 18, borderRadius: 26, backgroundColor: "#FFFFFF", padding: 18, borderWidth: 1, borderColor: "#EEF2F6" },
  lbl: { fontWeight: "900", letterSpacing: 2, marginBottom: 10, color: "#0B1220" },
  line: { marginTop: 8, color: "#6B7681", fontWeight: "800", fontSize: 13 },
});
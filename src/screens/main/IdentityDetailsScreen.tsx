// src/screens/main/IdentityDetailsScreen.tsx
import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, Pressable, TextInput, ScrollView,
  KeyboardAvoidingView, Platform, Alert, Modal, FlatList,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { loadIdentityDetails, saveIdentityDetails, IdentityDetails } from "../../storage/identity";
import { useApp } from "../../context/AppContext";

const DEPTS = ["CS", "IT", "ECE", "EEE", "MECH", "CIVIL", "AI&DS", "BME", "Other"];
const YEARS = ["1", "2", "3", "4"];

export default function IdentityDetailsScreen() {
  const nav = useNavigation<any>();
  const { currentUser } = useApp();
  const [form, setForm] = useState<IdentityDetails>({
    fullName: "", rollNumber: "", dept: "", year: "", campusEmail: "",
  });
  const [saving, setSaving] = useState(false);
  const [deptOpen, setDeptOpen] = useState(false);
  const [yearOpen, setYearOpen] = useState(false);

  // Load persisted data on mount, pre-fill from context if missing
  useEffect(() => {
    loadIdentityDetails().then((d) => {
      setForm({
        ...d,
        fullName: d.fullName || currentUser?.fullName || "",
        campusEmail: d.campusEmail || currentUser?.email || "",
      });
    });
  }, [currentUser]);

  const update = (key: keyof IdentityDetails, val: string) =>
    setForm((f) => ({ ...f, [key]: val }));

  const onSave = async () => {
    if (!form.fullName.trim()) {
      Alert.alert("Required", "Full Name is required");
      return;
    }
    setSaving(true);
    await saveIdentityDetails(form);
    setSaving(false);
    Alert.alert("Saved", "Identity details updated!");
    nav.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={s.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={s.header}>
          <Pressable onPress={() => nav.goBack()} style={s.backBtn}>
            <Feather name="arrow-left" size={18} color="#0B1220" />
          </Pressable>
          <Text style={s.backLabel}>BACK</Text>
        </View>

        <Text style={s.heading}>IDENTITY{"\n"}DETAILS</Text>

        {/* Full Name */}
        <View style={s.fieldCard}>
          <View style={s.fieldRow}>
            <View style={s.fieldIconWrap}>
              <Feather name="user" size={18} color="#16A34A" />
            </View>
            <TextInput
              style={s.fieldInput}
              value={form.fullName}
              onChangeText={(v) => update("fullName", v)}
              placeholder="Full Name"
              placeholderTextColor="#CBD5E1"
            />
          </View>
        </View>

        {/* Roll Number */}
        <View style={s.fieldCard}>
          <View style={s.fieldRow}>
            <View style={s.fieldIconWrap}>
              <Feather name="hash" size={18} color="#16A34A" />
            </View>
            <TextInput
              style={s.fieldInput}
              value={form.rollNumber}
              onChangeText={(v) => update("rollNumber", v)}
              placeholder="e.g. 21CS101"
              placeholderTextColor="#CBD5E1"
            />
          </View>
        </View>

        {/* Dept dropdown */}
        <View style={s.fieldCard}>
          <Pressable style={s.fieldRow} onPress={() => setDeptOpen(true)}>
            <View style={s.fieldIconWrap}>
              <Feather name="briefcase" size={18} color="#16A34A" />
            </View>
            <Text style={[s.fieldInput, !form.dept && { color: "#CBD5E1" }]}>
              {form.dept || "Select Department"}
            </Text>
            <Feather name="chevron-down" size={18} color="#CBD5E1" />
          </Pressable>
        </View>

        {/* Year dropdown */}
        <View style={s.fieldCard}>
          <Pressable style={s.fieldRow} onPress={() => setYearOpen(true)}>
            <View style={s.fieldIconWrap}>
              <Feather name="calendar" size={18} color="#16A34A" />
            </View>
            <Text style={[s.fieldInput, !form.year && { color: "#CBD5E1" }]}>
              {form.year ? `Year ${form.year}` : "Select Year"}
            </Text>
            <Feather name="chevron-down" size={18} color="#CBD5E1" />
          </Pressable>
        </View>

        {/* Campus Email */}
        <View style={s.fieldCard}>
          <View style={s.fieldRow}>
            <View style={s.fieldIconWrap}>
              <Feather name="mail" size={18} color="#16A34A" />
            </View>
            <TextInput
              style={s.fieldInput}
              value={form.campusEmail}
              onChangeText={(v) => update("campusEmail", v)}
              placeholder="campus@bitsathy.ac.in"
              placeholderTextColor="#CBD5E1"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </View>

        {/* Save button */}
        <Pressable onPress={onSave} disabled={saving} style={s.saveBtn}>
          <Text style={s.saveTxt}>{saving ? "SAVING…" : "SAVE DETAILS"}</Text>
        </Pressable>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Dept picker modal */}
      <Modal visible={deptOpen} transparent animationType="fade">
        <Pressable style={s.modalBg} onPress={() => setDeptOpen(false)}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>SELECT DEPARTMENT</Text>
            <FlatList
              data={DEPTS}
              keyExtractor={(d) => d}
              renderItem={({ item }) => (
                <Pressable
                  style={[s.modalRow, form.dept === item && s.modalRowActive]}
                  onPress={() => { update("dept", item); setDeptOpen(false); }}
                >
                  <Text style={[s.modalRowTxt, form.dept === item && { color: "#16A34A" }]}>{item}</Text>
                  {form.dept === item && <Feather name="check" size={18} color="#16A34A" />}
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>

      {/* Year picker modal */}
      <Modal visible={yearOpen} transparent animationType="fade">
        <Pressable style={s.modalBg} onPress={() => setYearOpen(false)}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>SELECT YEAR</Text>
            {YEARS.map((y) => (
              <Pressable
                key={y}
                style={[s.modalRow, form.year === y && s.modalRowActive]}
                onPress={() => { update("year", y); setYearOpen(false); }}
              >
                <Text style={[s.modalRowTxt, form.year === y && { color: "#16A34A" }]}>Year {y}</Text>
                {form.year === y && <Feather name="check" size={18} color="#16A34A" />}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#F7FAFF" },
  scroll: { flexGrow: 1, padding: 22, paddingTop: Platform.OS === "android" ? 48 : 56 },

  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 18 },
  backBtn: {
    width: 44, height: 44, borderRadius: 16,
    backgroundColor: "#EFF3F8", alignItems: "center", justifyContent: "center",
    shadowColor: "#0B1220", shadowOpacity: 0.04, shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  backLabel: { fontWeight: "900", letterSpacing: 2, color: "#64748B" },

  heading: { fontSize: 32, fontWeight: "900", color: "#0B1220", lineHeight: 40, marginBottom: 28 },

  fieldCard: {
    backgroundColor: "#fff", borderRadius: 22, marginBottom: 14,
    borderWidth: 1, borderColor: "#EEF2F6",
    shadowColor: "#0B1220", shadowOpacity: 0.03, shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 }, elevation: 1,
  },
  fieldRow: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 16, height: 60,
  },
  fieldIconWrap: {
    width: 40, height: 40, borderRadius: 14,
    backgroundColor: "rgba(34,197,94,0.08)", alignItems: "center", justifyContent: "center",
    marginRight: 12,
  },
  fieldInput: { flex: 1, fontSize: 15, fontWeight: "800", color: "#0B1220" },

  saveBtn: {
    marginTop: 10, height: 56, borderRadius: 22,
    backgroundColor: "#22C55E", alignItems: "center", justifyContent: "center",
    shadowColor: "#22C55E", shadowOpacity: 0.2, shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
  saveTxt: { fontWeight: "900", letterSpacing: 2, color: "#0B1220" },

  modalBg: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center", padding: 28,
  },
  modalCard: {
    backgroundColor: "#fff", borderRadius: 28, padding: 18, maxHeight: 400,
  },
  modalTitle: {
    fontWeight: "900", letterSpacing: 2, color: "#94A3B8",
    marginBottom: 14, textAlign: "center",
  },
  modalRow: {
    height: 52, borderRadius: 18, paddingHorizontal: 16,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginBottom: 4,
  },
  modalRowActive: { backgroundColor: "rgba(34,197,94,0.08)" },
  modalRowTxt: { fontWeight: "900", color: "#0B1220" },
});
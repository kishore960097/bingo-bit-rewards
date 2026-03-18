import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useApp } from "../../context/AppContext";
import { shadow } from "../../utils/shadow";

export default function SignInScreen() {
  const nav = useNavigation<any>();
  const { signIn } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const onLogin = async () => {
    if (loading) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) { setErrorMsg("Enter your email."); return; }
    if (!password.trim()) { setErrorMsg("Enter your password."); return; }

    setLoading(true);
    setErrorMsg("");

    try {
      const result = await signIn(cleanEmail, password);
      if (!result.ok) {
        setErrorMsg(result.error || "Invalid login credentials.");
      }
      setLoading(false);
    } catch (e: any) {
      setLoading(false);
      setErrorMsg(e.message || "Connection failed.");
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#FFFFFF" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={s.wrap}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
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
          <Text style={s.title}>Welcome Back</Text>
          <Text style={s.subTitle}>Sign in to your account</Text>
        </View>

        {!!errorMsg && (
          <View style={s.errorBox}>
            <Text style={s.errorTxt}>{errorMsg}</Text>
          </View>
        )}

        <Text style={s.lbl}>CAMPUS EMAIL / ADMIN</Text>
        <TextInput
          value={email}
          onChangeText={(v) => { setEmail(v); setErrorMsg(""); }}
          autoCapitalize="none"
          placeholder="name@bitsathy.ac.in"
          placeholderTextColor="#A7B2C5"
          style={s.input}
          editable={!loading}
          keyboardType="email-address"
          autoComplete="email"
          returnKeyType="next"
        />

        <Text style={s.lbl}>PASSWORD</Text>
        <TextInput
          value={password}
          onChangeText={(v) => { setPassword(v); setErrorMsg(""); }}
          secureTextEntry
          placeholder="••••••••"
          placeholderTextColor="#A7B2C5"
          style={s.input}
          editable={!loading}
          returnKeyType="done"
          onSubmitEditing={onLogin}
        />

        <Pressable
          style={({ pressed }) => [s.btn, loading && s.btnDisabled, pressed && { opacity: 0.85 }]}
          onPress={onLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.btntxt}>SIGN IN</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: {
    flexGrow: 1,
    backgroundColor: "#FFFFFF",
    padding: 24,
    paddingTop: Platform.OS === "android" ? 40 : 60,
    paddingBottom: 60,
  },
  topBar: {
    marginBottom: 20,
  },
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

  lbl: { color: "#94A3B8", fontWeight: "900", fontSize: 11, letterSpacing: 1.5, marginBottom: 8, marginTop: 16 },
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
  btntxt: { color: "#fff", fontWeight: "900", fontSize: 16, letterSpacing: 1.5 },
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

import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useApp } from "../../context/AppContext";

export default function SignInScreen() {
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
      style={{ flex: 1, backgroundColor: "#0B0B0B" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={s.wrap}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.title}>Sign In</Text>

        {!!errorMsg && (
          <View style={s.errorBox}>
            <Text style={s.errorTxt}>{errorMsg}</Text>
          </View>
        )}

        <Text style={s.lbl}>Email</Text>
        <TextInput
          value={email}
          onChangeText={(v) => { setEmail(v); setErrorMsg(""); }}
          autoCapitalize="none"
          placeholder="name@bitsathy.ac.in"
          placeholderTextColor="#555"
          style={s.input}
          editable={!loading}
          keyboardType="email-address"
          autoComplete="email"
          returnKeyType="next"
        />

        <Text style={s.lbl}>Password</Text>
        <TextInput
          value={password}
          onChangeText={(v) => { setPassword(v); setErrorMsg(""); }}
          secureTextEntry
          placeholder="••••••"
          placeholderTextColor="#555"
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
            <ActivityIndicator color="#0B1220" />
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
    backgroundColor: "#0B0B0B",
    padding: 24,
    justifyContent: "center",
    paddingBottom: 60,
  },
  title: { color: "#fff", fontSize: 26, fontWeight: "900", marginBottom: 24, letterSpacing: 0.5 },
  lbl: { color: "#CFCFCF", fontWeight: "800", marginBottom: 8, marginTop: 14, fontSize: 13 },
  input: {
    backgroundColor: "#141414",
    borderColor: "#2A2A2A",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  btn: {
    marginTop: 24,
    backgroundColor: "#28C75A",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  btnDisabled: { opacity: 0.6 },
  btntxt: { color: "#fff", fontWeight: "900", fontSize: 15, letterSpacing: 1.5 },
  errorBox: {
    backgroundColor: "rgba(239, 68, 68, 0.10)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.35)",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  errorTxt: { color: "#EF4444", fontWeight: "700", fontSize: 13, lineHeight: 20 },
});

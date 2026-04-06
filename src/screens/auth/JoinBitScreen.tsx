import React, { useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useApp } from "../../context/AppContext";
import { Dept, Year } from "../../types/types";
import { shadow } from "../../utils/shadow";

function isCampusEmail(email: string) {
  return String(email || "").trim().toLowerCase().endsWith("@bitsathy.ac.in");
}

function BrandHeader() {
  return (
    <View style={s.brandWrap}>
      <Text style={s.authTitle}>
        BINGO <Text style={s.authPipe}>|</Text> BIT
      </Text>
      <Text style={s.authSub}>REWARDS</Text>
    </View>
  );
}

export default function JoinBitScreen() {
  const nav = useNavigation<any>();
  const { join } = useApp();
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const canCreate = useMemo(() => {
    if (!fullName.trim()) return false;
    if (!isCampusEmail(email) || password.trim().length < 4) return false;
    if (!confirmPassword.trim()) return false;
    return true;
  }, [fullName, email, password, confirmPassword]);

  const btnDisabled = !canCreate || loading;

  async function onCreate() {
    if (loading) return;
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    if (btnDisabled) return;

    setLoading(true);
    setErrorMsg("");

    try {
      const result = await join({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password: password.trim(),
        dept: "CSE" as Dept,
        year: 1 as Year,
        rollNo: "TEMP",
      });

      if (!result.ok) {
        setErrorMsg(result.error || "Unable to create account.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Sign up failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={s.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 18 : 0}
    >
      <ScrollView
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
      >
        <View style={s.topBar}>
          <Pressable onPress={() => nav.goBack()} style={({ pressed }) => [s.back, pressed && { opacity: 0.7 }]}>
            <Feather name="arrow-left" size={20} color="#0F172A" />
          </Pressable>
        </View>

        <BrandHeader />

        <View style={s.segment}>
          <Pressable style={s.segmentBtn} onPress={() => nav.navigate("SignIn")} disabled={loading}>
            <Text style={s.segmentTxt}>SIGN IN</Text>
          </Pressable>
          <Pressable style={[s.segmentBtn, s.segmentBtnActive]} onPress={() => {}}>
            <Text style={[s.segmentTxt, s.segmentTxtActive]}>JOIN</Text>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [s.primaryStrip, pressed && { opacity: 0.92 }]}
          onPress={onCreate}
          disabled={loading}
        >
          <Text style={s.primaryStripTxt}>JOIN</Text>
          <Feather name="chevron-up" size={18} color="#FFFFFF" />
        </Pressable>

        <View style={s.formCard}>
          {!!errorMsg && (
            <View style={s.errorBox}>
              <Text style={s.errorTxt}>{errorMsg}</Text>
            </View>
          )}

          <Text style={s.label}>FULL NAME</Text>
          <TextInput
            value={fullName}
            onChangeText={(v) => {
              setFullName(v);
              setErrorMsg("");
            }}
            placeholder="Student Name"
            placeholderTextColor="#A7B2C5"
            style={s.input}
            editable={!loading}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => emailRef.current?.focus()}
          />

          <Text style={s.label}>EMAIL</Text>
          <TextInput
            ref={emailRef}
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              setErrorMsg("");
            }}
            placeholder="name@bitsathy.ac.in"
            placeholderTextColor="#A7B2C5"
            style={s.input}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            editable={!loading}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => passwordRef.current?.focus()}
          />

          <Text style={s.label}>PASSWORD</Text>
          <View style={s.inputWrap}>
            <TextInput
              ref={passwordRef}
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                setErrorMsg("");
              }}
              placeholder="Minimum 4 characters"
              placeholderTextColor="#A7B2C5"
              style={s.inputPassword}
              secureTextEntry={!showPassword}
              editable={!loading}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => confirmPasswordRef.current?.focus()}
            />
            <Pressable onPress={() => setShowPassword((prev) => !prev)} hitSlop={10}>
              <Feather name={showPassword ? "eye" : "eye-off"} size={20} color="#A0AEC0" />
            </Pressable>
          </View>

          <Text style={s.label}>CONFIRM PASSWORD</Text>
          <View style={s.inputWrap}>
            <TextInput
              ref={confirmPasswordRef}
              value={confirmPassword}
              onChangeText={(v) => {
                setConfirmPassword(v);
                setErrorMsg("");
              }}
              placeholder="Re-enter password"
              placeholderTextColor="#A7B2C5"
              style={s.inputPassword}
              secureTextEntry={!showConfirmPassword}
              editable={!loading}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={onCreate}
            />
            <Pressable onPress={() => setShowConfirmPassword((prev) => !prev)} hitSlop={10}>
              <Feather name={showConfirmPassword ? "eye" : "eye-off"} size={20} color="#A0AEC0" />
            </Pressable>
          </View>

          <Pressable
            style={({ pressed }) => [s.submitBtn, btnDisabled && s.btnDisabled, pressed && { opacity: 0.88 }]}
            onPress={onCreate}
            disabled={btnDisabled}
          >
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={s.submitTxt}>CREATE</Text>}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 18 : 34,
    paddingBottom: 96,
  },
  topBar: {
    marginBottom: 6,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
  },
  brandWrap: {
    alignItems: "center",
    marginBottom: 18,
  },
  authTitle: {
    color: "#0F172A",
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  authPipe: {
    color: "#B7F0C6",
    fontWeight: "300",
  },
  authSub: {
    marginTop: 7,
    color: "#6B7A90",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 5.5,
  },
  segment: {
    flexDirection: "row",
    backgroundColor: "#EEF3FB",
    borderRadius: 22,
    padding: 6,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentBtnActive: {
    backgroundColor: "#111827",
  },
  segmentTxt: {
    color: "#6D83A1",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  segmentTxtActive: {
    color: "#FFFFFF",
  },
  primaryStrip: {
    minHeight: 52,
    borderRadius: 18,
    backgroundColor: "#2CCA56",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 12,
    ...shadow({ color: "#2CCA56", opacity: 0.22, radius: 10, offsetY: 6, elevation: 7 }),
  },
  primaryStripTxt: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: "#EEF2F7",
  },
  label: {
    color: "#94A3B8",
    fontWeight: "900",
    fontSize: 11,
    letterSpacing: 1.8,
    marginTop: 14,
    marginBottom: 8,
  },
  input: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: "#F2F6FC",
    paddingHorizontal: 16,
    color: "#111827",
    fontSize: 15,
    fontWeight: "700",
    borderWidth: 0,
    outlineStyle: "none",
  } as any,
  inputWrap: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: "#F2F6FC",
    paddingLeft: 16,
    paddingRight: 14,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 0,
  },
  inputPassword: {
    flex: 1,
    color: "#111827",
    fontSize: 15,
    fontWeight: "700",
    paddingVertical: 0,
    borderWidth: 0,
    outlineStyle: "none",
  } as any,
  submitBtn: {
    marginTop: 18,
    minHeight: 52,
    borderRadius: 18,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },
  btnDisabled: {
    opacity: 0.65,
  },
  submitTxt: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  errorBox: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.18)",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  errorTxt: {
    color: "#E11D48",
    fontWeight: "700",
    fontSize: 12,
    lineHeight: 17,
  },
});

import React from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useApp } from "../../context/AppContext";
import { shadow } from "../../utils/shadow";

function BrandHeader() {
  return (
    <View style={s.brandWrap}>
      <View style={s.authLogo}>
        <LinearGradient colors={["#2ED15C", "#20B24B"]} style={s.brandIconBg}>
          <Text style={s.brandIconTxt}>B</Text>
        </LinearGradient>
      </View>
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
  const nameRef = React.useRef<TextInput>(null);
  const emailRef = React.useRef<TextInput>(null);
  const passwordRef = React.useRef<TextInput>(null);
  const mountedRef = React.useRef(true);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      setLoading(false);
      setErrorMsg("");
      setShowPassword(false);
      return undefined;
    }, [])
  );

  const onJoin = async () => {
    if (loading) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password;

    if (!cleanName) {
      setErrorMsg("Enter your name.");
      return;
    }
    if (!cleanEmail) {
      setErrorMsg("Enter your email.");
      return;
    }
    if (cleanPassword.trim().length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const result = await join({
        name: cleanName,
        email: cleanEmail,
        password: cleanPassword,
      });
      if (!mountedRef.current) return;

      if (!result.ok) {
        setErrorMsg(result.error || "Unable to create your account.");
        setPassword("");
        setShowPassword(false);
        return;
      }

      nav.navigate("SignIn");
    } catch (error: any) {
      if (!mountedRef.current) return;
      setErrorMsg(error?.message || "Unable to create your account.");
      setPassword("");
      setShowPassword(false);
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior="height" keyboardVerticalOffset={0}>
      <ScrollView
        contentContainerStyle={s.wrap}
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
          <View style={[s.segmentBtn, s.segmentBtnActive]}>
            <Text style={[s.segmentTxt, s.segmentTxtActive]}>JOIN</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [s.primaryStrip, pressed && { opacity: 0.92 }]}
          onPress={onJoin}
          disabled={loading}
        >
          <Text style={s.primaryStripTxt}>CREATE ACCOUNT</Text>
          <Feather name="chevron-up" size={18} color="#FFFFFF" />
        </Pressable>

        <View style={s.formCard}>
          {!!errorMsg && (
            <View style={s.errorBox}>
              <Text style={s.errorTxt}>{errorMsg}</Text>
            </View>
          )}

          <Text style={s.label}>NAME</Text>
          <TextInput
            ref={nameRef}
            value={name}
            onChangeText={(value) => {
              setName(value);
              setErrorMsg("");
            }}
            placeholder="Your full name"
            placeholderTextColor="#A7B2C5"
            style={s.input}
            editable={!loading}
            autoCapitalize="words"
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => emailRef.current?.focus()}
          />

          <Text style={s.label}>EMAIL</Text>
          <TextInput
            ref={emailRef}
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setErrorMsg("");
            }}
            autoCapitalize="none"
            placeholder="name@example.com"
            placeholderTextColor="#A7B2C5"
            style={s.input}
            editable={!loading}
            keyboardType="email-address"
            autoComplete="email"
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => passwordRef.current?.focus()}
          />

          <Text style={s.label}>PASSWORD</Text>
          <View style={s.inputWrap}>
            <TextInput
              ref={passwordRef}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setErrorMsg("");
              }}
              secureTextEntry={!showPassword}
              placeholder="Create password"
              placeholderTextColor="#A7B2C5"
              style={s.inputPassword}
              editable={!loading}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={onJoin}
            />
            <Pressable onPress={() => setShowPassword((prev) => !prev)} hitSlop={10}>
              <Feather name={showPassword ? "eye" : "eye-off"} size={20} color="#A0AEC0" />
            </Pressable>
          </View>

          <Text style={s.helperText}>
            Use your email and password to create your account.
          </Text>

          <Pressable
            style={({ pressed }) => [s.submitBtn, loading && s.btnDisabled, pressed && { opacity: 0.88 }]}
            onPress={onJoin}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={s.submitTxt}>CONTINUE</Text>}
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
  wrap: {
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
    marginTop: 4,
    marginBottom: 18,
  },
  authLogo: {
    width: 72,
    height: 72,
    borderRadius: 18,
    overflow: "hidden",
    marginBottom: 16,
    ...shadow({ color: "#28C75A", opacity: 0.28, radius: 8, offsetY: 6, elevation: 8 }),
  },
  brandIconBg: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  brandIconTxt: {
    color: "#FFFFFF",
    fontSize: 38,
    fontWeight: "900",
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
  helperText: {
    marginTop: 14,
    color: "#64748B",
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "700",
  },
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

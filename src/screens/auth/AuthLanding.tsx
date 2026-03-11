// src/screens/auth/AuthLanding.tsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    View, Text, StyleSheet, Pressable, Animated as RNAnimated, ScrollView,
    KeyboardAvoidingView, Platform, BackHandler, Keyboard, Dimensions,
    TextInput
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useApp } from "../../context/AppContext";
import TextField from "../../components/TextField";
import PrimaryButton from "../../components/PrimaryButton";
import { shadow } from "../../utils/shadow";
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function AuthLanding() {
    const { signIn, join, enableMockMode, enableMockAdminMode } = useApp();

    // --- Authentication Form States ---
    const [mode, setMode] = useState<"signin" | "join">("signin");
    const [panelOpen, setPanelOpen] = useState(false);
    const panelAnim = useRef(new RNAnimated.Value(0)).current;
    const scrollRef = useRef<ScrollView>(null);

    // Refs for keyboard next flow
    const pwdRef = useRef<TextInput>(null);
    const joinEmailRef = useRef<TextInput>(null);
    const joinPwdRef = useRef<TextInput>(null);
    const confirmPwdRef = useRef<TextInput>(null);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fullName, setFullName] = useState("");
    const [joinEmail, setJoinEmail] = useState("");
    const [joinPass, setJoinPass] = useState("");
    const [confirmPass, setConfirmPass] = useState("");

    const [msg, setMsg] = useState("");
    const [msgType, setMsgType] = useState<"error" | "info" | "">("");
    const [loading, setLoading] = useState(false);

    const togglePanel = useCallback((open: boolean) => {
        setPanelOpen(open);
        RNAnimated.spring(panelAnim, {
            toValue: open ? 1 : 0,
            useNativeDriver: false,
            friction: 12,
            tension: 60,
        }).start();
        if (open) {
            setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 300);
        }
    }, [panelAnim]);

    useEffect(() => {
        const handler = BackHandler.addEventListener("hardwareBackPress", () => {
            if (panelOpen) {
                togglePanel(false);
                return true;
            }
            return false;
        });
        return () => handler.remove();
    }, [panelOpen, togglePanel]);

    useEffect(() => {
        const sub = Keyboard.addListener("keyboardDidShow", () => {
            setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
        });
        return () => sub.remove();
    }, []);

    const friendlyError = (raw: string | undefined): string => {
        const r = raw ?? "";
        if (r.includes("Failed to fetch") || r.includes("fetch") || r.includes("NetworkError") || r.includes("network")) {
            return "Connection error. Ensure your PC and phone are on the same WiFi and the backend is running.";
        }
        if (r.includes("Invalid login credentials") || r.includes("invalid_credentials") || r.includes("User not found") || r.includes("Invalid password") || r.includes("login failed")) {
            return "Invalid credentials";
        }
        if (r.includes("Email not confirmed")) {
            return "Please confirm your email first — check your inbox.";
        }
        if (r.includes("placeholder") || r.includes("ENOTFOUND") || r.includes("socket")) {
            return "Backend not configured. Ensure backend is running.";
        }
        return r || "Something went wrong. Please try again.";
    };

    const handleSignIn = async () => {
        Keyboard.dismiss();
        if (!email.trim() || !password.trim()) {
            setMsg("Enter email and password.");
            setMsgType("error");
            return;
        }

        const e = email.toLowerCase().trim();
        // Strict Validation Rule: Must be exactly 'admin' or an '@bitsathy.ac.in' email
        if (e !== 'admin' && !e.endsWith('@bitsathy.ac.in')) {
            setMsg("Only @bitsathy.ac.in emails are allowed.");
            setMsgType("error");
            return;
        }

        setLoading(true);
        setMsg("");

        try {
            const result = await signIn(e, password.trim());
            if (!result.ok) {
                setMsg(friendlyError(result.error));
                setMsgType("error");
            }
        } catch (e: any) {
            setMsg(friendlyError(e?.message));
            setMsgType("error");
        } finally {
            setLoading(false);
        }
    };

    const handleJoin = async () => {
        Keyboard.dismiss();
        if (!fullName.trim() || !joinEmail.trim() || !joinPass.trim() || !confirmPass.trim()) {
            setMsg("Fill in all fields.");
            setMsgType("error");
            return;
        }
        if (joinPass !== confirmPass) {
            setMsg("Passwords don't match.");
            setMsgType("error");
            return;
        }
        if (joinPass.length < 6) {
            setMsg("Password must be at least 6 characters.");
            setMsgType("error");
            return;
        }

        // Ensure student emails strictly end with @bitsathy.ac.in
        if (!joinEmail.toLowerCase().trim().endsWith('@bitsathy.ac.in')) {
            setMsg("Email must end with @bitsathy.ac.in");
            setMsgType("error");
            return;
        }

        setLoading(true);
        setMsg("");

        try {
            const result = await join({
                email: joinEmail.trim().toLowerCase(),
                fullName: fullName.trim(),
                rollNo: "",
                dept: "DEFAULT",
                year: 1,
                password: joinPass.trim()
            });
            if (!result.ok) {
                setMsg(friendlyError(result.error));
                setMsgType("error");
            }
        } catch (e: any) {
            setMsg(friendlyError(e?.message));
            setMsgType("error");
        } finally {
            setLoading(false);
        }
    };

    const switchToSignIn = () => {
        setMode("signin");
        setEmail(joinEmail);
        setMsg("");
        setMsgType("");
    };

    const panelHeight = panelAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, mode === "join" ? 440 : 280],
    });
    const panelOpacity = panelAnim.interpolate({
        inputRange: [0, 0.3, 1],
        outputRange: [0, 0, 1],
    });

    return (
        <View style={s.root}>
            <KeyboardAvoidingView
                style={s.flex}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
            >
                <ScrollView
                    ref={scrollRef}
                    contentContainerStyle={s.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={s.authTopSpacer} />

                    <View style={s.logoCenterBlock}>
                        <View style={s.authLogo}>
                            <LinearGradient colors={["#28C75A", "#1DAB4B"]} style={s.brandIconBg}>
                                <Text style={s.brandIconTxt}>B</Text>
                            </LinearGradient>
                        </View>
                        <Text style={s.authTitle}>BINGO <Text style={s.authPipe}>|</Text> BIT</Text>
                        <Text style={s.authSub}>REWARDS</Text>
                    </View>

                    <View style={s.authWrapper}>
                        <View style={s.switchRow}>
                            <Pressable
                                onPress={() => {
                                    setMode("signin");
                                    setMsg("");
                                }}
                                style={({ pressed }) => [s.switchBtn, mode === "signin" && s.switchOn, pressed && { opacity: 0.8 }]}
                            >
                                <Text style={[s.switchTxt, mode === "signin" && s.switchTxtOn]}>SIGN IN</Text>
                            </Pressable>
                            <Pressable
                                onPress={() => {
                                    setMode("join");
                                    setMsg("");
                                }}
                                style={({ pressed }) => [s.switchBtn, mode === "join" && s.switchOnJoin, pressed && { opacity: 0.8 }]}
                            >
                                <Text style={[s.switchTxt, mode === "join" && s.switchTxtOn]}>JOIN</Text>
                            </Pressable>
                        </View>

                        <Pressable
                            onPress={() => togglePanel(!panelOpen)}
                            style={({ pressed }) => [s.continueBtn, pressed && { opacity: 0.85 }]}
                        >
                            <Text style={s.continueTxt}>
                                {mode === "signin" ? "CONTINUE TO SIGN IN" : "CONTINUE TO JOIN"}
                            </Text>
                            <Feather name={panelOpen ? "chevron-up" : "chevron-down"} size={18} color="#fff" style={s.chevronAbs} />
                        </Pressable>

                        <RNAnimated.View style={[s.panel, { maxHeight: panelHeight, opacity: panelOpacity }]}>
                            <View style={s.panelInner}>
                                {!!msg && (
                                    <View
                                        style={[
                                            s.msgBox,
                                            msgType === "error" && { borderColor: "#EF4444", backgroundColor: "rgba(239,68,68,0.08)" },
                                            msgType === "info" && { borderColor: "#F59E0B", backgroundColor: "rgba(245,158,11,0.08)" },
                                        ]}
                                    >
                                        <Text style={[s.msgTxt, msgType === "error" && { color: "#EF4444" }, msgType === "info" && { color: "#D97706" }]}>
                                            {msg}
                                        </Text>
                                        {msg.includes("already exists") && (
                                            <Pressable onPress={switchToSignIn} style={s.switchLink}>
                                                <Text style={s.switchLinkTxt}>Go to Sign In →</Text>
                                            </Pressable>
                                        )}
                                    </View>
                                )}

                                {mode === "signin" ? (
                                    <>
                                        <TextField
                                            label="EMAIL"
                                            value={email}
                                            onChangeText={(v) => {
                                                setEmail(v);
                                                setMsg("");
                                            }}
                                            placeholder="Enter email"
                                            keyboardType="email-address"
                                            autoCapitalize="none"
                                            returnKeyType="next"
                                            blurOnSubmit={false}
                                            onSubmitEditing={() => pwdRef.current?.focus()}
                                        />
                                        <TextField
                                            ref={pwdRef}
                                            label="PASSWORD"
                                            value={password}
                                            onChangeText={(v) => {
                                                setPassword(v);
                                                setMsg("");
                                            }}
                                            placeholder="Enter password"
                                            isPassword
                                            returnKeyType="done"
                                            onSubmitEditing={handleSignIn}
                                        />
                                        <PrimaryButton label="SIGN IN" onPress={handleSignIn} loading={loading} variant="dark" />
                                    </>
                                ) : (
                                    <>
                                        <TextField
                                            label="FULL NAME"
                                            value={fullName}
                                            onChangeText={(v) => {
                                                setFullName(v);
                                                setMsg("");
                                            }}
                                            placeholder="Enter full name"
                                            returnKeyType="next"
                                            blurOnSubmit={false}
                                            onSubmitEditing={() => joinEmailRef.current?.focus()}
                                        />
                                        <TextField
                                            ref={joinEmailRef}
                                            label="EMAIL"
                                            value={joinEmail}
                                            onChangeText={(v) => {
                                                setJoinEmail(v);
                                                setMsg("");
                                            }}
                                            placeholder="Enter email"
                                            keyboardType="email-address"
                                            autoCapitalize="none"
                                            returnKeyType="next"
                                            blurOnSubmit={false}
                                            onSubmitEditing={() => joinPwdRef.current?.focus()}
                                        />
                                        <TextField
                                            ref={joinPwdRef}
                                            label="CREATE PASSWORD"
                                            value={joinPass}
                                            onChangeText={(v) => {
                                                setJoinPass(v);
                                                setMsg("");
                                            }}
                                            placeholder="Enter password"
                                            isPassword
                                            returnKeyType="next"
                                            blurOnSubmit={false}
                                            onSubmitEditing={() => confirmPwdRef.current?.focus()}
                                        />
                                        <TextField
                                            ref={confirmPwdRef}
                                            label="CONFIRM PASSWORD"
                                            value={confirmPass}
                                            onChangeText={(v) => {
                                                setConfirmPass(v);
                                                setMsg("");
                                            }}
                                            placeholder="Re-enter password"
                                            isPassword
                                            returnKeyType="done"
                                            onSubmitEditing={handleJoin}
                                        />
                                        <PrimaryButton label="CREATE ACCOUNT" onPress={handleJoin} loading={loading} variant="dark" />
                                    </>
                                )}
                            </View>
                        </RNAnimated.View>
                    </View>
                    <View style={s.authBottomSpacer} />
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: "#FFFFFF" },
    flex: { flex: 1 },
    scroll: { flexGrow: 1, padding: 22, justifyContent: "center" },
    authTopSpacer: { height: 60 },
    authBottomSpacer: { height: 60 },

    logoCenterBlock: { alignItems: "center", marginBottom: 40 },
    authLogo: {
        width: 72,
        height: 72,
        borderRadius: 20,
        ...shadow({ color: "#28C75A", opacity: 0.4, radius: 12, offsetY: 4, elevation: 10 }),
        marginBottom: 16,
    },
    brandIconBg: { flex: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    brandIconTxt: { color: '#fff', fontSize: 36, fontWeight: '900' },
    authTitle: { fontSize: 32, fontWeight: "900", color: "#0B1220", letterSpacing: 2 },
    authPipe: { color: "#28C75A", fontWeight: '300', opacity: 0.6 },
    authSub: { marginTop: 4, fontSize: 13, fontWeight: "900", color: "#64748B", letterSpacing: 8 },

    authWrapper: { zIndex: 5 },
    switchRow: { flexDirection: "row", backgroundColor: "#F1F5F9", borderRadius: 22, padding: 6 },
    switchBtn: { flex: 1, height: 48, borderRadius: 18, alignItems: "center", justifyContent: "center" },
    switchOn: { backgroundColor: "#0B1220" },
    switchOnJoin: { backgroundColor: "#0B1220" },
    switchTxt: { fontWeight: "900", letterSpacing: 1, color: "#64748B" },
    switchTxtOn: { color: "#fff" },

    continueBtn: {
        marginTop: 18,
        height: 56,
        borderRadius: 22,
        backgroundColor: "#28C75A",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        ...shadow({ color: "#28C75A", opacity: 0.3, radius: 12, offsetY: 6, elevation: 4 })
    },
    chevronAbs: { position: 'absolute', right: 20, top: 19 },
    continueTxt: { fontWeight: "900", letterSpacing: 1, color: "#fff" },

    panel: { overflow: "hidden", marginTop: 8 },
    panelInner: {
        backgroundColor: "#fff",
        borderRadius: 28,
        padding: 18,
        borderWidth: 1,
        borderColor: "#EEF2F6",
        ...shadow({ color: "#0B1220", opacity: 0.05, radius: 16, offsetY: 8, elevation: 4 }),
    },
    msgBox: { borderRadius: 16, padding: 12, borderWidth: 1, borderColor: "#EEF2F6", marginBottom: 12 },
    msgTxt: { fontWeight: "900", fontSize: 13, textAlign: "center" },
    switchLink: { marginTop: 8, alignSelf: "center" },
    switchLinkTxt: { color: "#28C75A", fontWeight: "900" },
});

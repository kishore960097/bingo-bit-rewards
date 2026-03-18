// src/screens/auth/AuthLanding.tsx
import React from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { shadow } from "../../utils/shadow";

export default function AuthLanding() {
    const navigation = useNavigation<any>();

    return (
        <View style={s.root}>
            <View style={s.flexCenter}>
                <View style={s.logoCenterBlock}>
                    <View style={s.authLogo}>
                        <LinearGradient colors={["#28C75A", "#1DAB4B"]} style={s.brandIconBg}>
                            <Text style={s.brandIconTxt}>B</Text>
                        </LinearGradient>
                    </View>
                    <Text style={s.authTitle}>BINGO <Text style={s.authPipe}>|</Text> BIT</Text>
                    <Text style={s.authSub}>REWARDS</Text>
                    <Text style={s.tagline}>Campus Rewards & Impact Tracker</Text>
                </View>

                <View style={s.btnWrapper}>
                    <Pressable
                        onPress={() => navigation.navigate("SignIn")}
                        style={({ pressed }) => [s.primaryBtn, pressed && { opacity: 0.85 }]}
                    >
                        <Text style={s.primaryTxt}>SIGN IN</Text>
                    </Pressable>

                    <Pressable
                        onPress={() => navigation.navigate("JoinBit")}
                        style={({ pressed }) => [s.secondaryBtn, pressed && { backgroundColor: "#F1F5F9" }]}
                    >
                        <Text style={s.secondaryTxt}>CREATE NEW ACCOUNT</Text>
                    </Pressable>
                </View>
            </View>
        </View>
    );
}

const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: "#FFFFFF" },
    flexCenter: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },

    logoCenterBlock: { alignItems: "center", marginBottom: 60 },
    authLogo: {
        width: 80,
        height: 80,
        borderRadius: 22,
        ...shadow({ color: "#28C75A", opacity: 0.4, radius: 14, offsetY: 6, elevation: 10 }),
        marginBottom: 20,
    },
    brandIconBg: { flex: 1, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    brandIconTxt: { color: '#fff', fontSize: 40, fontWeight: '900' },
    authTitle: { fontSize: 34, fontWeight: "900", color: "#0B1220", letterSpacing: 2 },
    authPipe: { color: "#28C75A", fontWeight: '300', opacity: 0.6 },
    authSub: { marginTop: 4, fontSize: 14, fontWeight: "900", color: "#64748B", letterSpacing: 8 },
    tagline: { marginTop: 20, fontSize: 13, color: "#94A3B8", letterSpacing: 0.5, fontWeight: "600" },

    btnWrapper: { width: "100%", gap: 16 },
    primaryBtn: {
        width: "100%",
        height: 56,
        borderRadius: 20,
        backgroundColor: "#28C75A",
        alignItems: "center",
        justifyContent: "center",
        ...shadow({ color: "#28C75A", opacity: 0.3, radius: 12, offsetY: 6, elevation: 4 })
    },
    primaryTxt: { fontWeight: "900", letterSpacing: 1.5, color: "#fff", fontSize: 15 },

    secondaryBtn: {
        width: "100%",
        height: 56,
        borderRadius: 20,
        backgroundColor: "transparent",
        borderWidth: 2,
        borderColor: "#EEF2F6",
        alignItems: "center",
        justifyContent: "center",
    },
    secondaryTxt: { fontWeight: "800", letterSpacing: 1, color: "#64748B", fontSize: 14 },
});

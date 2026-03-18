// src/screens/main/RewardsCenterScreen.tsx
import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, Pressable, Platform, Modal, TextInput, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { POINTS_PER_RP, useApp } from "../../context/AppContext";

export default function RewardsCenterScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { impactPoints, walletRP, claimRewards, claims, rpClaimedThisMonth } = useApp();

  const initialTab = route.params?.initialTab === "wallet" ? "wallet" : "claim";
  const [tabState, setTabState] = useState<"claim" | "wallet">(initialTab);

  // Claim RP state
  const [ipInput, setIpInput] = useState("");

  const ipToConvert = useMemo(() => {
    const n = Math.floor(Number(ipInput.replace(/[^\d]/g, "")) || 0);
    return isFinite(n) ? n : 0;
  }, [ipInput]);

  const rpPreview = useMemo(() => Math.floor(ipToConvert / POINTS_PER_RP), [ipToConvert]);

  const [modal, setModal] = useState<{ open: boolean; title: string; sub: string }>({
    open: false,
    title: "",
    sub: "",
  });

  const onClaim = async () => {
    const res = await claimRewards(ipToConvert);
    if (res.ok) {
      setModal({
        open: true,
        title: `🎉 Claimed ${res.claimedRp} RP`,
        sub: `${res.deductedPoints} impact points deducted`,
      });
      setIpInput(""); // Reset
    } else {
      setModal({ open: true, title: "Cannot claim", sub: res.reason || "Unknown error" });
    }
  };

  const currentYear = useMemo(() => String(new Date().getFullYear()), []);
  const rpClaimedThisYear = useMemo(() => {
    return claims
      .filter((c: any) => c.dateTime && new Date(c.dateTime).getFullYear() === Number(currentYear))
      .reduce((acc: number, c: any) => acc + c.rpClaimed, 0);
  }, [claims, currentYear]);

  return (
    <View style={s.wrap}>
      <View style={s.header}>
        <Pressable onPress={() => nav.goBack()} style={s.back}>
          <Feather name="arrow-left" size={20} color="#0B1220" />
        </Pressable>
        <Text style={s.title}>Rewards Center</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={s.tabs}>
        <Pressable onPress={() => setTabState("claim")} style={[s.tab, tabState === "claim" && s.tabOn]}>
          <Feather name="refresh-cw" size={16} color={tabState === "claim" ? "#0B1220" : "#94A3B8"} />
          <Text style={[s.tabTxt, tabState === "claim" && s.tabTxtOn]}>CLAIM RP</Text>
        </Pressable>

        <Pressable onPress={() => setTabState("wallet")} style={[s.tab, tabState === "wallet" && s.tabOn]}>
          <Feather name="credit-card" size={16} color={tabState === "wallet" ? "#0B1220" : "#94A3B8"} />
          <Text style={[s.tabTxt, tabState === "wallet" && s.tabTxtOn]}>WALLET</Text>
        </Pressable>
      </View>

      {tabState === "claim" ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={s.darkCard}>
            <Text style={s.darkLbl}>CURRENT IMPACT</Text>
            <Text style={s.darkVal}>{impactPoints}</Text>
            <View style={s.walletIcon}>
              <Feather name="credit-card" size={22} color="#22C55E" />
            </View>
          </View>

          <View style={s.calcCard}>
            <Text style={s.calcLbl}>ENTER CURRENT IMPACT POINTS</Text>

            <View style={s.inputWrap}>
              <TextInput
                value={ipInput}
                onChangeText={setIpInput}
                placeholder="e.g. 700"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                style={s.input}
              />
            </View>

            <View style={s.result}>
              <Text style={s.resultLbl}>CALCULATED RP</Text>
              <Text style={s.resultVal}>{rpPreview} RP</Text>
            </View>

            <Text style={s.meta}>1 RP = {POINTS_PER_RP} Impact Points</Text>
          </View>

          <Pressable
            onPress={onClaim}
            style={[s.bigBtn, (rpPreview <= 0 || ipToConvert > impactPoints) && { opacity: 0.35 }]}
            disabled={rpPreview <= 0 || ipToConvert > impactPoints}
          >
            <Text style={s.bigBtnTxt}>CLAIM {rpPreview > 0 ? rpPreview : ""} RP</Text>
          </Pressable>
        </ScrollView>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={s.greenCard}>
            <View style={s.greenGlowA} />
            <View style={s.greenGlowB} />

            <Text style={s.greenLbl}>DIGITAL BALANCE</Text>

            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10, marginTop: 8 }}>
              <Text style={s.greenVal}>{walletRP}</Text>
              <Text style={s.greenRp}>RP</Text>
            </View>

            <View style={s.greenBadge}>
              <View style={s.dot} />
              <Text style={s.badgeTxt}>VERIFIED BIT WALLET CREDIT</Text>
            </View>

            <View style={s.greenWalletIcon}>
              <Feather name="credit-card" size={22} color="#0B1220" />
            </View>
          </View>

          <View style={s.historyBlock}>
            <View style={s.histHeader}>
              <Text style={s.histTitle}>WALLET HISTORY</Text>
            </View>

            <View style={s.histAggRow}>
              <View style={s.histAgg}>
                <Text style={s.histAggLbl}>THIS MONTH</Text>
                <Text style={s.histAggVal}>{rpClaimedThisMonth} RP</Text>
              </View>
              <View style={s.histAgg}>
                <Text style={s.histAggLbl}>THIS YEAR</Text>
                <Text style={s.histAggVal}>{rpClaimedThisYear} RP</Text>
              </View>
            </View>

            {claims.map((c: any) => {
              const d = new Date(c.dateTime);
              const dateStr = `${d.getDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]}`;
              return (
                <View key={c.id} style={s.txRow}>
                  <View style={s.txIcon}>
                    <Feather name="arrow-down-left" size={16} color="#22C55E" />
                  </View>
                  <View style={s.txInfo}>
                    <Text style={s.txTitle}>Claimed RPS</Text>
                    <Text style={s.txSub}>{dateStr} • {(c as any).pointsDeducted ?? '-'} IP Converted</Text>
                  </View>
                  <Text style={s.txVal}>+{c.rpClaimed} RP</Text>
                </View>
              );
            })}

            {claims.length === 0 && (
              <Text style={s.emptyHist}>No claims yet. Start scanning to earn IP!</Text>
            )}
          </View>
        </ScrollView>
      )}

      <Modal visible={modal.open} transparent animationType="fade" onRequestClose={() => setModal((m) => ({ ...m, open: false }))}>
        <Pressable style={mS.backdrop} onPress={() => setModal((m) => ({ ...m, open: false }))}>
          <Pressable style={mS.card}>
            <Text style={mS.title}>{modal.title}</Text>
            <Text style={mS.sub}>{modal.sub}</Text>
            <Pressable style={mS.ok} onPress={() => setModal((m) => ({ ...m, open: false }))}>
              <Text style={mS.okTxt}>OK</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#F7FAFF", padding: 18, paddingTop: Platform.OS === "android" ? 54 : 18 },

  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back: { width: 44, height: 44, borderRadius: 16, backgroundColor: "#EFF3F8", alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "900", color: "#0B1220", userSelect: "none" } as any,

  tabs: { marginTop: 16, flexDirection: "row", backgroundColor: "#EFF3F8", borderRadius: 18, padding: 6 },
  tab: { flex: 1, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
  tabOn: { backgroundColor: "#fff" },
  tabTxt: { fontWeight: "900", letterSpacing: 1, color: "#94A3B8", userSelect: "none" } as any,
  tabTxtOn: { color: "#0B1220", userSelect: "none" } as any,

  darkCard: { marginTop: 18, borderRadius: 40, backgroundColor: "#0B1220", padding: 18, height: 150, justifyContent: "center", overflow: "hidden" },
  darkLbl: { color: "#22C55E", fontWeight: "900", letterSpacing: 4, fontSize: 12, userSelect: "none" } as any,
  darkVal: { color: "#fff", fontWeight: "900", fontSize: 52, marginTop: 10, userSelect: "none" } as any,
  walletIcon: { position: "absolute", right: 18, top: 44, width: 60, height: 60, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.10)", alignItems: "center", justifyContent: "center" },

  calcCard: { marginTop: 18, borderRadius: 34, backgroundColor: "#fff", padding: 18, borderWidth: 1, borderColor: "#EEF2F6" },
  calcLbl: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, marginBottom: 12, fontSize: 11, userSelect: "none" } as any,

  inputWrap: {
    borderRadius: 24, backgroundColor: "#F3F6FB", borderWidth: 1, borderColor: "#EEF2F6",
    paddingHorizontal: 16, height: 64, justifyContent: "center",
  },
  input: { fontSize: 22, fontWeight: "900", color: "#0B1220" },

  result: {
    marginTop: 18, borderRadius: 24, backgroundColor: "rgba(34,197,94,0.12)",
    borderWidth: 1, borderColor: "rgba(34,197,94,0.22)",
    paddingHorizontal: 16, paddingVertical: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  resultLbl: { color: "#16A34A", fontWeight: "900", letterSpacing: 2, fontSize: 12, userSelect: "none" } as any,
  resultVal: { color: "#16A34A", fontWeight: "900", fontSize: 30, userSelect: "none" } as any,

  meta: { marginTop: 14, color: "#64748B", fontWeight: "800", fontSize: 12, textAlign: "center", userSelect: "none" } as any,

  bigBtn: { marginTop: 18, height: 64, borderRadius: 20, backgroundColor: "#0B1220", alignItems: "center", justifyContent: "center" },
  bigBtnTxt: { color: "#fff", fontWeight: "900", letterSpacing: 2, fontSize: 14, userSelect: "none" } as any,

  greenCard: { marginTop: 18, borderRadius: 40, backgroundColor: "#22C55E", padding: 22, height: 240, justifyContent: "center", overflow: "hidden" },
  greenGlowA: { position: "absolute", right: -90, top: -90, width: 260, height: 260, borderRadius: 130, backgroundColor: "rgba(255,255,255,0.16)" },
  greenGlowB: { position: "absolute", left: -70, bottom: -80, width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(255,255,255,0.10)" },
  greenLbl: { color: "rgba(11,18,32,0.70)", fontWeight: "900", letterSpacing: 4, fontSize: 12, userSelect: "none" } as any,
  greenVal: { color: "#0B1220", fontWeight: "900", fontSize: 70, lineHeight: 70, userSelect: "none" } as any,
  greenRp: { color: "#0B1220", fontWeight: "900", fontSize: 32, letterSpacing: 2, userSelect: "none" } as any,

  greenBadge: { marginTop: 16, alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.18)", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "rgba(11,18,32,0.55)" },
  badgeTxt: { color: "rgba(11,18,32,0.70)", fontWeight: "900", letterSpacing: 1, userSelect: "none" } as any,

  greenWalletIcon: { position: "absolute", right: 18, top: 56, width: 64, height: 64, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.20)", alignItems: "center", justifyContent: "center" },

  historyBlock: { marginTop: 24 },
  histHeader: { marginBottom: 16 },
  histTitle: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 12, userSelect: "none" } as any,

  histAggRow: { flexDirection: "row", gap: 12, marginBottom: 16 },
  histAgg: { flex: 1, backgroundColor: "#fff", borderRadius: 20, padding: 16, borderWidth: 1, borderColor: "#EEF2F6" },
  histAggLbl: { color: "#94A3B8", fontWeight: "800", fontSize: 10, letterSpacing: 1, userSelect: "none" } as any,
  histAggVal: { marginTop: 6, color: "#0B1220", fontWeight: "900", fontSize: 18, userSelect: "none" } as any,

  txRow: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#fff", padding: 16, borderRadius: 20, marginBottom: 10, borderWidth: 1, borderColor: "#EEF2F6" },
  txIcon: { width: 44, height: 44, borderRadius: 16, backgroundColor: "rgba(34,197,94,0.12)", alignItems: "center", justifyContent: "center" },
  txInfo: { flex: 1 },
  txTitle: { color: "#0B1220", fontWeight: "900", fontSize: 14, userSelect: "none" } as any,
  txSub: { marginTop: 2, color: "#94A3B8", fontWeight: "700", fontSize: 12, userSelect: "none" } as any,
  txVal: { color: "#22C55E", fontWeight: "900", fontSize: 16, userSelect: "none" } as any,

  emptyHist: { textAlign: "center", color: "#94A3B8", fontWeight: "700", marginTop: 20, userSelect: "none" } as any,
});

const mS = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(11,18,32,0.45)", padding: 18, justifyContent: "center" },
  card: { backgroundColor: "#fff", borderRadius: 26, padding: 18, borderWidth: 1, borderColor: "#EEF2F6" },
  title: { fontSize: 16, fontWeight: "900", color: "#0B1220", userSelect: "none" } as any,
  sub: { marginTop: 8, color: "#64748B", fontWeight: "700", userSelect: "none" } as any,
  ok: { marginTop: 14, height: 46, borderRadius: 16, backgroundColor: "#22C55E", alignItems: "center", justifyContent: "center" },
  okTxt: { fontWeight: "900", color: "#0B1220", letterSpacing: 1, userSelect: "none" } as any,
});
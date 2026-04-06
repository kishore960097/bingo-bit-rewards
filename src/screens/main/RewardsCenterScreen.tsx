import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, Pressable, Platform, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { MAX_RP_PER_MONTH, POINTS_PER_RP, useApp } from "../../context/AppContext";

type RewardEntry = {
  id: string;
  earnedRp: number;
  impactUsed: number;
  timestamp: string;
  title: string;
};

function formatShortDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Recent";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function formatShortTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

export default function RewardsCenterScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { impactPoints, walletRP, logs, rpEarnedThisMonth } = useApp();

  const initialTab = route.params?.initialTab === "wallet" ? "wallet" : "earn";
  const [tabState, setTabState] = useState<"earn" | "wallet">(initialTab);

  const recentRewardEntries = useMemo<RewardEntry[]>(() => {
    // This is a lightweight wallet history built from recent scan logs.
    // If the app later needs a full financial-style ledger, move RP entries
    // into a dedicated Firestore transaction collection in the backend.
    return [...logs]
      .filter((log) => Number(log.rp_earned || 0) > 0)
      .sort((a, b) => new Date(b.createdAt || b.created_at || 0).getTime() - new Date(a.createdAt || a.created_at || 0).getTime())
      .map((log) => {
        const earnedRp = Number(log.rp_earned || 0);
        const timestamp = String(log.createdAt || log.created_at || new Date().toISOString());
        return {
          id: log.id,
          earnedRp,
          impactUsed: earnedRp * POINTS_PER_RP,
          timestamp,
          title: String(log.product_name || log.barcode || "Campus scan"),
        };
      });
  }, [logs]);

  const remainingToCap = Math.max(0, MAX_RP_PER_MONTH - rpEarnedThisMonth);
  const progressWidth = `${Math.min((rpEarnedThisMonth / MAX_RP_PER_MONTH) * 100, 100)}%`;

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
        <Pressable onPress={() => setTabState("earn")} style={[s.tab, tabState === "earn" && s.tabOn]}>
          <Feather name="zap" size={16} color={tabState === "earn" ? "#0B1220" : "#94A3B8"} />
          <Text style={[s.tabTxt, tabState === "earn" && s.tabTxtOn]}>EARN RP</Text>
        </Pressable>

        <Pressable onPress={() => setTabState("wallet")} style={[s.tab, tabState === "wallet" && s.tabOn]}>
          <Feather name="credit-card" size={16} color={tabState === "wallet" ? "#0B1220" : "#94A3B8"} />
          <Text style={[s.tabTxt, tabState === "wallet" && s.tabTxtOn]}>WALLET</Text>
        </Pressable>
      </View>

      {tabState === "earn" ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={s.darkCard}>
            <Text style={s.darkLbl}>AUTO CONVERSION</Text>
            <Text style={s.darkVal}>Every {POINTS_PER_RP} IP = 1 RP</Text>
            <Text style={s.darkSub}>
              Reward points are added automatically after each successful scan. No manual claim step is needed.
            </Text>
            <View style={s.walletIcon}>
              <Feather name="zap" size={22} color="#22C55E" />
            </View>
          </View>

          <View style={s.calcCard}>
            <Text style={s.calcLbl}>CURRENT STATUS</Text>

            <View style={s.metricRow}>
              <View style={s.metricCard}>
                <Text style={s.metricKicker}>IMPACT READY</Text>
                <Text style={s.metricValue}>{impactPoints}</Text>
                <Text style={s.metricSub}>IP carried forward</Text>
              </View>
              <View style={s.metricCard}>
                <Text style={s.metricKicker}>CURRENT WALLET</Text>
                <Text style={s.metricValue}>{walletRP}</Text>
                <Text style={s.metricSub}>RP available now</Text>
              </View>
            </View>

            <View style={s.result}>
              <Text style={s.resultLbl}>NEXT RP MILESTONE</Text>
              <Text style={s.resultVal}>{Math.max(POINTS_PER_RP - (impactPoints % POINTS_PER_RP || 0), impactPoints > 0 ? 1 : POINTS_PER_RP)} IP</Text>
            </View>

            <Text style={s.meta}>
              Remaining monthly capacity: {remainingToCap} RP out of {MAX_RP_PER_MONTH}.
            </Text>
          </View>
        </ScrollView>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={s.greenCard}>
            <View style={s.greenGlowA} />
            <View style={s.greenGlowB} />

            <Text style={s.greenLbl}>CURRENT WALLET</Text>

            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10, marginTop: 8 }}>
              <Text style={s.greenVal}>{walletRP}</Text>
              <Text style={s.greenRp}>RP</Text>
            </View>

            <View style={s.greenBadge}>
              <View style={s.dot} />
              <Text style={s.badgeTxt}>AUTO-CREDITED FROM VERIFIED SCANS</Text>
            </View>

            <View style={s.greenWalletIcon}>
              <Feather name="credit-card" size={22} color="#0B1220" />
            </View>
          </View>

          <View style={s.historyBlock}>
            <View style={s.histHeader}>
              <Text style={s.histTitle}>MONTHLY PROGRESS</Text>
            </View>

            <View style={s.histAggRow}>
              <View style={s.histAgg}>
                <Text style={s.histAggLbl}>EARNED THIS MONTH</Text>
                <Text style={s.histAggVal}>{rpEarnedThisMonth} RP</Text>
              </View>
              <View style={s.histAgg}>
                <Text style={s.histAggLbl}>REMAINING TO CAP</Text>
                <Text style={s.histAggVal}>{remainingToCap} RP</Text>
              </View>
            </View>

            <View style={s.progressCard}>
              <View style={s.progressHeader}>
                <Text style={s.progressLbl}>MONTHLY CAP</Text>
                <Text style={s.progressVal}>{rpEarnedThisMonth}/{MAX_RP_PER_MONTH} RP</Text>
              </View>
              <View style={s.progressBg}>
                <View style={[s.progressFill, { width: progressWidth as any }]} />
              </View>
            </View>

            <View style={s.histHeader}>
              <Text style={s.histTitle}>RECENT RP ACTIVITY</Text>
            </View>

            {recentRewardEntries.map((entry) => (
              <View key={entry.id} style={s.txRow}>
                <View style={s.txIcon}>
                  <Feather name="arrow-down-left" size={16} color="#22C55E" />
                </View>
                <View style={s.txInfo}>
                  <Text style={s.txTitle}>{entry.title}</Text>
                  <Text style={s.txSub}>
                    {formatShortDate(entry.timestamp)} • {formatShortTime(entry.timestamp)} • {entry.impactUsed} IP converted
                  </Text>
                </View>
                <Text style={s.txVal}>+{entry.earnedRp} RP</Text>
              </View>
            ))}

            {recentRewardEntries.length === 0 && (
              <Text style={s.emptyHist}>No RP earned yet. Complete successful scans to start filling your wallet.</Text>
            )}
          </View>
        </ScrollView>
      )}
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

  darkCard: { marginTop: 18, borderRadius: 40, backgroundColor: "#0B1220", padding: 18, minHeight: 190, justifyContent: "center", overflow: "hidden" },
  darkLbl: { color: "#22C55E", fontWeight: "900", letterSpacing: 4, fontSize: 12, userSelect: "none" } as any,
  darkVal: { color: "#fff", fontWeight: "900", fontSize: 28, marginTop: 10, userSelect: "none" } as any,
  darkSub: { color: "#CBD5E1", fontWeight: "700", marginTop: 12, lineHeight: 22, maxWidth: "82%", userSelect: "none" } as any,
  walletIcon: { position: "absolute", right: 18, top: 44, width: 60, height: 60, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.10)", alignItems: "center", justifyContent: "center" },

  calcCard: { marginTop: 18, borderRadius: 34, backgroundColor: "#fff", padding: 18, borderWidth: 1, borderColor: "#EEF2F6" },
  calcLbl: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, marginBottom: 12, fontSize: 11, userSelect: "none" } as any,
  metricRow: { flexDirection: "row", gap: 12 },
  metricCard: { flex: 1, borderRadius: 24, backgroundColor: "#F3F6FB", borderWidth: 1, borderColor: "#EEF2F6", padding: 16 },
  metricKicker: { color: "#94A3B8", fontWeight: "900", letterSpacing: 1.5, fontSize: 10, userSelect: "none" } as any,
  metricValue: { color: "#0B1220", fontWeight: "900", fontSize: 32, marginTop: 10, userSelect: "none" } as any,
  metricSub: { color: "#64748B", fontWeight: "700", marginTop: 4, userSelect: "none" } as any,

  result: {
    marginTop: 18, borderRadius: 24, backgroundColor: "rgba(34,197,94,0.12)",
    borderWidth: 1, borderColor: "rgba(34,197,94,0.22)",
    paddingHorizontal: 16, paddingVertical: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  resultLbl: { color: "#16A34A", fontWeight: "900", letterSpacing: 2, fontSize: 12, userSelect: "none" } as any,
  resultVal: { color: "#16A34A", fontWeight: "900", fontSize: 30, userSelect: "none" } as any,
  meta: { marginTop: 14, color: "#64748B", fontWeight: "800", fontSize: 12, textAlign: "center", userSelect: "none" } as any,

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
  progressCard: { backgroundColor: "#fff", borderRadius: 20, padding: 16, borderWidth: 1, borderColor: "#EEF2F6", marginBottom: 18 },
  progressHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  progressLbl: { color: "#94A3B8", fontWeight: "900", letterSpacing: 1, fontSize: 10, userSelect: "none" } as any,
  progressVal: { color: "#0B1220", fontWeight: "900", userSelect: "none" } as any,
  progressBg: { height: 10, borderRadius: 5, backgroundColor: "#F1F5F9", overflow: "hidden" },
  progressFill: { height: 10, borderRadius: 5, backgroundColor: "#22C55E" },

  txRow: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#fff", padding: 16, borderRadius: 20, marginBottom: 10, borderWidth: 1, borderColor: "#EEF2F6" },
  txIcon: { width: 44, height: 44, borderRadius: 16, backgroundColor: "rgba(34,197,94,0.12)", alignItems: "center", justifyContent: "center" },
  txInfo: { flex: 1 },
  txTitle: { color: "#0B1220", fontWeight: "900", fontSize: 14, userSelect: "none" } as any,
  txSub: { marginTop: 2, color: "#94A3B8", fontWeight: "700", fontSize: 12, userSelect: "none" } as any,
  txVal: { color: "#22C55E", fontWeight: "900", fontSize: 16, userSelect: "none" } as any,
  emptyHist: { textAlign: "center", color: "#94A3B8", fontWeight: "700", marginTop: 20, userSelect: "none" } as any,
});

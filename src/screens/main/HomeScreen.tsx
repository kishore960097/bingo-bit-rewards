import React, { useMemo } from "react";
import { View, Text, StyleSheet, Pressable, Platform, StatusBar, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useApp, MAX_SCANS_PER_DAY, POINTS_PER_SCAN, POINTS_PER_RP, MAX_RP_PER_MONTH } from "../../context/AppContext";
import { shadow } from "../../utils/shadow";
import { useUnreadCount } from "../../hooks/useUnreadNotifications";

// Helper function for number formatting
const formatNum = (val: number, decimals: number = 0): number => {
  return parseFloat(val.toFixed(decimals));
};

export default function HomeScreen() {
  const nav = useNavigation<any>();
  const { profile, impactPoints, walletRP, scansToday, logs, rpClaimedThisMonth, refreshUserData } = useApp();
  const { count: unreadCount } = useUnreadCount();

  useFocusEffect(
    React.useCallback(() => {
      refreshUserData();
    }, [])
  );

  const name = useMemo(() => {
    const full = String(profile?.full_name || profile?.name || "").trim();
    const first = full.split(/\s+/)[0] || "...";
    return first;
  }, [profile?.full_name, profile?.name]);

  const todayIP = scansToday * POINTS_PER_SCAN;
  const todayRPEarned = Math.min(Math.floor(todayIP / POINTS_PER_RP), Math.floor(MAX_SCANS_PER_DAY * POINTS_PER_SCAN / POINTS_PER_RP));
  const itemsLog = logs.length;
  const co2 = useMemo(() => formatNum((itemsLog * 0.12), 1), [itemsLog]);
  const maxRPToday = formatNum((MAX_SCANS_PER_DAY * POINTS_PER_SCAN / POINTS_PER_RP), 1);

  return (
    <SafeAreaView style={styles.app}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7FAFF" />
      <ScrollView contentContainerStyle={home.wrap} showsVerticalScrollIndicator={false}>
        <View style={home.top}>
          <View>
            <Text style={home.kicker}>bit campus eco-node</Text>
            <Text style={home.hello}>hello, {name}</Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable
              style={home.dropWrap}
              onPress={() => nav.navigate('NotificationInbox')}
            >
              <Feather name="bell" size={18} color="#0B1220" />
              {unreadCount > 0 && (
                <View style={home.badge}>
                  <Text style={home.badgeTxt}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>

        <View style={home.bigCard}>
          <View style={home.glowA} />
          <View style={home.glowB} />

          <Pressable style={home.shareBtn}>
            <Feather name="share-2" size={18} color="#fff" />
          </Pressable>

          <Text style={home.bigLabel}>IMPACT SCORE</Text>
          <Text style={home.bigValue}>{formatNum(impactPoints, 0)}</Text>

          <View style={home.todayPill}>
            <Text style={home.todayTxt}>+{formatNum(todayIP, 0)} pts Today</Text>
          </View>

          <View style={home.statsRow}>
            <View style={home.smallStat}>
              <Text style={home.smallLabel}>CO2 SAVED</Text>
              <Text style={home.smallValue}>{co2}kg</Text>
            </View>

            <View style={home.smallStat}>
              <Text style={home.smallLabel}>ITEMS LOG</Text>
              <Text style={home.smallValue}>{formatNum(itemsLog, 0)}</Text>
            </View>
          </View>
        </View>

        <Pressable
          onPress={() => nav.navigate("RewardsCenter", { initialTab: "claim" })}
          style={home.walletCard}
        >
          <View style={home.walletIcon}>
            <Feather name="credit-card" size={22} color="#F59E0B" />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={home.walletLabel}>REWARD WALLET</Text>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}>
              <Text style={home.walletValue}>{formatNum(walletRP, 0)}</Text>
              <Text style={home.walletRp}>RP</Text>
            </View>
          </View>

          <View style={home.bagIcon}>
            <Feather name="shopping-bag" size={18} color="#CBD5E1" />
          </View>
        </Pressable>

        {/* Progress counters */}
        <View style={home.countersRow}>
          <View style={home.counter}>
            <Text style={home.cLabel}>SCANS</Text>
            <Text style={home.cVal}>{formatNum(scansToday, 0)}/{formatNum(MAX_SCANS_PER_DAY, 0)}</Text>
          </View>
          <View style={home.counter}>
            <Text style={home.cLabel}>TODAY IP</Text>
            <Text style={home.cVal}>{formatNum(todayIP, 0)}/{formatNum(MAX_SCANS_PER_DAY * POINTS_PER_SCAN, 0)}</Text>
          </View>
          <View style={home.counter}>
            <Text style={home.cLabel}>RP TODAY</Text>
            <Text style={home.cVal}>{formatNum(todayRPEarned, 1)}/{maxRPToday}</Text>
          </View>
        </View>

        {/* Monthly RP bar logic: unspent impact points contribute to the visual progress */}
        <View style={home.monthCard}>
          <View style={home.monthHeader}>
            <Text style={home.monthLbl}>MONTHLY RP</Text>
            <Text style={home.monthVal}>{formatNum(rpClaimedThisMonth, 0)}/{formatNum(MAX_RP_PER_MONTH, 0)}</Text>
          </View>
          <View style={home.barBg}>
            <View style={[home.barFill, { width: `${Math.min(((rpClaimedThisMonth + (impactPoints / POINTS_PER_RP)) / MAX_RP_PER_MONTH) * 100, 100)}%` as any }]} />
          </View>
        </View>

        <View style={{ flex: 1 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: "#F7FAFF" },
});

const home = StyleSheet.create({
  wrap: { flexGrow: 1, backgroundColor: "#F7FAFF", paddingHorizontal: 18, paddingTop: Platform.OS === "android" ? 18 : 6, paddingBottom: 120 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  kicker: { color: "#16A34A", fontWeight: "900", letterSpacing: 5, fontSize: 11, marginBottom: 6, userSelect: "none" } as any,
  hello: { color: "#0B1220", fontWeight: "800", fontSize: 26, letterSpacing: -1, userSelect: "none" } as any,
  dropWrap: { width: 48, height: 48, borderRadius: 18, backgroundColor: "#EEF3F8", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#EAF0F6", ...shadow({ color: "#0B1220", opacity: 0.06, radius: 12, offsetY: 8, elevation: 3 }) },
  bigCard: { marginTop: 18, backgroundColor: "#22C55E", borderRadius: 56, padding: 22, paddingTop: 26, overflow: "hidden", ...shadow({ color: "#22C55E", opacity: 0.18, radius: 24, offsetY: 18, elevation: 8 }) },
  glowA: { position: "absolute", right: -80, top: -90, width: 260, height: 260, borderRadius: 130, backgroundColor: "rgba(255,255,255,0.14)" },
  glowB: { position: "absolute", left: -70, bottom: -90, width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(255,255,255,0.10)" },
  shareBtn: { position: "absolute", left: 22, top: 22, width: 48, height: 48, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  bigLabel: { alignSelf: "center", color: "rgba(255,255,255,0.92)", fontWeight: "900", letterSpacing: 3, fontSize: 12, marginTop: 12, userSelect: "none" } as any,
  bigValue: { alignSelf: "center", color: "#fff", fontWeight: "900", fontSize: 64, marginTop: 10, userSelect: "none" } as any,
  todayPill: { alignSelf: "center", marginTop: 10, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.18)" },
  todayTxt: { color: "#fff", fontWeight: "900", letterSpacing: 1, userSelect: "none" } as any,
  statsRow: { flexDirection: "row", gap: 14, marginTop: 18 },
  smallStat: { flex: 1, backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 28, paddingVertical: 18, alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.10)" },
  smallLabel: { color: "rgba(255,255,255,0.86)", fontWeight: "900", letterSpacing: 2, fontSize: 11, userSelect: "none" } as any,
  smallValue: { marginTop: 8, color: "#fff", fontWeight: "900", fontSize: 22, userSelect: "none" } as any,
  walletCard: { marginTop: 14, backgroundColor: "#fff", borderRadius: 34, padding: 18, flexDirection: "row", alignItems: "center", gap: 14, borderWidth: 1, borderColor: "#EEF2F6", ...shadow({ color: "#0B1220", opacity: 0.06, radius: 16, offsetY: 10, elevation: 3 }) },
  walletIcon: { width: 52, height: 52, borderRadius: 20, backgroundColor: "rgba(245,158,11,0.16)", alignItems: "center", justifyContent: "center" },
  walletLabel: { color: "#94A3B8", fontWeight: "900", letterSpacing: 3, fontSize: 12, userSelect: "none" } as any,
  walletValue: { color: "#0B1220", fontWeight: "900", fontSize: 28, userSelect: "none" } as any,
  walletRp: { color: "#F59E0B", fontWeight: "900", fontSize: 14, letterSpacing: 2, userSelect: "none" } as any,
  bagIcon: { width: 44, height: 44, borderRadius: 18, backgroundColor: "#F3F6FB", alignItems: "center", justifyContent: "center" },
  countersRow: { marginTop: 12, flexDirection: "row", gap: 10 },
  counter: { flex: 1, backgroundColor: "#fff", borderRadius: 20, padding: 12, alignItems: "center", borderWidth: 1, borderColor: "#EEF2F6" },
  cLabel: { color: "#94A3B8", fontWeight: "900", letterSpacing: 1, fontSize: 10, userSelect: "none" } as any,
  cVal: { marginTop: 4, color: "#0B1220", fontWeight: "900", fontSize: 16, userSelect: "none" } as any,
  monthCard: { marginTop: 10, backgroundColor: "#fff", borderRadius: 22, padding: 14, borderWidth: 1, borderColor: "#EEF2F6" },
  monthHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  monthLbl: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 10, userSelect: "none" } as any,
  monthVal: { color: "#0B1220", fontWeight: "900", userSelect: "none" } as any,
  barBg: { height: 10, borderRadius: 5, backgroundColor: "#F1F5F9", overflow: "hidden" },
  barFill: { height: 10, borderRadius: 5, backgroundColor: "#22C55E" },
  badge: {
    position: "absolute", top: -4, right: -4,
    minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: "#EF4444", alignItems: "center", justifyContent: "center",
    paddingHorizontal: 3, borderWidth: 2, borderColor: "#F7FAFF",
  },
  badgeTxt: { color: "#fff", fontSize: 9, fontWeight: "900" },
});
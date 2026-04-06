import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { FacultyStackParamList } from "../../navigation/FacultyStack";
import { fetchStudentActivity } from "../../services/data";
import type { ScanLog } from "../../types/types";
import { getScanDate, getScanImpactPoints, getScanRewardPoints } from "../../services/activity";
import { shadow } from "../../utils/shadow";

type Props = NativeStackScreenProps<FacultyStackParamList, "FacultyStudentDetail">;

function formatDateTime(value?: string) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function groupMonthlyBars(logs: ScanLog[]) {
  const buckets = new Map<string, { label: string; rp: number; scans: number }>();

  logs.forEach((log) => {
    const date = getScanDate(log);
    if (!date) return;
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const label = date.toLocaleDateString("en-IN", { month: "short" }).toUpperCase();
    const current = buckets.get(key) || { label, rp: 0, scans: 0 };
    current.rp += getScanRewardPoints(log);
    current.scans += 1;
    buckets.set(key, current);
  });

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([, value]) => value);
}

export default function FacultyStudentDetailScreen({ navigation, route }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activity, setActivity] = useState<Awaited<ReturnType<typeof fetchStudentActivity>> | null>(null);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const result = await fetchStudentActivity(route.params.studentId);
        if (!mounted) return;
        if (!result) {
          setError("Student details are unavailable or you do not have access.");
          setActivity(null);
          return;
        }
        setActivity(result);
      } catch (nextError: any) {
        if (!mounted) return;
        console.error("Failed to load faculty student detail", nextError);
        setError(nextError?.message || "Unable to load student details.");
        setActivity(null);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [route.params.studentId]);

  const monthlyBars = useMemo(() => groupMonthlyBars(activity?.logs || []), [activity?.logs]);
  const maxMonthlyRp = Math.max(1, ...monthlyBars.map((bucket) => bucket.rp));
  const latestLogs = (activity?.logs || []).slice(0, 8);
  const profile = activity?.profile;

  return (
    <SafeAreaView style={s.page}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <Pressable style={s.backBtn} onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={18} color="#0F172A" />
          </Pressable>
          <View style={s.headerCopy}>
            <Text style={s.headerTitle}>Student Summary</Text>
            <Text style={s.headerSub}>Faculty read-only view</Text>
          </View>
        </View>

        {loading ? (
          <View style={s.stateCard}>
            <ActivityIndicator size="large" color="#16A34A" />
            <Text style={s.stateText}>Loading student detail...</Text>
          </View>
        ) : error || !profile ? (
          <View style={s.errorCard}>
            <Text style={s.errorTitle}>Access denied</Text>
            <Text style={s.errorText}>{error || "Student details are unavailable."}</Text>
          </View>
        ) : (
          <>
            <View style={s.hero}>
              <Text style={s.kicker}>READ ONLY</Text>
              <Text style={s.studentName}>{profile.full_name || profile.name || "Student"}</Text>
              <Text style={s.studentMeta}>{profile.email || "No email"}</Text>
              <Text style={s.studentMeta}>
                {profile.rollNo || "No roll number"} | {profile.dept || "No department"} | Year {profile.year || "-"}
              </Text>
              <Text style={s.studentMeta}>
                Mentor: {profile.mentorName || "Not assigned"} | {profile.mentorEmail || "No mentor email"}
              </Text>
            </View>

            <View style={s.statsGrid}>
              <Metric label="CURRENT RP" value={String(activity?.metrics.walletRP || 0)} />
              <Metric label="TOTAL SCANS" value={String(profile.totalScans || activity?.logs.length || 0)} />
              <Metric label="MONTH IMPACT" value={String(activity?.metrics.currentMonthImpactPoints || 0)} />
              <Metric label="TODAY IMPACT" value={String(activity?.metrics.todayImpactPoints || 0)} />
              <Metric label="STREAK" value={String(activity?.metrics.streakDays || 0)} />
              <Metric label="LAST ACTIVE" value={formatDateTime(profile.lastActiveAt || profile.lastSeen)} />
            </View>

            <View style={s.sectionCard}>
              <Text style={s.sectionTitle}>Profile status</Text>
              <View style={s.detailGrid}>
                <ReadOnlyRow label="Status" value={profile.status || "unknown"} />
                <ReadOnlyRow label="Presence" value={profile.presenceStatus || "unknown"} />
                <ReadOnlyRow label="Account" value={profile.isDisabled ? "Disabled" : "Enabled"} />
                <ReadOnlyRow label="Mentor email" value={profile.mentorEmail || "Not assigned"} />
              </View>
            </View>

            <View style={s.sectionCard}>
              <Text style={s.sectionTitle}>Monthly RP trend</Text>
              {monthlyBars.length === 0 ? (
                <Text style={s.emptyText}>No RP activity recorded yet.</Text>
              ) : (
                <View style={s.chartRow}>
                  {monthlyBars.map((bucket) => (
                    <View key={`${bucket.label}-${bucket.scans}`} style={s.barWrap}>
                      <View style={s.barTrack}>
                        <View style={[s.barFill, { height: `${Math.max(10, (bucket.rp / maxMonthlyRp) * 100)}%` as any }]} />
                      </View>
                      <Text style={s.barValue}>{bucket.rp}</Text>
                      <Text style={s.barLabel}>{bucket.label}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View style={s.sectionCard}>
              <Text style={s.sectionTitle}>Recent RP and scan activity</Text>
              {latestLogs.length === 0 ? (
                <Text style={s.emptyText}>No barcode scan history available.</Text>
              ) : (
                latestLogs.map((log) => {
                  const scanDate = getScanDate(log);
                  const title = log.product_name || log.itemName || log.barcode || "Scan";
                  const subtitle = `${log.binName || log.binId || "Unknown bin"} | ${scanDate ? formatDateTime(scanDate.toISOString()) : "Unknown time"}`;
                  const rpEarned = getScanRewardPoints(log);
                  const ipEarned = getScanImpactPoints(log);

                  return (
                    <View key={log.id} style={s.logRow}>
                      <View style={s.logDot} />
                      <View style={s.logCopy}>
                        <Text style={s.logTitle}>{title}</Text>
                        <Text style={s.logSubtitle}>{subtitle}</Text>
                      </View>
                      <View style={s.logBadge}>
                        <Text style={s.logBadgeText}>+{ipEarned} IP / +{rpEarned} RP</Text>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.metricCard}>
      <Text style={s.metricLabel}>{label}</Text>
      <Text style={s.metricValue}>{value}</Text>
    </View>
  );
}

function ReadOnlyRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.readOnlyRow}>
      <Text style={s.readOnlyLabel}>{label}</Text>
      <Text style={s.readOnlyValue}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F3F7FB" },
  content: {
    paddingHorizontal: 18,
    paddingTop: Platform.OS === "android" ? 18 : 6,
    paddingBottom: 40,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5EDF5",
  },
  headerCopy: { flex: 1 },
  headerTitle: { color: "#0F172A", fontSize: 20, fontWeight: "900" } as any,
  headerSub: { marginTop: 2, color: "#64748B", fontSize: 12, fontWeight: "700" } as any,
  hero: {
    marginTop: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 20,
    borderWidth: 1,
    borderColor: "#E5EDF5",
    ...shadow({ color: "#0F172A", opacity: 0.05, radius: 10, offsetY: 6, elevation: 3 }),
  },
  kicker: { color: "#16A34A", fontSize: 11, fontWeight: "900", letterSpacing: 2 } as any,
  studentName: { marginTop: 10, color: "#0F172A", fontSize: 28, fontWeight: "900" } as any,
  studentMeta: { marginTop: 6, color: "#475569", fontSize: 13, fontWeight: "700", lineHeight: 20 } as any,
  statsGrid: { marginTop: 14, flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metricCard: {
    width: Platform.OS === "web" ? "31%" : "47%",
    minWidth: 130,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E5EDF5",
  },
  metricLabel: { color: "#64748B", fontSize: 10, fontWeight: "900", letterSpacing: 1.2 } as any,
  metricValue: { marginTop: 8, color: "#0F172A", fontSize: 16, fontWeight: "900" } as any,
  sectionCard: {
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E5EDF5",
  },
  sectionTitle: { color: "#0F172A", fontSize: 16, fontWeight: "900" } as any,
  detailGrid: { marginTop: 14, gap: 10 },
  readOnlyRow: {
    backgroundColor: "#F8FBFE",
    borderRadius: 18,
    padding: 12,
  },
  readOnlyLabel: { color: "#64748B", fontSize: 10, fontWeight: "900", letterSpacing: 1.2 } as any,
  readOnlyValue: { marginTop: 6, color: "#0F172A", fontSize: 14, fontWeight: "800" } as any,
  chartRow: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 10,
  },
  barWrap: { flex: 1, alignItems: "center", gap: 8 },
  barTrack: {
    width: "100%",
    height: 160,
    backgroundColor: "#EAF2F8",
    borderRadius: 18,
    justifyContent: "flex-end",
    overflow: "hidden",
    padding: 8,
  },
  barFill: {
    width: "100%",
    backgroundColor: "#22C55E",
    borderRadius: 12,
    minHeight: 10,
  },
  barValue: { color: "#0F172A", fontSize: 12, fontWeight: "900" } as any,
  barLabel: { color: "#64748B", fontSize: 11, fontWeight: "800" } as any,
  logRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#F8FBFE",
    borderRadius: 18,
    padding: 12,
  },
  logDot: { width: 10, height: 10, borderRadius: 999, backgroundColor: "#22C55E" },
  logCopy: { flex: 1 },
  logTitle: { color: "#0F172A", fontSize: 14, fontWeight: "900" } as any,
  logSubtitle: { marginTop: 4, color: "#64748B", fontSize: 12, fontWeight: "700", lineHeight: 18 } as any,
  logBadge: {
    backgroundColor: "#DCFCE7",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  logBadgeText: { color: "#166534", fontSize: 11, fontWeight: "900" } as any,
  emptyText: { marginTop: 14, color: "#64748B", fontSize: 13, fontWeight: "700" } as any,
  stateCard: {
    marginTop: 18,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 26,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5EDF5",
    gap: 12,
  },
  stateText: { color: "#64748B", fontSize: 14, fontWeight: "800" } as any,
  errorCard: {
    marginTop: 18,
    backgroundColor: "#FEF2F2",
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  errorTitle: { color: "#991B1B", fontSize: 15, fontWeight: "900" } as any,
  errorText: { marginTop: 6, color: "#B91C1C", fontSize: 13, lineHeight: 20, fontWeight: "700" } as any,
});

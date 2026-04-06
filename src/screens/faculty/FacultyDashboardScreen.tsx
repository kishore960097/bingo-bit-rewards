import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp } from "../../context/AppContext";
import { fetchFacultyStudents } from "../../services/data";
import type { FacultyStudentSummary } from "../../types/types";
import type { FacultyStackParamList } from "../../navigation/FacultyStack";
import { shadow } from "../../utils/shadow";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

const FILTER_ALL = "ALL";

type FacultyNav = NativeStackNavigationProp<FacultyStackParamList, "FacultyDashboard">;

function formatLastActive(value: string) {
  if (!value) return "No recent activity";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No recent activity";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function FacultyDashboardScreen() {
  const nav = useNavigation<FacultyNav>();
  const { profile, signOut } = useApp();
  const [students, setStudents] = useState<FacultyStudentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState(FILTER_ALL);
  const [yearFilter, setYearFilter] = useState(FILTER_ALL);
  const [statusFilter, setStatusFilter] = useState(FILTER_ALL);

  const loadMentees = async (isRefresh = false) => {
    const facultyEmail = String(profile?.email || "").trim().toLowerCase();
    if (!facultyEmail) {
      setStudents([]);
      setError("Faculty email is missing from the linked profile.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");
      const results = await fetchFacultyStudents(facultyEmail);
      setStudents(results);
    } catch (nextError: any) {
      console.error("Failed to load faculty mentees", nextError);
      setError(nextError?.message || "Unable to load mentees right now.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadMentees();
  }, [profile?.email]);

  const departmentOptions = useMemo(() => {
    return [FILTER_ALL].concat(
      Array.from(new Set(students.map((student) => student.department).filter(Boolean))).sort()
    );
  }, [students]);

  const yearOptions = useMemo(() => {
    return [FILTER_ALL].concat(
      Array.from(new Set(students.map((student) => String(student.year || "")).filter(Boolean))).sort()
    );
  }, [students]);

  const filteredStudents = useMemo(() => {
    const searchValue = search.trim().toLowerCase();
    return students.filter((student) => {
      const haystack = [
        student.name,
        student.email,
        student.rollNo,
        student.department,
      ]
        .join(" ")
        .toLowerCase();

      return (
        (!searchValue || haystack.includes(searchValue)) &&
        (deptFilter === FILTER_ALL || student.department === deptFilter) &&
        (yearFilter === FILTER_ALL || String(student.year) === yearFilter) &&
        (statusFilter === FILTER_ALL || (statusFilter === "active" ? student.isActive : !student.isActive))
      );
    });
  }, [deptFilter, search, statusFilter, students, yearFilter]);

  const totalMentees = students.length;
  const activeMentees = students.filter((student) => student.isActive).length;
  const inactiveMentees = Math.max(0, totalMentees - activeMentees);

  return (
    <SafeAreaView style={s.page}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.hero}>
          <View style={s.heroTop}>
            <View style={s.heroIdentity}>
              <Text style={s.kicker}>FACULTY READ ONLY</Text>
              <Text style={s.heroName}>{profile?.full_name || profile?.name || "Faculty"}</Text>
              <Text style={s.heroEmail}>{profile?.email || "No linked email"}</Text>
            </View>
            <Pressable style={s.signOutBtn} onPress={signOut}>
              <Feather name="log-out" size={18} color="#0F172A" />
            </Pressable>
          </View>

          <Text style={s.heroNote}>
            View access is limited to students whose mentor email matches your faculty account.
          </Text>
        </View>

        <View style={s.statsRow}>
          <SummaryCard label="TOTAL MENTEES" value={totalMentees} accent="#0F172A" />
          <SummaryCard label="ACTIVE" value={activeMentees} accent="#15803D" />
          <SummaryCard label="INACTIVE" value={inactiveMentees} accent="#B45309" />
        </View>

        <View style={s.toolbar}>
          <View style={s.searchWrap}>
            <Feather name="search" size={18} color="#64748B" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search by name, email, roll number"
              placeholderTextColor="#94A3B8"
              style={s.searchInput}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <Pressable style={s.refreshBtn} onPress={() => loadMentees(true)} disabled={refreshing}>
            {refreshing ? (
              <ActivityIndicator size="small" color="#0F172A" />
            ) : (
              <Feather name="refresh-cw" size={18} color="#0F172A" />
            )}
          </Pressable>
        </View>

        <View style={s.filtersWrap}>
          <FilterChipRow
            label="Department"
            options={departmentOptions}
            value={deptFilter}
            onChange={setDeptFilter}
          />
          <FilterChipRow label="Year" options={yearOptions} value={yearFilter} onChange={setYearFilter} />
          <FilterChipRow
            label="Status"
            options={[FILTER_ALL, "active", "inactive"]}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        </View>

        {loading ? (
          <View style={s.stateCard}>
            <ActivityIndicator size="large" color="#16A34A" />
            <Text style={s.stateText}>Loading assigned mentees...</Text>
          </View>
        ) : error ? (
          <View style={s.errorCard}>
            <Text style={s.errorTitle}>Unable to load mentees</Text>
            <Text style={s.errorText}>{error}</Text>
          </View>
        ) : filteredStudents.length === 0 ? (
          <View style={s.stateCard}>
            <Feather name="users" size={38} color="#94A3B8" />
            <Text style={s.stateText}>
              {students.length === 0 ? "No mentees assigned" : "No mentees match the current filters"}
            </Text>
          </View>
        ) : (
          <View style={s.listWrap}>
            {filteredStudents.map((student) => (
              <Pressable
                key={student.id}
                style={s.studentCard}
                onPress={() => nav.navigate("FacultyStudentDetail", { studentId: student.id })}
              >
                <View style={s.studentHead}>
                  <View>
                    <Text style={s.studentName}>{student.name}</Text>
                    <Text style={s.studentMeta}>{student.email}</Text>
                  </View>
                  <View style={[s.statusPill, student.isActive ? s.statusPillActive : s.statusPillInactive]}>
                    <Text style={[s.statusText, student.isActive ? s.statusTextActive : s.statusTextInactive]}>
                      {student.isActive ? "ACTIVE" : "INACTIVE"}
                    </Text>
                  </View>
                </View>

                <View style={s.grid}>
                  <MetaCell label="ROLL NO" value={student.rollNo || "NA"} />
                  <MetaCell label="DEPARTMENT" value={student.department || "NA"} />
                  <MetaCell label="YEAR" value={student.year ? `Year ${student.year}` : "NA"} />
                  <MetaCell label="CURRENT RP" value={String(student.currentRP)} />
                  <MetaCell label="TOTAL SCANS" value={String(student.totalScans)} />
                  <MetaCell label="LAST ACTIVE" value={formatLastActive(student.lastActiveAt)} />
                </View>

                <View style={s.cardFooter}>
                  <Text style={s.footerNote}>
                    Presence: {student.presenceStatus || "unknown"} | Month impact: {student.monthImpact}
                  </Text>
                  <Feather name="chevron-right" size={18} color="#94A3B8" />
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryCard({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <View style={s.summaryCard}>
      <Text style={s.summaryLabel}>{label}</Text>
      <Text style={[s.summaryValue, { color: accent }]}>{value}</Text>
    </View>
  );
}

function MetaCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.metaCell}>
      <Text style={s.metaLabel}>{label}</Text>
      <Text style={s.metaValue}>{value}</Text>
    </View>
  );
}

function FilterChipRow({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (nextValue: string) => void;
}) {
  return (
    <View style={s.filterRow}>
      <Text style={s.filterLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterScroll}>
        {options.map((option) => {
          const selected = option === value;
          return (
            <Pressable
              key={`${label}-${option}`}
              style={[s.filterChip, selected && s.filterChipActive]}
              onPress={() => onChange(option)}
            >
              <Text style={[s.filterChipText, selected && s.filterChipTextActive]}>
                {option === FILTER_ALL ? "All" : option}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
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
  hero: {
    backgroundColor: "#0F172A",
    borderRadius: 30,
    padding: 20,
    ...shadow({ color: "#0F172A", opacity: 0.16, radius: 16, offsetY: 8, elevation: 6 }),
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  heroIdentity: { flex: 1 },
  kicker: { color: "#86EFAC", fontSize: 11, fontWeight: "900", letterSpacing: 2 } as any,
  heroName: { marginTop: 10, color: "#FFFFFF", fontSize: 28, fontWeight: "900" } as any,
  heroEmail: { marginTop: 6, color: "#CBD5E1", fontSize: 14, fontWeight: "700" } as any,
  heroNote: { marginTop: 14, color: "#E2E8F0", fontSize: 13, lineHeight: 20, fontWeight: "600" } as any,
  signOutBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    flexWrap: "wrap",
  },
  summaryCard: {
    flexGrow: 1,
    minWidth: 100,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5EDF5",
  },
  summaryLabel: { color: "#64748B", fontSize: 11, fontWeight: "900", letterSpacing: 1.4 } as any,
  summaryValue: { marginTop: 8, fontSize: 24, fontWeight: "900" } as any,
  toolbar: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    paddingHorizontal: 14,
    minHeight: 54,
    borderWidth: 1,
    borderColor: "#E5EDF5",
  },
  searchInput: {
    flex: 1,
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "700",
    outlineStyle: "none",
  } as any,
  refreshBtn: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  filtersWrap: {
    marginTop: 14,
    gap: 10,
  },
  filterRow: { gap: 8 },
  filterLabel: { color: "#475569", fontSize: 12, fontWeight: "900", letterSpacing: 1.2 } as any,
  filterScroll: { gap: 8, paddingRight: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D9E4EF",
  },
  filterChipActive: {
    backgroundColor: "#0F172A",
    borderColor: "#0F172A",
  },
  filterChipText: { color: "#334155", fontWeight: "800", fontSize: 12 } as any,
  filterChipTextActive: { color: "#FFFFFF" },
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
  listWrap: { marginTop: 18, gap: 12 },
  studentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E5EDF5",
    ...shadow({ color: "#0F172A", opacity: 0.05, radius: 10, offsetY: 6, elevation: 3 }),
  },
  studentHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  studentName: { color: "#0F172A", fontSize: 18, fontWeight: "900" } as any,
  studentMeta: { marginTop: 4, color: "#64748B", fontSize: 13, fontWeight: "700" } as any,
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  statusPillActive: { backgroundColor: "#DCFCE7" },
  statusPillInactive: { backgroundColor: "#FEF3C7" },
  statusText: { fontSize: 11, fontWeight: "900", letterSpacing: 1.2 } as any,
  statusTextActive: { color: "#166534" },
  statusTextInactive: { color: "#92400E" },
  grid: {
    marginTop: 16,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metaCell: {
    width: Platform.OS === "web" ? "31%" : "47%",
    minWidth: 120,
    backgroundColor: "#F8FBFE",
    borderRadius: 18,
    padding: 12,
  },
  metaLabel: { color: "#64748B", fontSize: 10, fontWeight: "900", letterSpacing: 1.2 } as any,
  metaValue: { marginTop: 7, color: "#0F172A", fontSize: 14, fontWeight: "800" } as any,
  cardFooter: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  footerNote: { flex: 1, color: "#64748B", fontSize: 12, fontWeight: "700" } as any,
});

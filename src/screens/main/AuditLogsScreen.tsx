// src/screens/main/AuditLogsScreen.tsx
import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp, ScanLog } from "../../context/AppContext";
import LogDetailModal from "../../components/LogDetailModal";

type PickerMode = "none" | "calendar" | "month" | "year";
const WEEK = ["S", "M", "T", "W", "T", "F", "S"];
const MONTH_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function daysInMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); }

export default function AuditLogsScreen() {
  const nav = useNavigation<any>();
  const { logs } = useApp();

  const [selected, setSelected] = useState(() => new Date());
  const [viewDate, setViewDate] = useState(() => new Date());
  const [pickerMode, setPickerMode] = useState<PickerMode>("none");
  const [detailLog, setDetailLog] = useState<ScanLog | null>(null);

  const selectedKey = useMemo(() => ymd(selected), [selected]);

  const dayLogs = useMemo(() => {
    return logs.filter((l: any) => {
      const d = new Date(l.created_at);
      return ymd(d) === selectedKey;
    });
  }, [logs, selectedKey]);

  const totalImpact = useMemo(
    () => dayLogs.reduce((sum: number, l: any) => sum + (Number(l.rp_earned) || 0), 0),
    [dayLogs]
  );

  const shiftDate = (days: number) => {
    const d = new Date(selected);
    d.setDate(d.getDate() + days);
    setSelected(d);
    setViewDate(d);
  };

  const grid = useMemo(() => {
    const first = startOfMonth(viewDate);
    const firstDow = first.getDay();
    const totalDays = daysInMonth(viewDate);
    const cells: Array<{ type: "empty" } | { type: "day"; date: Date }> = [];
    for (let i = 0; i < firstDow; i++) cells.push({ type: "empty" });
    for (let day = 1; day <= totalDays; day++)
      cells.push({ type: "day", date: new Date(viewDate.getFullYear(), viewDate.getMonth(), day) });
    while (cells.length % 7 !== 0) cells.push({ type: "empty" });
    return cells;
  }, [viewDate]);

  const scanDays = useMemo(() => {
    const s = new Set<string>();
    for (const l of logs) {
      if ((l as any).created_at) s.add(ymd(new Date((l as any).created_at)));
    }
    return s;
  }, [logs]);

  const monthYearStr = pickerMode !== "none"
    ? `${MONTH_SHORT[viewDate.getMonth()]} ${viewDate.getFullYear()}`
    : selected.toLocaleDateString("en-US", { month: "short", year: "numeric" }).toUpperCase();
  const dayStr = pickerMode !== "none" ? viewDate.getDate() : selected.getDate();
  const shortDate = selected.toLocaleDateString("en-US", { day: "numeric", month: "short" }).toUpperCase();

  const handleTitlePress = () => {
    if (pickerMode === "none") setPickerMode("calendar");
    else if (pickerMode === "calendar") setPickerMode("month");
    else if (pickerMode === "month") setPickerMode("year");
    else setPickerMode("none");
  };

  return (
    <View style={s.page}>
      {/* Header */}
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => nav.goBack()}>
          <Feather name="arrow-left" size={18} color="#0B1220" />
        </Pressable>

        <View style={s.dateWrap}>
          {pickerMode === "none" && (
            <Pressable onPress={() => shiftDate(-1)} style={s.flipBtn}>
              <Feather name="chevron-left" size={24} color="#0B1220" />
            </Pressable>
          )}

          <Pressable onPress={handleTitlePress} style={s.dateCenter}>
            <Text style={s.headerMonth}>{monthYearStr}</Text>
            <Text style={s.headerDay}>Day: {dayStr} 🗓</Text>
          </Pressable>

          {pickerMode === "none" && (
            <Pressable onPress={() => shiftDate(1)} style={s.flipBtn}>
              <Feather name="chevron-right" size={24} color="#0B1220" />
            </Pressable>
          )}
        </View>

        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>

        {/* PICKER - YEAR */}
        {pickerMode === "year" && (
          <View style={s.pickerBox}>
            <View style={s.yearRow}>
              {[viewDate.getFullYear() - 2, viewDate.getFullYear() - 1, viewDate.getFullYear()].map(y => (
                <Pressable key={y} style={[s.btnPill, viewDate.getFullYear() === y && s.btnOn]} onPress={() => {
                  setViewDate(new Date(y, viewDate.getMonth(), viewDate.getDate()));
                  setPickerMode("month");
                }}>
                  <Text style={[s.btnTxt, viewDate.getFullYear() === y && s.btnTxtOn]}>{y}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* PICKER - MONTH */}
        {pickerMode === "month" && (
          <View style={s.pickerBox}>
            <View style={s.monthGrid}>
              {MONTH_SHORT.map((m, idx) => (
                <Pressable key={m} style={[s.monthBtn, viewDate.getMonth() === idx && s.btnOn]} onPress={() => {
                  setViewDate(new Date(viewDate.getFullYear(), idx, viewDate.getDate()));
                  setPickerMode("calendar");
                }}>
                  <Text style={[s.btnTxt, viewDate.getMonth() === idx && s.btnTxtOn]}>{m}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* PICKER - CALENDAR GRID */}
        {pickerMode === "calendar" && (
          <View style={s.pickerBox}>
            <View style={s.weekRow}>
              {WEEK.map((w, i) => <Text key={`wk-${i}`} style={s.weekTxt}>{w}</Text>)}
            </View>
            <View style={s.dayGrid}>
              {grid.map((cell, i) => {
                if (cell.type === "empty") return <View key={`emp-${i}`} style={s.cell} />;
                const isSel = ymd(cell.date) === ymd(selected);
                const hasScan = scanDays.has(ymd(cell.date));
                return (
                  <Pressable key={`day-${i}`} style={s.cell} onPress={() => {
                    setSelected(cell.date);
                    setViewDate(cell.date);
                    setPickerMode("none");
                  }}>
                    <View style={[s.dayPill, isSel && s.dayPillOn]}>
                      <Text style={[s.dayTxt, isSel && s.dayTxtOn]}>{cell.date.getDate()}</Text>
                    </View>
                    {hasScan && !isSel && <View style={s.scanDot} />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Logs section */}
        <View style={s.logsHeadRow}>
          <Text style={s.logsHead}>LOGS FOR {shortDate}</Text>
          <Text style={s.logsCount}>{dayLogs.length} ENTRIES</Text>
        </View>

        {dayLogs.length > 0 && (
          <View style={s.totalCard}>
            <Text style={s.totalLbl}>TOTAL IMPACT</Text>
            <Text style={s.totalVal}>{totalImpact} pts</Text>
          </View>
        )}

        {dayLogs.length === 0 ? (
          <View style={s.emptyBox}>
            <Feather name="inbox" size={40} color="#E2E8F0" />
            <Text style={s.emptyTxt}>NO ACTIVITY ON THIS DAY</Text>
          </View>
        ) : (
          dayLogs.map((l: any) => (
            <Pressable key={`log-${l.id}`} onPress={() => setDetailLog(l)}>
              <View style={s.logCard}>
                <View style={s.logTop}>
                  <View style={s.logDot} />
                  <Text style={s.logCode}>{l.product_name || l.barcode}</Text>
                  <View style={{ flex: 1 }} />
                  <Text style={s.logTime}>{new Date(l.created_at).toTimeString().slice(0, 5)}</Text>
                </View>
                <View style={s.logMetaRow}>
                  <View style={s.metaChip}><Text style={s.metaTxt}>+{l.rp_earned} pts</Text></View>
                  <View style={s.metaChip}><Text style={s.metaTxt}>barcode: {l.barcode}</Text></View>
                </View>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>

      <LogDetailModal visible={!!detailLog} log={detailLog} onClose={() => setDetailLog(null)} />
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8FAFC" },

  header: {
    paddingTop: Platform.OS === "android" ? 44 : 56,
    paddingHorizontal: 18, paddingBottom: 14,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#EEF2F6",
  },
  backBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  dateWrap: { flexDirection: "row", alignItems: "center", justifyContent: "center", flex: 1 },
  flipBtn: { padding: 8, marginHorizontal: 12 },
  dateCenter: { alignItems: "center", justifyContent: "center" },
  headerMonth: { color: "#22C55E", fontWeight: "900", letterSpacing: 2, fontSize: 10, userSelect: "none" } as any,
  headerDay: { marginTop: 2, fontSize: 18, fontWeight: "900", color: "#0B1220", userSelect: "none" } as any,

  // Pickers
  pickerBox: { backgroundColor: "#fff", borderRadius: 28, padding: 24, borderWidth: 1, borderColor: "#EEF2F6", marginBottom: 16 },

  // Year
  yearRow: { flexDirection: "row", gap: 12, justifyContent: "space-between" },
  btnPill: { flex: 1, height: 48, backgroundColor: "#F8FAFC", borderRadius: 16, alignItems: "center", justifyContent: "center" },

  // Month
  monthGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 10 },
  monthBtn: { width: "31%", height: 40, backgroundColor: "#F8FAFC", borderRadius: 12, alignItems: "center", justifyContent: "center" },

  // Shared Active states
  btnOn: { backgroundColor: "#22C55E" },
  btnTxt: { fontWeight: "900", color: "#0B1220", fontSize: 12 },
  btnTxtOn: { color: "#fff" },

  // Grid
  weekRow: { flexDirection: "row", justifyContent: "space-around" },
  weekTxt: { width: 34, textAlign: "center", color: "#CBD5E1", fontWeight: "900", fontSize: 11 },
  dayGrid: { marginTop: 16, flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%` as any, height: 44, alignItems: "center", justifyContent: "center" },
  dayPill: { width: 36, height: 36, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  dayPillOn: { backgroundColor: "#22C55E" },
  dayTxt: { fontWeight: "900", color: "#0B1220", fontSize: 14 },
  dayTxtOn: { color: "#fff" },
  scanDot: { marginTop: 2, width: 4, height: 4, borderRadius: 2, backgroundColor: "#22C55E" },

  // Events
  sectionHead: { marginTop: 18, color: "#94A3B8", fontWeight: "900", letterSpacing: 3, fontSize: 11 },
  eventCard: {
    marginTop: 10, backgroundColor: "#0B1220", borderRadius: 24, padding: 16,
  },
  eventPill: { alignSelf: "flex-start", backgroundColor: "rgba(34,197,94,0.2)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  eventPillTxt: { color: "#22C55E", fontWeight: "900", letterSpacing: 1, fontSize: 11 },
  eventTitle: { marginTop: 10, color: "#fff", fontWeight: "900", fontSize: 16 },
  eventMeta: { marginTop: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  eventRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  eventLoc: { color: "#94A3B8", fontWeight: "800", fontSize: 13 },
  eventTime: { color: "#94A3B8", fontWeight: "900", fontSize: 13 },

  // Logs
  logsHeadRow: { marginTop: 18, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  logsHead: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 11 },
  logsCount: { color: "#CBD5E1", fontWeight: "900", letterSpacing: 2, fontSize: 11 },

  totalCard: { marginTop: 10, backgroundColor: "#fff", borderRadius: 18, padding: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1, borderColor: "#EEF2F6" },
  totalLbl: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 11 },
  totalVal: { color: "#0B1220", fontWeight: "900" },

  emptyBox: { marginTop: 12, backgroundColor: "#fff", borderRadius: 28, padding: 28, alignItems: "center", borderWidth: 1, borderColor: "#EEF2F6" },
  emptyTxt: { marginTop: 10, color: "#CBD5E1", fontWeight: "900", letterSpacing: 2, fontSize: 12 },

  logCard: { marginTop: 10, backgroundColor: "#fff", borderRadius: 20, padding: 14, borderWidth: 1, borderColor: "#EEF2F6" },
  logTop: { flexDirection: "row", alignItems: "center" },
  logDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#22C55E", marginRight: 10 },
  logCode: { fontWeight: "900", color: "#0B1220" },
  logTime: { fontWeight: "900", color: "#94A3B8", fontSize: 12 },
  logMetaRow: { marginTop: 8, flexDirection: "row", gap: 8 },
  metaChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: "#F1F5F9" },
  metaTxt: { fontWeight: "900", color: "#0B1220", fontSize: 12 },
});
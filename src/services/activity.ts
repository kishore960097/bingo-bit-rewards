import { ScanLog } from "../types/types";

export const DISPLAY_BINS = ["Bin A", "Bin B", "Bin C", "Bin D", "Bin E"] as const;
export const REWARD_POINTS_PER_SCAN = 1;
export const IMPACT_POINTS_PER_SCAN = 10;
const CAMPUS_TIMEZONE_OFFSET_MINUTES = 330;

function cleanBinValue(value: string) {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function getCampusShiftedDate(value: Date | number = new Date()) {
  const date = typeof value === "number" ? new Date(value) : value;
  return new Date(date.getTime() + CAMPUS_TIMEZONE_OFFSET_MINUTES * 60 * 1000);
}

function getDirectBinMap() {
  return {
    A: "Bin A",
    B: "Bin B",
    C: "Bin C",
    D: "Bin D",
    E: "Bin E",
    "1": "Bin A",
    "2": "Bin B",
    "3": "Bin C",
    "4": "Bin D",
    "5": "Bin E",
    "01": "Bin A",
    "02": "Bin B",
    "03": "Bin C",
    "04": "Bin D",
    "05": "Bin E",
    "001": "Bin A",
    "002": "Bin B",
    "003": "Bin C",
    "004": "Bin D",
    "005": "Bin E",
    BINA: "Bin A",
    BINB: "Bin B",
    BINC: "Bin C",
    BIND: "Bin D",
    BINE: "Bin E",
    BINA1: "Bin A",
    BINB1: "Bin B",
    BINC1: "Bin C",
    BIND1: "Bin D",
    BINE1: "Bin E",
    BIN001: "Bin A",
    BIN002: "Bin B",
    BIN003: "Bin C",
    BIN004: "Bin D",
    BIN005: "Bin E",
    CAMPUSBINA: "Bin A",
    CAMPUSBINB: "Bin B",
    CAMPUSBINC: "Bin C",
    CAMPUSBIND: "Bin D",
    CAMPUSBINE: "Bin E",
    BITBINA: "Bin A",
    BITBINB: "Bin B",
    BITBINC: "Bin C",
    BITBIND: "Bin D",
    BITBINE: "Bin E",
    BITBINA1: "Bin A",
    BITBINB1: "Bin B",
    BITBINC1: "Bin C",
    BITBIND1: "Bin D",
    BITBINE1: "Bin E",
    BITBINX4R: "Bin A",
    BITBINM7K: "Bin B",
    BITBINQ2J: "Bin C",
    BITBINW9P: "Bin D",
    BITBINZ6T: "Bin E",
  } as const;
}

export function normalizeBinLabel(value?: string | null) {
  const raw = String(value || "").trim();
  if (!raw) return "Unknown Bin";

  const cleaned = cleanBinValue(raw);
  const directMap = getDirectBinMap();
  if (cleaned in directMap) return directMap[cleaned as keyof typeof directMap];

  const letterMatch = cleaned.match(/(?:CAMPUS|BIT)?BIN([ABCDE])(?:0*1)?$/);
  if (letterMatch?.[1]) return `Bin ${letterMatch[1]}`;

  const numericMatch = cleaned.match(/(?:CAMPUS|BIT)?BIN0*([1-5])$/);
  if (numericMatch?.[1]) {
    return DISPLAY_BINS[Number(numericMatch[1]) - 1];
  }

  return raw;
}

export function getScanDate(log: ScanLog): Date | null {
  const raw =
    log.scannedAt ||
    log.createdAt ||
    log.created_at ||
    (typeof log.scanTimestamp === "number" ? new Date(log.scanTimestamp).toISOString() : log.scanTimestamp) ||
    (typeof log.at === "number" ? new Date(log.at).toISOString() : log.at) ||
    log.date ||
    "";

  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isSuccessfulScanLog(log: ScanLog) {
  const impact = getScanImpactPoints(log);
  const rp = getScanRewardPoints(log);
  const barcode = String(log.barcode || "").trim();
  const bin = normalizeBinLabel((log as any).binLabel || log.binName || log.binId || "");
  return impact > 0 || rp > 0 || (!!barcode && bin !== "Unknown Bin");
}

export function getScanRewardPoints(log: ScanLog) {
  if (!String(log.barcode || "").trim() && !String(log.id || "").trim()) return 0;
  return REWARD_POINTS_PER_SCAN;
}

export function getScanImpactPoints(log: ScanLog) {
  if (!String(log.barcode || "").trim() && !String(log.id || "").trim()) return 0;
  return IMPACT_POINTS_PER_SCAN;
}

export function toDayKey(date: Date) {
  const shifted = getCampusShiftedDate(date);
  return [
    shifted.getUTCFullYear(),
    pad2(shifted.getUTCMonth() + 1),
    pad2(shifted.getUTCDate()),
  ].join("-");
}

export function getTodayKey() {
  return toDayKey(new Date());
}

export function sortLogsByLatest(logs: ScanLog[]) {
  return [...logs].sort((a, b) => {
    const aMs = getScanDate(a)?.getTime() || 0;
    const bMs = getScanDate(b)?.getTime() || 0;
    return bMs - aMs;
  });
}

export function filterLogsByDay(logs: ScanLog[], dayKey: string) {
  return sortLogsByLatest(
    logs.filter((log) => {
      const date = getScanDate(log);
      return !!date && toDayKey(date) === dayKey;
    })
  );
}

export function getImpactPointsForLogs(logs: ScanLog[]) {
  return logs.reduce((sum, log) => sum + getScanImpactPoints(log), 0);
}

export function getRewardPointsForLogs(logs: ScanLog[]) {
  return logs.reduce((sum, log) => sum + getScanRewardPoints(log), 0);
}

export function getRpEarnedForLogs(logs: ScanLog[]) {
  return getRewardPointsForLogs(logs);
}

export function getCo2SavedForLogs(logs: ScanLog[]) {
  return logs.reduce((sum, log) => {
    const explicit = Number(log.co2Saved ?? 0);
    if (Number.isFinite(explicit) && explicit > 0) return sum + explicit;
    const earnedImpact = getScanImpactPoints(log);
    return sum + (earnedImpact > 0 ? 0.12 : 0);
  }, 0);
}

export function getItemsLogCount(logs: ScanLog[]) {
  return logs.filter(isSuccessfulScanLog).length;
}

export function getTodayImpactPoints(logs: ScanLog[]) {
  return getImpactPointsForLogs(filterLogsByDay(logs, getTodayKey()));
}

export function getTodayScanCount(logs: ScanLog[]) {
  return filterLogsByDay(logs, getTodayKey()).length;
}

export function getTodayRpEarned(logs: ScanLog[]) {
  return getRewardPointsForLogs(filterLogsByDay(logs, getTodayKey()));
}

export function getTodayBinUsage(logs: ScanLog[]) {
  const counts = new Map<string, number>();
  DISPLAY_BINS.forEach((label) => counts.set(label, 0));

  filterLogsByDay(logs, getTodayKey()).forEach((log) => {
    if (!isSuccessfulScanLog(log)) return;
    const label = normalizeBinLabel((log as any).binLabel || log.binName || log.binId || "");
    if (!counts.has(label)) return;
    const current = counts.get(label) || 0;
    counts.set(label, current + 1);
  });

  return DISPLAY_BINS.map((label) => ({
    label,
    count: Math.min(counts.get(label) || 0, 2),
    limit: 2,
    isFull: (counts.get(label) || 0) >= 2,
  }));
}

export function getTodayBinUsageFromProfile(profile: any, logs: ScanLog[] = []) {
  const counts = new Map<string, number>();
  DISPLAY_BINS.forEach((label) => counts.set(label, 0));

  const profileCounts = profile?.bin_scan_counts && typeof profile.bin_scan_counts === 'object'
    ? profile.bin_scan_counts
    : {};

  Object.entries(profileCounts).forEach(([rawLabel, rawCount]) => {
    const label = normalizeBinLabel(rawLabel);
    if (!counts.has(label)) return;
    counts.set(label, Math.max(counts.get(label) || 0, Number(rawCount || 0) || 0));
  });

  getTodayBinUsage(logs).forEach((bin) => {
    counts.set(bin.label, Math.max(counts.get(bin.label) || 0, bin.count));
  });

  return DISPLAY_BINS.map((label) => ({
    label,
    count: counts.get(label) || 0,
    limit: 2,
    isFull: (counts.get(label) || 0) >= 2,
  }));
}

export function getDayStreak(logs: ScanLog[]) {
  const dayKeys = new Set<string>();
  logs.forEach((log) => {
    const date = getScanDate(log);
    if (date) dayKeys.add(toDayKey(date));
  });

  if (!dayKeys.size) return 0;

  let streak = 0;
  const cursor = new Date();

  while (true) {
    const key = toDayKey(cursor);
    if (!dayKeys.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

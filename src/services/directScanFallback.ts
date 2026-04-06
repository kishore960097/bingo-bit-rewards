import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { IMPACT_POINTS_PER_SCAN, REWARD_POINTS_PER_SCAN, normalizeBinLabel } from "./activity";
import { isStudentAccessWindowClosed } from "./system";

const IP_PER_SCAN = IMPACT_POINTS_PER_SCAN;
const RP_PER_SCAN = REWARD_POINTS_PER_SCAN;
const MAX_SCANS_PER_DAY = 6;
const MAX_SCANS_PER_BIN = 2;
const CO2_SAVED_PER_SCAN = 0.12;
const CANONICAL_BINS = new Set(["Bin A", "Bin B", "Bin C", "Bin D", "Bin E"]);

type DirectScanInput = {
  uid: string;
  email: string;
  binId: string;
  manualBinId: string;
  barcodeId: string;
  name?: string;
  brand?: string;
  category?: string;
  packSize?: string;
  mrp?: string;
  expDate?: string;
  recycleTip?: string;
  notes?: string;
};

function normalizeDynamicBinId(value: string) {
  const raw = String(value || "").trim();
  const normalized = raw
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/^qr:/, "")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/^bin-?/, "")
    .replace(/^bitbin-?/, "")
    .replace(/^campusbin-?/, "");

  const map: Record<string, string> = {
    "1": "Bin A",
    "01": "Bin A",
    "001": "Bin A",
    a: "Bin A",
    bina: "Bin A",
    x4r: "Bin A",
    "2": "Bin B",
    "02": "Bin B",
    "002": "Bin B",
    b: "Bin B",
    binb: "Bin B",
    m7k: "Bin B",
    "3": "Bin C",
    "03": "Bin C",
    "003": "Bin C",
    c: "Bin C",
    binc: "Bin C",
    q2j: "Bin C",
    "4": "Bin D",
    "04": "Bin D",
    "004": "Bin D",
    d: "Bin D",
    bind: "Bin D",
    w9p: "Bin D",
    "5": "Bin E",
    "05": "Bin E",
    "005": "Bin E",
    e: "Bin E",
    bine: "Bin E",
    z6t: "Bin E",
  };

  const compact = normalized.replace(/-/g, "");
  return map[normalized] || map[compact] || normalizeBinLabel(raw || "bin-default");
}

function normalizeBarcodeId(value: string) {
  return String(value || "")
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .replace(/\s+/g, "")
    .toUpperCase();
}

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function getCampusShiftedDate(value: Date | number = new Date()) {
  const date = typeof value === "number" ? new Date(value) : value;
  return new Date(date.getTime() + 330 * 60 * 1000);
}

function getDayKey(value: Date | number = new Date()) {
  const shifted = getCampusShiftedDate(value);
  return [
    shifted.getUTCFullYear(),
    pad2(shifted.getUTCMonth() + 1),
    pad2(shifted.getUTCDate()),
  ].join("-");
}

function getMonthKey(value: string | Date | number = new Date()) {
  if (typeof value === "string") return value.slice(0, 7);
  return getDayKey(value).slice(0, 7);
}

function shiftDayKey(dayKey: string, deltaDays: number) {
  const [year, month, day] = String(dayKey || "")
    .split("-")
    .map((part) => Number(part || 0));
  if (!year || !month || !day) return "";
  const shifted = new Date(Date.UTC(year, month - 1, day));
  shifted.setUTCDate(shifted.getUTCDate() + deltaDays);
  return [
    shifted.getUTCFullYear(),
    pad2(shifted.getUTCMonth() + 1),
    pad2(shifted.getUTCDate()),
  ].join("-");
}

function getAllowedScanDate(value: any) {
  if (!value) return "";
  if (typeof value?.toDate === "function") {
    const date = value.toDate();
    return Number.isNaN(date.getTime()) ? "" : getDayKey(date);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : getDayKey(parsed);
}

function getTimestampMs(value: any) {
  if (!value) return 0;
  if (typeof value?.toMillis === "function") return value.toMillis();
  if (typeof value?.toDate === "function") return value.toDate().getTime();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

function getStreakDays(dayKeys: Set<string>, today: string) {
  let streak = 0;
  let cursor = today;
  while (cursor && dayKeys.has(cursor)) {
    streak += 1;
    cursor = shiftDayKey(cursor, -1);
  }
  return streak;
}

function getUsageDocId(dayKey: string, binLabel: string) {
  return `${dayKey}_${String(binLabel || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")}`;
}

export async function addScanDirectFallback(input: DirectScanInput) {
  const uid = String(input.uid || "").trim();
  const email = String(input.email || "").trim().toLowerCase();
  const rawBinId = String(input.binId || "").trim();
  const rawManualBinId = String(input.manualBinId || "").trim();
  const barcodeId = normalizeBarcodeId(input.barcodeId);

  if (!uid || !email) throw new Error("AUTH_REQUIRED");
  if (!barcodeId) throw new Error("EMPTY_SCAN");
  console.log("RAW SCAN:", rawBinId);
  const binId = normalizeDynamicBinId(rawBinId || "bin-default");
  const manualBinId = normalizeDynamicBinId(rawManualBinId || rawBinId || "bin-default");
  console.log("NORMALIZED:", manualBinId);
  console.log("FINAL BIN:", binId);
  if (!binId || !manualBinId) throw new Error("SCAN_TRANSACTION_FAILED");
  if (binId !== manualBinId) throw new Error("R1");

  const today = getDayKey();
  const currentMonth = getMonthKey(today);
  const canonicalBinLabel = normalizeDynamicBinId(binId || "bin-default");
  const safeBinLabel = CANONICAL_BINS.has(canonicalBinLabel) ? canonicalBinLabel : "Bin A";
  const safeBinDocId = `bin-${String(safeBinLabel || "Bin A").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  const scanDocRef = doc(db, "scans", barcodeId);
  const binRef = doc(db, "bins", safeBinDocId);
  const [studentSnap, userSnap, maintenanceSnap, binSnap] = await Promise.all([
    getDoc(doc(db, "students", uid)),
    getDoc(doc(db, "users", uid)),
    getDoc(doc(db, "system", "maintenance")),
    getDoc(binRef),
  ]);

  if (!binSnap.exists()) {
    console.log("Bin not found, creating fallback");
    await setDoc(binRef, {
      id: safeBinDocId,
      scans: 0,
      createdAt: Date.now(),
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }

  const maintenance = maintenanceSnap.data() || {};
  const maintenanceStartMs = getTimestampMs(maintenance.maintenanceStartAt);
  const maintenanceEndMs = getTimestampMs(maintenance.maintenanceEndAt);
  const nowMs = Date.now();
  const maintenanceActive =
    maintenance.maintenanceManualEnabled === true ||
    (
      maintenance.maintenanceScheduleEnabled === true &&
      maintenanceStartMs > 0 &&
      maintenanceEndMs > maintenanceStartMs &&
      nowMs >= maintenanceStartMs &&
      nowMs < maintenanceEndMs
    );
  if (maintenanceActive) throw new Error("MAINTENANCE_ACTIVE");
  if (isStudentAccessWindowClosed(nowMs)) throw new Error("STUDENT_ACCESS_WINDOW_CLOSED");

  if (!studentSnap.exists()) {
    await setDoc(doc(db, "students", uid), {
      id: uid,
      authUid: uid,
      email,
      campusEmail: email,
      fullName: String(input.name || email.split("@")[0] || "Student").trim(),
      name: String(input.name || email.split("@")[0] || "Student").trim(),
      role: "student",
      accountStatus: "active",
      status: "active",
      isDisabled: false,
      current_month: currentMonth,
      totalScans: 0,
      totalItemsLogged: 0,
      scansToday: 0,
      streakDays: 0,
      impact_points: 0,
      impactPoints: 0,
      monthImpact: 0,
      total_impact_points: 0,
      totalImpactPoints: 0,
      monthly_rp_earned: 0,
      monthlyRpEarned: 0,
      daily_scan_count: 0,
      last_scan_date: "",
      bin_scan_counts: {},
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }

  const student = studentSnap.exists() ? (studentSnap.data() || {}) : {};
  const user = userSnap.exists() ? (userSnap.data() || {}) : {};
  const studentStatus = String(student.accountStatus || student.status || "active").toLowerCase();
  if (studentStatus !== "active" || student.isDisabled === true) {
    throw new Error("ACCOUNT_INACTIVE");
  }

  const scansRef = collection(db, "scans");
  const [studentScansByStudentId, studentScansByUserId] = await Promise.all([
    getDocs(query(scansRef, where("studentId", "==", uid), limit(200))),
    getDocs(query(scansRef, where("userId", "==", uid), limit(200))),
  ]);

  const scanMap = new Map<string, any>();
  studentScansByStudentId.forEach((docSnap) => scanMap.set(docSnap.id, docSnap.data()));
  studentScansByUserId.forEach((docSnap) => scanMap.set(docSnap.id, docSnap.data()));

  const existingScans = Array.from(scanMap.values()).map((scan) => {
    const date = String(scan.date || getAllowedScanDate(scan.scannedAt || scan.timestamp || scan.createdAt) || "");
    return {
      barcodeId: normalizeBarcodeId(String(scan.barcodeId || scan.barcode || "")),
      date,
      binLabel: normalizeBinLabel(String(scan.binLabel || scan.binName || scan.binId || "")),
    };
  });

  if (existingScans.some((scan) => scan.barcodeId === barcodeId)) {
    console.log("Duplicate barcode detected");
    return { ok: false as const, reason: "BARCODE_ALREADY_USED" };
  }

  const todayScans = existingScans.filter((scan) => scan.date === today);
  const todayBinCount = todayScans.filter((scan) => scan.binLabel === safeBinLabel).length;
  if (todayBinCount >= MAX_SCANS_PER_BIN) throw new Error("R4");
  if (todayScans.length >= MAX_SCANS_PER_DAY) throw new Error("R5");

  const monthScans = existingScans.filter((scan) => scan.date.startsWith(currentMonth));
  const currentMonthScanRp = monthScans.length * RP_PER_SCAN;
  const currentMonthIp = monthScans.length * IP_PER_SCAN;
  const earnedRp = RP_PER_SCAN;
  const currentWalletRp = Math.max(
    Number(
      student.walletRP ??
        student.walletRp ??
        student.reward_points ??
        student.rewardPoints ??
        student.rp ??
        0
    ) || 0,
    Number((user.rp ?? user.walletRP ?? user.walletRp ?? 0)) || 0
  );
  const scanPayload = {
    userId: uid,
    binId: safeBinDocId,
    points: RP_PER_SCAN,
    code: barcodeId,
    barcode: barcodeId,
    barcodeId,
    studentId: uid,
    scannedBy: uid,
    scannedAt: serverTimestamp(),
    timestamp: serverTimestamp(),
    date: today,
    currentMonth,
    binName: safeBinLabel,
    binLabel: safeBinLabel,
    ipEarned: IP_PER_SCAN,
    rpEarned: earnedRp,
    product_name: String(input.name || `Item ${barcodeId.slice(-4)}`).trim(),
    brand: String(input.brand || "Unknown").trim(),
    category: String(input.category || "").trim(),
    packSize: String(input.packSize || "").trim(),
    mrp: String(input.mrp || "").trim(),
    expiryDate: String(input.expDate || "").trim(),
    recycleTip: String(input.recycleTip || "").trim(),
    notes: String(input.notes || "").trim(),
    co2Saved: CO2_SAVED_PER_SCAN,
  };
  const studentRef = doc(db, "students", uid);
  const usageRef = doc(db, "students", uid, "dailyBinUsage", getUsageDocId(today, safeBinLabel));

  try {
    const transactionResult = await runTransaction(db, async (transaction) => {
      const [scanSnapTx, studentSnapTx, usageSnapTx] = await Promise.all([
        transaction.get(scanDocRef),
        transaction.get(studentRef),
        transaction.get(usageRef),
      ]);

      if (scanSnapTx.exists()) {
        throw new Error("BARCODE_ALREADY_USED");
      }
      const liveStudent = studentSnapTx.exists() ? (studentSnapTx.data() || {}) : {};
      const liveStatus = String(liveStudent.accountStatus || liveStudent.status || "active").toLowerCase();
      if (liveStatus !== "active" || liveStudent.isDisabled === true) {
        throw new Error("ACCOUNT_INACTIVE");
      }

      const baseBinCount = Math.max(
        Number(usageSnapTx.exists() ? usageSnapTx.data()?.count : 0) || 0,
        todayBinCount
      );
      if (baseBinCount >= MAX_SCANS_PER_BIN) {
        throw new Error("R4");
      }

      const currentDailyScanCount = Number(
        liveStudent.daily_scan_count ??
          liveStudent.scansToday ??
          todayScans.length
      ) || 0;
      if (currentDailyScanCount >= MAX_SCANS_PER_DAY) {
        throw new Error("R5");
      }

      const sameMonth = String(liveStudent.current_month || "") === currentMonth;
      const currentMonthRpEarned = sameMonth
        ? Number(liveStudent.monthly_rp_earned ?? liveStudent.monthlyRpEarned ?? currentMonthScanRp) || 0
        : 0;
      const currentMonthImpact = sameMonth
        ? Number(liveStudent.monthImpact ?? liveStudent.impact_points ?? liveStudent.impactPoints ?? currentMonthIp) || 0
        : 0;
      const currentTotalScans = Number(liveStudent.totalScans ?? existingScans.length) || 0;
      const currentTotalItemsLogged = Number(liveStudent.totalItemsLogged ?? currentTotalScans) || 0;
      const currentTotalCo2Saved = Number(liveStudent.totalCo2Saved ?? 0) || 0;
      const existingBinCounts =
        liveStudent.bin_scan_counts && typeof liveStudent.bin_scan_counts === "object"
          ? liveStudent.bin_scan_counts
          : {};
      const nextBinScanCounts: Record<string, number> = {
        ...existingBinCounts,
        [safeBinLabel]: baseBinCount + 1,
      };
      const previousLastScanDate = String(liveStudent.last_scan_date || liveStudent.lastScanDate || "").trim();
      const nextStreakDays =
        previousLastScanDate === today
          ? Number(liveStudent.streakDays || 0) || 1
          : previousLastScanDate === shiftDayKey(today, -1)
            ? (Number(liveStudent.streakDays || 0) || 0) + 1
            : 1;
      const nextRewardPoints = Math.max(
        currentWalletRp,
        Number(
          liveStudent.walletRP ??
            liveStudent.walletRp ??
            liveStudent.reward_points ??
            liveStudent.rewardPoints ??
            liveStudent.rp ??
            0
        ) || 0
      ) + earnedRp;
      const nextDailyScanCount = currentDailyScanCount + 1;
      const nextMonthlyRpEarned = currentMonthRpEarned + earnedRp;
      const nextMonthImpact = currentMonthImpact + IP_PER_SCAN;
      const nextTotalScans = currentTotalScans + 1;
      const nextTotalItemsLogged = currentTotalItemsLogged + 1;
      const nextTotalCo2Saved = currentTotalCo2Saved + CO2_SAVED_PER_SCAN;
      const nextTotalImpactPoints = nextTotalScans * IP_PER_SCAN;

      transaction.set(scanDocRef, scanPayload);
      transaction.set(
        usageRef,
        {
          date: today,
          binId: safeBinDocId,
          binLabel: safeBinLabel,
          count: baseBinCount + 1,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      transaction.set(
        studentRef,
        {
          reward_points: nextRewardPoints,
          rewardPoints: nextRewardPoints,
          walletRP: nextRewardPoints,
          walletRp: nextRewardPoints,
          impact_points: nextMonthImpact,
          impactPoints: nextMonthImpact,
          monthImpact: nextMonthImpact,
          total_impact_points: nextTotalImpactPoints,
          totalImpactPoints: nextTotalImpactPoints,
          monthly_rp_earned: nextMonthlyRpEarned,
          monthlyRpEarned: nextMonthlyRpEarned,
          daily_scan_count: nextDailyScanCount,
          scansToday: nextDailyScanCount,
          streakDays: nextStreakDays,
          current_month: currentMonth,
          last_scan_date: today,
          lastScanDate: today,
          bin_scan_counts: nextBinScanCounts,
          totalScans: nextTotalScans,
          totalItemsLogged: nextTotalItemsLogged,
          totalCo2Saved: nextTotalCo2Saved,
          lastActiveAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastSeen: serverTimestamp(),
        },
        { merge: true }
      );

      return {
        nextRewardPoints,
        nextDailyScanCount,
      };
    });

    return {
      ok: true as const,
      binName: safeBinLabel,
      earnedIp: IP_PER_SCAN,
      earnedRp,
      rewardPoints: transactionResult.nextRewardPoints,
      dailyScanCount: transactionResult.nextDailyScanCount,
      scansRemaining: Math.max(0, MAX_SCANS_PER_DAY - transactionResult.nextDailyScanCount),
    };
  } catch (error: any) {
    const code = String(error?.code || "").toLowerCase();
    const message = String(error?.message || "");
    const normalizedMessage = message.toLowerCase();
    if (message.includes("BARCODE_ALREADY_USED")) {
      return { ok: false as const, reason: "BARCODE_ALREADY_USED" };
    }
    if (message.includes("R4")) {
      throw new Error("R4");
    }
    if (message.includes("R5")) {
      throw new Error("R5");
    }
    if (normalizedMessage.includes("permission-denied") || normalizedMessage.includes("missing or insufficient permissions")) {
      throw new Error("SCAN_TRANSACTION_FAILED");
    }
    if (code.includes("already-exists")) {
      return { ok: false as const, reason: "BARCODE_ALREADY_USED" };
    }
    throw error;
  }

}

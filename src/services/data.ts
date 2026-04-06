import { db } from "./firebase";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { FacultyStudentSummary, Profile, ScanLog } from "../types/types";
import {
  getDayStreak,
  getTodayImpactPoints,
  getTodayRpEarned,
  getTodayScanCount,
  getScanDate,
  getImpactPointsForLogs,
  isSuccessfulScanLog,
  normalizeBinLabel,
  sortLogsByLatest,
  toDayKey,
  getCo2SavedForLogs,
  getItemsLogCount,
  getRewardPointsForLogs,
  getTodayBinUsage,
  IMPACT_POINTS_PER_SCAN,
  REWARD_POINTS_PER_SCAN,
} from "./activity";
import { normalizeEmail, normalizeRole } from "./authHelpers";

function normalizeRollNo(value: any) {
  const normalized = String(value || '').trim().toUpperCase();
  return normalized === 'TEMP' ? '' : normalized;
}

function getMonthKey(value: Date) {
  return toDayKey(value).slice(0, 7);
}

function toIsoDate(value: any) {
  if (!value) return "";
  if (typeof value?.toDate === "function") {
    try {
      return value.toDate().toISOString();
    } catch {
      return "";
    }
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString();
}

export function mapStudentScanRecord(uid: string, id: string, raw: Record<string, any>): ScanLog {
  const scannedAt =
    raw.scannedAtLabel ||
    raw.timestamp?.toDate?.()?.toISOString() ||
    raw.scannedAt?.toDate?.()?.toISOString() ||
    raw.createdAt?.toDate?.()?.toISOString() ||
    raw.updatedAt?.toDate?.()?.toISOString() ||
    raw.createdAtIso ||
    raw.lastScanDate ||
    (raw.date ? `${raw.date}T00:00:00.000Z` : new Date().toISOString());

  return {
    id,
    userId: uid,
    studentId: raw.studentId || raw.userId || uid,
    barcode: raw.barcodeId || raw.barcode,
    source: raw.source || raw.sourceType || raw.scanSource || "camera",
    points: REWARD_POINTS_PER_SCAN,
    impact: IMPACT_POINTS_PER_SCAN,
    ipEarned: IMPACT_POINTS_PER_SCAN,
    rp_earned: REWARD_POINTS_PER_SCAN,
    rpEarned: REWARD_POINTS_PER_SCAN,
    scannedAt,
    createdAt: scannedAt,
    created_at: scannedAt,
    product_name: raw.product_name || raw.itemName || raw.name || raw.binName || raw.barcodeId || raw.barcode || "Scan",
    binId: raw.binId || "",
    binName: normalizeBinLabel(raw.binLabel || raw.binName || raw.binId || ""),
    binLabel: normalizeBinLabel(raw.binLabel || raw.binName || raw.binId || ""),
    date: raw.date || "",
    brand: raw.brand,
    category: raw.category || "",
    packSize: raw.packSize || raw.pack_size || "",
    mrp: raw.mrp || "",
    expiryDate: raw.expiryDate || raw.exp_date || "",
    recycleTip: raw.recycleTip || "",
    notes: raw.notes || "",
    co2Saved: Number(raw.co2Saved ?? raw.co2_saved ?? 0) || undefined,
    timestampMs: getScanDate({ createdAt: scannedAt, scannedAt } as ScanLog)?.getTime() || 0,
  };
}

export function buildStudentDashboardMetrics(logs: ScanLog[]) {
  const successfulLogs = sortLogsByLatest(logs.filter(isSuccessfulScanLog));
  const currentMonthKey = getMonthKey(new Date());
  const currentMonthLogs = successfulLogs.filter((log) => {
    const date = getScanDate(log);
    return !!date && getMonthKey(date) === currentMonthKey;
  });

  const currentMonthImpactPoints = getImpactPointsForLogs(currentMonthLogs);
  const rpEarnedThisMonth = getRewardPointsForLogs(currentMonthLogs);

  return {
    impactPoints: currentMonthImpactPoints,
    currentMonthImpactPoints,
    rpEarnedThisMonth,
    scansToday: getTodayScanCount(successfulLogs),
    todayImpactPoints: getTodayImpactPoints(successfulLogs),
    rpToday: getTodayRpEarned(successfulLogs),
    streakDays: getDayStreak(successfulLogs),
    totalCo2Saved: getCo2SavedForLogs(successfulLogs),
    totalItemsLogged: getItemsLogCount(successfulLogs),
    totalScans: successfulLogs.length,
    binUsage: getTodayBinUsage(successfulLogs),
    lastScanDate: successfulLogs.length ? (getScanDate(successfulLogs[0])?.toISOString().split("T")[0] || "") : "",
  };
}

/**
 * fetchStudentProfile
 * Reads student document and formats to Profile type.
 */
export const fetchStudentProfile = async (uid: string) => {
  const [userSnap, studentSnap] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    getDoc(doc(db, 'students', uid)),
  ]);
  
  if (userSnap.exists() || studentSnap.exists()) {
    const userData = userSnap.exists() ? (userSnap.data() || {}) : {};
    const studentData = studentSnap.exists() ? (studentSnap.data() || {}) : {};
    const identityData = {
      ...userData,
      ...studentData,
    };
    const studentWallet =
      Number(
        studentData.walletRP ??
        studentData.walletRp ??
        studentData.reward_points ??
        studentData.rewardPoints ??
        studentData.rp ??
        0
      ) || 0;
    const userWallet = Number(
      userData.rp ??
      userData.walletRP ??
      userData.walletRp ??
      userData.reward_points ??
      userData.rewardPoints ??
      0
    ) || 0;
    const resolvedWallet = Math.max(userWallet, studentWallet);
    const data: any = {
      ...userData,
      ...studentData,
      rp: resolvedWallet,
      walletRP: resolvedWallet,
      monthImpact: Number(studentData.monthImpact ?? userData.monthImpact ?? 0) || 0,
      daily_scan_count: Number(studentData.daily_scan_count ?? studentData.scansToday ?? userData.daily_scan_count ?? userData.scansToday ?? 0) || 0,
      streakDays: Number(studentData.streakDays ?? userData.streakDays ?? 0) || 0,
      totalScans: Number(studentData.totalScans ?? userData.totalScans ?? 0) || 0,
      totalItemsLogged: Number(studentData.totalItemsLogged ?? userData.totalItemsLogged ?? studentData.totalScans ?? userData.totalScans ?? 0) || 0,
      totalCo2Saved: Number(studentData.totalCo2Saved ?? userData.totalCo2Saved ?? 0) || 0,
      bin_scan_counts: studentData.bin_scan_counts && typeof studentData.bin_scan_counts === 'object'
        ? studentData.bin_scan_counts
        : (userData.bin_scan_counts && typeof userData.bin_scan_counts === 'object' ? userData.bin_scan_counts : {}),
    };
    const lastScanDate = String(data.last_scan_date || data.lastScanDate || '');
    const storedWallet = Math.max(
      Number(data.walletRP ?? 0) || 0,
      Number(data.rp ?? 0) || 0,
      studentWallet
    );

    return {
      profile: {
        id: uid,
        email: identityData.email || '',
        name: identityData.displayName || identityData.fullName || identityData.name || 'User',
        full_name: identityData.displayName || identityData.fullName || identityData.name || 'User',
        role: identityData.role || 'student',
        dept: identityData.dept || '',
        department: identityData.department || identityData.dept || '',
        batch: String(identityData.batch || '').trim(),
        year: identityData.year || 1,
        rollNo: normalizeRollNo(identityData.rollNo),
        roll_no: normalizeRollNo(identityData.rollNo),
        mentorName: String(identityData.mentorName || '').trim(),
        mentorEmail: normalizeEmail(identityData.mentorEmail),
        mentorEmailNormalized: normalizeEmail(identityData.mentorEmailNormalized || identityData.mentorEmail),
        accountStatus: data.accountStatus || data.status || 'active',
        status: data.accountStatus || data.status || 'active',
        isDisabled: data.isDisabled === true || String(data.accountStatus || data.status || '').toLowerCase() === 'inactive',
        sessionVersion: Number(data.sessionVersion || 1),
        forcePasswordChange: data.forcePasswordChange === true,
        color: data.color || '#0055cc',
        barcode: data.barcode || `BC2026${uid.substring(0,4).toUpperCase()}`,
        monthImpact: Number(data.monthImpact ?? data.currentMonthImpactPoints ?? 0) || 0,
        walletRp: storedWallet,
        bin_scan_counts: data.bin_scan_counts && typeof data.bin_scan_counts === 'object' ? data.bin_scan_counts : {},
        presenceStatus: data.presenceStatus || data.presenceState || 'offline',
        totalScans: Number(data.totalScans ?? 0) || 0,
        totalItemsLogged: Number(data.totalItemsLogged ?? data.totalScans ?? 0) || 0,
        totalCo2Saved: Number(data.totalCo2Saved ?? 0) || 0,
        lastSeen: toIsoDate(data.lastSeen),
        lastActiveAt: toIsoDate(data.lastActiveAt || data.lastSeen),
      } as Profile,
      metrics: {
        storedWallet,
        scansToday: Number(data.daily_scan_count ?? data.scansToday ?? 0) || 0,
        streakDays: Number(data.streakDays || 0),
        lastScanDate: lastScanDate || ''
      }
    };
  }
  return null;
};

/**
 * checkIsAdmin
 * Reads admins document to check node existence
 */
export const checkIsAdmin = async (uid: string): Promise<boolean> => {
  try {
    const userDocRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userDocRef);
    if (userSnap.exists() && normalizeRole(userSnap.data()?.role) === 'admin') {
      return true;
    }

    const adminDocRef = doc(db, 'admins', uid);
    const adminSnap = await getDoc(adminDocRef);
    if (adminSnap.exists()) {
      return true;
    }

    const studentDocRef = doc(db, 'students', uid);
    const studentSnap = await getDoc(studentDocRef);
    if (!studentSnap.exists()) {
      return false;
    }

    const role = String(studentSnap.data()?.role || '').toLowerCase();
    return role === 'admin';
  } catch {
    return false;
  }
};

export const checkIsFaculty = async (uid: string): Promise<boolean> => {
  try {
    const userDocRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userDocRef);
    if (!userSnap.exists()) {
      return false;
    }
    return normalizeRole(userSnap.data()?.role) === 'faculty';
  } catch {
    return false;
  }
};

/**
 * fetchStudentScans
 * Fetches all scans of a user ordered latest-first.
 */
export const fetchStudentScans = async (uid: string): Promise<ScanLog[]> => {
  const scansRef = collection(db, 'scans');
  const queryAttempts = [
    query(scansRef, where('studentId', '==', uid)),
    query(scansRef, where('userId', '==', uid)),
  ];
  const snapshots = await Promise.allSettled(queryAttempts.map((attempt) => getDocs(attempt)));
  const docMap = new Map<string, any>();
  snapshots.forEach((result) => {
    if (result.status !== "fulfilled") {
      console.error("fetchStudentScans query failed", result.reason);
      return;
    }
    result.value.forEach((docSnap: any) => {
      docMap.set(docSnap.id, docSnap);
    });
  });

  const freshLogs: ScanLog[] = [];

  docMap.forEach((snap: any) => {
    freshLogs.push(mapStudentScanRecord(uid, snap.id, snap.data()));
  });
  return sortLogsByLatest(freshLogs);
};

export async function fetchStudentActivity(uid: string) {
  const profileResult = await fetchStudentProfile(uid);
  if (!profileResult) return null;
  const logs = (await fetchStudentScans(uid)).filter(isSuccessfulScanLog);
  const metrics = {
    ...buildStudentDashboardMetrics(logs),
    walletRP: Number(profileResult.metrics.storedWallet || 0) || 0,
  };

  return {
    profile: {
      ...profileResult.profile,
      walletRp: Number(profileResult.metrics.storedWallet || 0) || 0,
      monthImpact: metrics.currentMonthImpactPoints,
      totalScans: metrics.totalScans,
      totalItemsLogged: metrics.totalItemsLogged,
      totalCo2Saved: metrics.totalCo2Saved,
    },
    metrics,
    logs,
  };
}

function mapFacultyStudentSummary(docSnap: any): FacultyStudentSummary {
  const data = docSnap.data() || {};
  const status = String(data.accountStatus || data.status || 'inactive').toLowerCase();
  const lastActiveAtRaw =
    data.lastActiveAt ||
    data.lastSeen ||
    data.lastLoginAt ||
    data.updatedAt ||
    data.presenceUpdatedAt ||
    '';
  const lastActiveAt =
    typeof lastActiveAtRaw?.toDate === 'function'
      ? lastActiveAtRaw.toDate().toISOString()
      : String(lastActiveAtRaw || '');

  return {
    id: docSnap.id,
    name: String(data.fullName || data.name || 'Student').trim() || 'Student',
    email: normalizeEmail(data.email || data.campusEmail),
    rollNo: normalizeRollNo(data.rollNo || data.roll_no || data.rollNumber),
    department: String(data.department || data.dept || '').trim(),
    batch: String(data.batch || '').trim(),
    year: Number(data.year || 0) || 0,
    mentorName: String(data.mentorName || '').trim(),
    mentorEmail: normalizeEmail(data.mentorEmail),
    currentRP: 0,
    totalScans: 0,
    status,
    isActive: status === 'active' && data.isDisabled !== true,
    presenceStatus: String(data.presenceStatus || data.presenceState || 'offline').trim() || 'offline',
    lastActiveAt,
    monthImpact: 0,
  };
}

export async function fetchFacultyStudents(facultyEmail: string) {
  const normalizedFacultyEmail = normalizeEmail(facultyEmail);
  if (!normalizedFacultyEmail) return [];

  const studentsRef = collection(db, 'students');
  const menteeQuery = query(
    studentsRef,
    where('mentorEmailNormalized', '==', normalizedFacultyEmail)
  );
  const snap = await getDocs(menteeQuery);
  const students = snap.docs.map(mapFacultyStudentSummary);
  const metricsByStudentId = new Map<string, ReturnType<typeof buildStudentDashboardMetrics>>();
  const walletByStudentId = new Map<string, number>();

  await Promise.all(
    students.map(async (student) => {
      const [logs, profile] = await Promise.all([
        fetchStudentScans(student.id),
        fetchStudentProfile(student.id),
      ]);
      metricsByStudentId.set(student.id, buildStudentDashboardMetrics(logs));
      walletByStudentId.set(student.id, Number(profile?.metrics.storedWallet || 0) || 0);
    })
  );

  return students
    .map((student) => {
      const metrics = metricsByStudentId.get(student.id);
      return {
        ...student,
        currentRP: walletByStudentId.get(student.id) || 0,
        totalScans: metrics?.totalScans || 0,
        monthImpact: metrics?.currentMonthImpactPoints || 0,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

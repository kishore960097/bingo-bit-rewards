"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runRpSync = exports.updateStudentProfile = exports.saveMaintenanceSettings = exports.recordAdminExportEvent = exports.sendBroadcastNotification = exports.bulkAdjustStudentRewardPoints = exports.adjustStudentRewardPoints = exports.setStudentAccountStatus = exports.updateStudentAccount = exports.createStudentAccount = exports.resetStudentPassword = exports.claimReward = exports.addScan = void 0;
const functions = require("firebase-functions/v2");
const admin = require("firebase-admin");
const validators_1 = require("./validators");
admin.initializeApp();
const db = admin.firestore();
const IP_PER_SCAN = 10;
const MAX_SCANS_PER_DAY = 6;
const MAX_SCANS_PER_BIN = 2;
const IP_TO_RP_RATE = 10;
const MAX_RP_PER_MONTH = 180;
const ALLOWED_DEPARTMENTS = [
    "CSE",
    "IT",
    "ECE",
    "EEE",
    "MECH",
    "CIVIL",
    "AI&DS",
    "AI&ML",
    "BT",
    "CT",
    "FD",
    "FT",
    "ISE",
    "CSBS",
    "CSD",
    "EIE",
    "BM",
    "AG",
];
const ALLOWED_STATUSES = ["active", "inactive"];
const CANONICAL_BINS = ["Bin A", "Bin B", "Bin C", "Bin D", "Bin E"];
const CAMPUS_TIMEZONE_OFFSET_MINUTES = 330;
function normalizeId(value) {
    return String(value || "").trim().toUpperCase();
}
function pad2(value) {
    return String(value).padStart(2, "0");
}
function getCampusShiftedDate(value = new Date()) {
    const date = typeof value === "number" ? new Date(value) : value;
    return new Date(date.getTime() + CAMPUS_TIMEZONE_OFFSET_MINUTES * 60 * 1000);
}
function getTodayString(value = new Date()) {
    const shifted = getCampusShiftedDate(value);
    return [
        shifted.getUTCFullYear(),
        pad2(shifted.getUTCMonth() + 1),
        pad2(shifted.getUTCDate()),
    ].join("-");
}
function getCurrentMonthString(value) {
    if (typeof value === "string")
        return String(value || "").slice(0, 7);
    return getTodayString(value).slice(0, 7);
}
function shiftDateString(dateKey, deltaDays) {
    const [year, month, day] = String(dateKey || "")
        .split("-")
        .map((part) => Number(part || 0));
    if (!year || !month || !day)
        return "";
    const shifted = new Date(Date.UTC(year, month - 1, day));
    shifted.setUTCDate(shifted.getUTCDate() + deltaDays);
    return [shifted.getUTCFullYear(), pad2(shifted.getUTCMonth() + 1), pad2(shifted.getUTCDate())].join("-");
}
function getYesterdayString(today) {
    return shiftDateString(today, -1);
}
function normalizeBarcodeId(value) {
    return String(value || "")
        .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, "")
        .trim()
        .replace(/\s+/g, "")
        .toUpperCase();
}
function parseTimeParts(value) {
    const match = String(value || "").trim().match(/^(\d{2}):(\d{2})$/);
    if (!match)
        return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (Number.isNaN(hours) || Number.isNaN(minutes) || hours > 23 || minutes > 59)
        return null;
    return { hours, minutes };
}
function getCampusTimestampMs(dateKey, timeKey) {
    const [year, month, day] = String(dateKey || "")
        .split("-")
        .map((part) => Number(part || 0));
    const time = parseTimeParts(timeKey);
    if (!year || !month || !day || !time)
        return null;
    return Date.UTC(year, month - 1, day, time.hours, time.minutes) - CAMPUS_TIMEZONE_OFFSET_MINUTES * 60 * 1000;
}
function getTimestampMs(value) {
    if (!value)
        return 0;
    if (typeof value?.toMillis === "function")
        return value.toMillis();
    if (typeof value?.toDate === "function")
        return value.toDate().getTime();
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}
function getCampusDateKeyFromMs(value) {
    const shifted = getCampusShiftedDate(value);
    return [
        shifted.getUTCFullYear(),
        pad2(shifted.getUTCMonth() + 1),
        pad2(shifted.getUTCDate()),
    ].join("-");
}
function getCampusTimeKeyFromMs(value) {
    const shifted = getCampusShiftedDate(value);
    return `${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`;
}
function getDateKeyFromTimestamp(value) {
    const timestampMs = getTimestampMs(value);
    if (!timestampMs)
        return "";
    return getTodayString(timestampMs);
}
function getDefaultBinName(binId) {
    return `Campus Bin ${binId}`;
}
function normalizeBinLabel(value) {
    const raw = String(value || "").trim();
    if (!raw)
        return "Unknown Bin";
    const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const directMap = {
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
    };
    if (directMap[cleaned])
        return directMap[cleaned];
    const letterMatch = cleaned.match(/(?:CAMPUS|BIT)?BIN([ABCDE])(?:0*1)?$/);
    if (letterMatch?.[1])
        return `Bin ${letterMatch[1]}`;
    const numericMatch = cleaned.match(/(?:CAMPUS|BIT)?BIN0*([1-5])$/);
    if (numericMatch?.[1])
        return CANONICAL_BINS[Number(numericMatch[1]) - 1];
    return raw;
}
function isCanonicalBinLabel(value) {
    return CANONICAL_BINS.includes(value);
}
function normalizeDept(value) {
    return String(value || "").trim().toUpperCase();
}
function normalizeYear(value) {
    return Number(String(value || "").replace(/[^0-9]/g, "")) || 1;
}
function asYearString(value) {
    return `y${normalizeYear(value)}`;
}
function normalizeStatus(value) {
    return String(value || "active").trim().toLowerCase();
}
function getAccountStatus(data) {
    return normalizeStatus(String(data?.accountStatus || data?.status || "active"));
}
function isRecordActive(data) {
    return getAccountStatus(data) === "active" && data?.isDisabled !== true;
}
function normalizeRollNo(value) {
    const normalized = String(value || "").trim().toUpperCase();
    return normalized === "TEMP" ? "" : normalized;
}
function normalizeEmail(value) {
    return String(value || "").trim().toLowerCase();
}
function normalizeMentorName(value) {
    return String(value || "").trim();
}
function isValidCampusEmail(email) {
    return /^[^\s@]+@bitsathy\.ac\.in$/i.test(String(email || "").trim());
}
function assertAllowedRequestAuth(auth) {
    if (!auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be logged in.");
    }
    const authEmail = normalizeEmail(String(auth.token.email || ""));
    if (!isValidCampusEmail(authEmail)) {
        throw new functions.https.HttpsError("permission-denied", "Only @bitsathy.ac.in email addresses are allowed.");
    }
    return auth;
}
async function assertUniqueStudentIdentity(email, rollNo, excludeUid = "") {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedRollNo = normalizeRollNo(rollNo);
    if (normalizedEmail) {
        const emailQueries = await Promise.all([
            db.collection("students").where("email", "==", normalizedEmail).limit(5).get(),
            db.collection("students").where("campusEmail", "==", normalizedEmail).limit(5).get(),
        ]);
        const emailMatches = emailQueries.flatMap((snapshot) => snapshot.docs);
        const duplicateEmail = emailMatches.find((docSnap) => docSnap.id !== excludeUid);
        if (duplicateEmail) {
            throw new functions.https.HttpsError("already-exists", "A student profile already exists for this email.");
        }
    }
    if (normalizedRollNo) {
        const rollQueries = await Promise.all([
            db.collection("students").where("rollNo", "==", normalizedRollNo).limit(5).get(),
            db.collection("students").where("roll_no", "==", normalizedRollNo).limit(5).get(),
            db.collection("students").where("rollNumber", "==", normalizedRollNo).limit(5).get(),
            db.collection("students").where("studentCode", "==", normalizedRollNo).limit(5).get(),
        ]);
        const rollMatches = rollQueries.flatMap((snapshot) => snapshot.docs);
        const duplicateRollNo = rollMatches.find((docSnap) => docSnap.id !== excludeUid);
        if (duplicateRollNo) {
            throw new functions.https.HttpsError("already-exists", "A student profile already exists for this roll number.");
        }
    }
}
function normalizeScanDoc(scanId, scan) {
    if (!scan)
        return null;
    const studentId = String(scan.studentId || scan.userId || "").trim();
    const userId = String(scan.userId || scan.studentId || "").trim();
    const barcodeId = normalizeBarcodeId(String(scan.barcodeId || scan.barcode || ""));
    const derivedDate = String(scan.date || getDateKeyFromTimestamp(scan.scannedAt || scan.timestamp || scan.createdAt) || "");
    const binLabel = normalizeBinLabel(String(scan.binLabel || scan.binName || scan.binId || ""));
    if (!studentId && !userId)
        return null;
    return {
        id: scanId,
        studentId,
        userId,
        barcodeId,
        date: derivedDate,
        binId: String(scan.binId || ""),
        binLabel,
        ipEarned: Math.max(0, Number(scan.ipEarned ?? scan.points ?? 0) || 0),
        rpEarned: Math.max(0, Number(scan.rpEarned ?? scan.rp_earned ?? 0) || 0),
        timestampMs: Math.max(getTimestampMs(scan.scannedAt), getTimestampMs(scan.timestamp), getTimestampMs(scan.createdAt), derivedDate ? getCampusTimestampMs(derivedDate, "00:00") || 0 : 0),
    };
}
function getTodayBinCounts(scans) {
    const counts = {};
    CANONICAL_BINS.forEach((label) => {
        counts[label] = 0;
    });
    scans.forEach((scan) => {
        if (!isCanonicalBinLabel(scan.binLabel))
            return;
        counts[scan.binLabel] = Number(counts[scan.binLabel] || 0) + 1;
    });
    return counts;
}
function getUniqueDayKeys(scans) {
    const dayKeys = new Set();
    scans.forEach((scan) => {
        if (scan.date)
            dayKeys.add(scan.date);
    });
    return dayKeys;
}
function getStreakDays(scans, today) {
    const dayKeys = getUniqueDayKeys(scans);
    if (!dayKeys.size)
        return 0;
    let streak = 0;
    let cursor = today;
    while (cursor && dayKeys.has(cursor)) {
        streak += 1;
        cursor = getYesterdayString(cursor);
    }
    return streak;
}
function parseMaintenanceConfig(data) {
    const maintenanceStartAtMs = getTimestampMs(data?.maintenanceStartAt) || getCampusTimestampMs(data?.scheduleDate, data?.startTime);
    const maintenanceEndAtMs = getTimestampMs(data?.maintenanceEndAt) || getCampusTimestampMs(data?.scheduleDate, data?.endTime);
    return {
        maintenanceManualEnabled: data?.maintenanceManualEnabled === true || data?.enabled === true,
        maintenanceScheduleEnabled: data?.maintenanceScheduleEnabled === true ||
            (data?.maintenanceScheduleEnabled !== false && !!maintenanceStartAtMs && !!maintenanceEndAtMs),
        maintenanceStartAtMs: maintenanceStartAtMs || null,
        maintenanceEndAtMs: maintenanceEndAtMs || null,
        maintenanceMessage: String(data?.maintenanceMessage || data?.message || "").trim(),
        rpFreezeEnabled: data?.rpFreezeEnabled === true || data?.rpFreeze === true,
        scheduleDate: String(data?.scheduleDate || "").trim() ||
            (maintenanceStartAtMs ? getCampusDateKeyFromMs(maintenanceStartAtMs) : ""),
        startTime: String(data?.startTime || "").trim() ||
            (maintenanceStartAtMs ? getCampusTimeKeyFromMs(maintenanceStartAtMs) : ""),
        endTime: String(data?.endTime || "").trim() ||
            (maintenanceEndAtMs ? getCampusTimeKeyFromMs(maintenanceEndAtMs) : ""),
    };
}
function resolveMaintenanceState(data, nowMs = Date.now()) {
    const config = parseMaintenanceConfig(data);
    if (config.maintenanceManualEnabled) {
        return {
            active: true,
            source: "manual",
            reason: config.maintenanceMessage || "System maintenance is active. Please try again later.",
        };
    }
    if (config.maintenanceScheduleEnabled &&
        config.maintenanceStartAtMs &&
        config.maintenanceEndAtMs &&
        config.maintenanceEndAtMs > config.maintenanceStartAtMs &&
        nowMs >= config.maintenanceStartAtMs &&
        nowMs < config.maintenanceEndAtMs) {
        return {
            active: true,
            source: "scheduled",
            reason: config.maintenanceMessage || "Scheduled maintenance is active. Please try again after the maintenance window ends.",
        };
    }
    return {
        active: false,
        source: null,
        reason: "",
    };
}
async function getQueryDocs(transaction, queryRef) {
    const snapshot = await transaction.get(queryRef);
    return snapshot.docs;
}
async function getStudentMonthScans(transaction, uid, monthStart, monthEnd) {
    const scansRef = db.collection("scans");
    const queryAttempts = [
        scansRef.where("studentId", "==", uid).where("date", ">=", monthStart).where("date", "<=", monthEnd),
        scansRef.where("userId", "==", uid).where("date", ">=", monthStart).where("date", "<=", monthEnd),
    ];
    const docMap = new Map();
    for (const queryRef of queryAttempts) {
        const docs = await getQueryDocs(transaction, queryRef);
        docs.forEach((docSnap) => {
            docMap.set(docSnap.id, docSnap);
        });
    }
    return Array.from(docMap.values())
        .map((docSnap) => normalizeScanDoc(docSnap.id, docSnap.data()))
        .filter((scan) => !!scan);
}
async function hasStoredBarcode(transaction, barcodeId) {
    const scansRef = db.collection("scans");
    const queryAttempts = [
        scansRef.where("barcodeId", "==", barcodeId).limit(1),
        scansRef.where("barcode", "==", barcodeId).limit(1),
    ];
    for (const queryRef of queryAttempts) {
        const docs = await getQueryDocs(transaction, queryRef);
        if (docs.length > 0)
            return true;
    }
    return false;
}
function mapScanClaimError(error) {
    const code = String(error?.code || "").toLowerCase();
    const message = String(error?.message || "").trim();
    if (error instanceof functions.https.HttpsError) {
        throw error;
    }
    if (code.includes("aborted") || code.includes("already-exists")) {
        throw new functions.https.HttpsError("failed-precondition", "BARCODE_ALREADY_USED");
    }
    throw new functions.https.HttpsError("internal", message || "SCAN_TRANSACTION_FAILED");
}
async function commitBatchOperations(operations) {
    if (!operations.length)
        return;
    let batch = db.batch();
    let opCount = 0;
    for (const operation of operations) {
        if (opCount >= 400) {
            await batch.commit();
            batch = db.batch();
            opCount = 0;
        }
        batch.set(operation.ref, operation.data, { merge: operation.merge !== false });
        opCount += 1;
    }
    if (opCount > 0) {
        await batch.commit();
    }
}
function buildApprovedUserPayload(input) {
    return {
        email: normalizeEmail(input.email),
        emailNormalized: normalizeEmail(input.email),
        role: input.role,
        status: normalizeStatus(input.status),
        fullName: String(input.fullName || "").trim(),
        displayName: String(input.fullName || "").trim(),
        rollNo: normalizeRollNo(input.rollNo),
        department: normalizeDept(String(input.department || "")),
        batch: String(input.batch || "").trim(),
        year: input.year ?? "",
        mentorName: normalizeMentorName(input.mentorName),
        mentorEmail: normalizeEmail(input.mentorEmail),
        mentorEmailNormalized: normalizeEmail(input.mentorEmail),
        authUid: String(input.authUid || "").trim(),
        source: String(input.source || "admin-dashboard").trim(),
        pendingCredentialSetup: input.pendingCredentialSetup === true,
        passwordEnabled: input.passwordEnabled === true,
        updatedAt: input.now,
    };
}
function buildStudentProfilePayload(input) {
    const mentorName = normalizeMentorName(input.mentorName);
    const mentorEmail = normalizeEmail(input.mentorEmail);
    const walletFields = buildWalletFieldPatch(input.rp);
    return {
        id: input.uid,
        authUid: input.uid,
        fullName: input.name,
        name: input.name,
        email: input.email,
        campusEmail: input.email,
        dept: input.dept,
        department: input.dept,
        year: input.year,
        yearStr: `y${input.year}`,
        rollNo: input.rollNo,
        roll_no: input.rollNo,
        rollNumber: input.rollNo,
        studentCode: input.rollNo,
        mentorName,
        mentorEmail,
        mentorEmailNormalized: mentorEmail,
        ...walletFields,
        impact_points: 0,
        monthImpact: 0,
        total_impact_points: 0,
        daily_scan_count: 0,
        current_month: input.currentMonth,
        last_scan_date: "",
        bin_scan_counts: {},
        impactPoints: 0,
        totalImpactPoints: 0,
        monthly_rp_earned: 0,
        monthlyRpEarned: 0,
        manual_rp_adjustment: Math.max(0, Number(input.rp) || 0),
        manualRpAdjustment: Math.max(0, Number(input.rp) || 0),
        scansToday: 0,
        streakDays: 0,
        totalScans: 0,
        totalItemsLogged: 0,
        totalCo2Saved: 0,
        role: "student",
        accountStatus: "active",
        status: "active",
        isDisabled: false,
        isOnline: false,
        presenceStatus: "offline",
        presenceState: "offline",
        lastSeen: null,
        lastHeartbeatAt: null,
        presenceUpdatedAt: input.now,
        sessionVersion: 1,
        forcePasswordChange: false,
        color: "#0055cc",
        barcode: `BC2026${input.uid.slice(0, 4).toUpperCase()}`,
        createdAt: input.now,
        updatedAt: input.now,
        source: "admin-dashboard",
        passwordResetByAdmin: false,
        passwordResetMessage: "",
        createdAtIso: new Date().toISOString(),
    };
}
function buildUserProfilePayload(input) {
    return {
        id: input.uid,
        email: normalizeEmail(input.email),
        emailNormalized: normalizeEmail(input.email),
        displayName: String(input.displayName || "").trim(),
        ...(input.rp != null ? buildWalletFieldPatch(input.rp) : {}),
        role: input.role,
        status: normalizeStatus(input.status || "active"),
        dept: String(input.dept || "").trim(),
        year: input.year ?? "",
        rollNo: normalizeRollNo(input.rollNo),
        mentorName: normalizeMentorName(input.mentorName),
        mentorEmail: normalizeEmail(input.mentorEmail),
        mentorEmailNormalized: normalizeEmail(input.mentorEmail),
        updatedAt: input.now,
        lastAuthAt: input.now,
    };
}
function validateMaintenanceInput(input) {
    const maintenanceManualEnabled = input.maintenanceManualEnabled === true || input.enabled === true;
    const maintenanceScheduleEnabled = input.maintenanceScheduleEnabled === true;
    const scheduleDate = String(input.scheduleDate || "").trim();
    const startTime = String(input.startTime || "").trim();
    const endTime = String(input.endTime || "").trim();
    const maintenanceMessage = (0, validators_1.sanitizeOptionalText)(input.maintenanceMessage || input.message, {
        fieldName: "Maintenance message",
        maxLength: 280,
        allowNewlines: true,
    });
    const rpFreezeEnabled = input.rpFreezeEnabled === true || input.rpFreeze === true;
    const partialWindow = scheduleDate || startTime || endTime;
    if (maintenanceScheduleEnabled && (!scheduleDate || !startTime || !endTime)) {
        throw new functions.https.HttpsError("invalid-argument", "Complete the maintenance date, start time, and end time.");
    }
    if (!maintenanceScheduleEnabled && partialWindow && (!scheduleDate || !startTime || !endTime)) {
        throw new functions.https.HttpsError("invalid-argument", "Complete the maintenance date, start time, and end time.");
    }
    let maintenanceStartAtMs = null;
    let maintenanceEndAtMs = null;
    if (maintenanceScheduleEnabled || partialWindow) {
        maintenanceStartAtMs = getCampusTimestampMs(scheduleDate, startTime);
        maintenanceEndAtMs = getCampusTimestampMs(scheduleDate, endTime);
        if (!maintenanceStartAtMs || !maintenanceEndAtMs) {
            throw new functions.https.HttpsError("invalid-argument", "Please enter a valid maintenance date and time window.");
        }
        if (maintenanceEndAtMs <= maintenanceStartAtMs) {
            throw new functions.https.HttpsError("invalid-argument", "Maintenance end time must be after the start time.");
        }
    }
    return {
        maintenanceManualEnabled,
        maintenanceScheduleEnabled: maintenanceScheduleEnabled && !!maintenanceStartAtMs && !!maintenanceEndAtMs,
        maintenanceStartAt: maintenanceStartAtMs ? admin.firestore.Timestamp.fromMillis(maintenanceStartAtMs) : null,
        maintenanceEndAt: maintenanceEndAtMs ? admin.firestore.Timestamp.fromMillis(maintenanceEndAtMs) : null,
        scheduleDate,
        startTime,
        endTime,
        maintenanceMessage,
        rpFreezeEnabled,
        enabled: maintenanceManualEnabled,
        message: maintenanceMessage,
        rpFreeze: rpFreezeEnabled,
        automaticSundayEnabled: false,
        sundayStartTime: admin.firestore.FieldValue.delete(),
        sundayEndTime: admin.firestore.FieldValue.delete(),
    };
}
function mapAuthAdminError(error, fallbackMessage) {
    const code = String(error?.code || "");
    const message = String(error?.message || "").trim();
    if (code.includes("email-already-exists") || code.includes("email-already-in-use")) {
        throw new functions.https.HttpsError("already-exists", "A Firebase account already exists for this email.");
    }
    if (code.includes("user-not-found")) {
        throw new functions.https.HttpsError("not-found", "Student auth account not found.");
    }
    if (code.includes("invalid-email")) {
        throw new functions.https.HttpsError("invalid-argument", "Please enter a valid email address.");
    }
    if (code.includes("operation-not-allowed")) {
        throw new functions.https.HttpsError("failed-precondition", "Email/password sign-in is not enabled in Firebase Auth for this project.");
    }
    if (code.includes("weak-password") || code.includes("invalid-password")) {
        throw new functions.https.HttpsError("invalid-argument", "Password must be at least 6 characters.");
    }
    if (code.includes("permission-denied")) {
        throw new functions.https.HttpsError("permission-denied", "You do not have permission to manage student accounts.");
    }
    if (code.includes("insufficient-permission")) {
        throw new functions.https.HttpsError("permission-denied", "The backend service account does not have permission to manage Firebase Auth.");
    }
    if (code.includes("invalid-uid") || code.includes("missing-uid")) {
        throw new functions.https.HttpsError("invalid-argument", "Invalid student account reference.");
    }
    if (code.includes("too-many-requests")) {
        throw new functions.https.HttpsError("resource-exhausted", "Too many auth requests were made. Please try again.");
    }
    throw new functions.https.HttpsError("internal", message || fallbackMessage || "Unknown server error.");
}
function mapFirestoreAdminError(error, fallbackMessage) {
    const code = String(error?.code || "").toLowerCase();
    const message = String(error?.message || "").trim();
    if (code.includes("already-exists")) {
        throw new functions.https.HttpsError("already-exists", message || fallbackMessage);
    }
    if (code.includes("permission-denied")) {
        throw new functions.https.HttpsError("permission-denied", message || fallbackMessage || "Permission denied.");
    }
    if (code.includes("not-found")) {
        throw new functions.https.HttpsError("not-found", message || "Student record not found.");
    }
    if (code.includes("failed-precondition")) {
        throw new functions.https.HttpsError("failed-precondition", message || fallbackMessage || "Operation could not be completed.");
    }
    if (code.includes("invalid-argument")) {
        throw new functions.https.HttpsError("invalid-argument", message || fallbackMessage || "Invalid request payload.");
    }
    throw new functions.https.HttpsError("internal", message || fallbackMessage || "Unknown server error.");
}
function assertValidStudentFields(input) {
    if (!input.name) {
        throw new functions.https.HttpsError("invalid-argument", "Student name is required.");
    }
    if (!isValidCampusEmail(input.email)) {
        throw new functions.https.HttpsError("invalid-argument", "Only @bitsathy.ac.in email addresses are allowed.");
    }
    if (!ALLOWED_DEPARTMENTS.includes(input.dept)) {
        throw new functions.https.HttpsError("invalid-argument", "Please select a valid department.");
    }
    if (![1, 2, 3, 4].includes(input.year)) {
        throw new functions.https.HttpsError("invalid-argument", "Please select a valid year.");
    }
    if (typeof input.password === "string" && input.password.length < 6) {
        throw new functions.https.HttpsError("invalid-argument", "Password must be at least 6 characters.");
    }
    if (input.status && !ALLOWED_STATUSES.includes(input.status)) {
        throw new functions.https.HttpsError("invalid-argument", "Please select a valid account status.");
    }
}
async function isAdminUid(uid, email) {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (normalizedEmail) {
        const approvedDoc = await db.collection("approvedUsers").doc(normalizedEmail).get();
        const approvedRole = String(approvedDoc.data()?.role || "").trim().toLowerCase();
        const approvedStatus = String(approvedDoc.data()?.status || "active").trim().toLowerCase();
        if (approvedRole === "admin" && approvedStatus === "active")
            return true;
    }
    const adminDoc = await db.collection("admins").doc(uid).get();
    if (adminDoc.exists)
        return true;
    const userDoc = await db.collection("users").doc(uid).get();
    const userData = userDoc.data() || {};
    const userRole = String(userData.role || "").trim().toLowerCase();
    if (userRole === "admin" && isRecordActive(userData))
        return true;
    const studentDoc = await db.collection("students").doc(uid).get();
    const studentData = studentDoc.data() || {};
    const role = String(studentData.role || "").trim().toLowerCase();
    return role === "admin" && isRecordActive(studentData);
}
function getStoredWallet(data) {
    return Number(data?.rp ??
        data?.walletRP ??
        data?.walletRp ??
        data?.reward_points ??
        data?.rewardPoints ??
        0) || 0;
}
function getStoredMonthImpact(data) {
    return Number(data?.monthImpact ?? data?.impact_points ?? data?.impactPoints ?? 0) || 0;
}
function buildWalletFieldPatch(walletRp) {
    const normalizedWallet = Math.max(0, Number(walletRp) || 0);
    return {
        rp: normalizedWallet,
        walletRP: normalizedWallet,
        walletRp: normalizedWallet,
        reward_points: normalizedWallet,
        rewardPoints: normalizedWallet,
    };
}
async function writeAdminAuditLog(input) {
    await db.collection("adminAuditLogs").add({
        action: input.action,
        message: input.message,
        targetUserId: input.targetUserId || "",
        targetEmail: String(input.targetEmail || "").toLowerCase(),
        metadata: input.metadata || {},
        triggeredBy: input.authUid,
        triggeredByEmail: String(input.authEmail || "").toLowerCase(),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        createdAtIso: new Date().toISOString(),
    });
}
async function applyStudentRewardPointDelta(input) {
    const userRef = db.collection("users").doc(input.uid);
    const studentRef = db.collection("students").doc(input.uid);
    return db.runTransaction(async (transaction) => {
        const [userDoc, studentDoc] = await Promise.all([
            transaction.get(userRef),
            transaction.get(studentRef),
        ]);
        if (!userDoc.exists && !studentDoc.exists) {
            throw new functions.https.HttpsError("not-found", "Student record not found.");
        }
        const user = userDoc.exists ? (userDoc.data() || {}) : {};
        const student = studentDoc.exists ? (studentDoc.data() || {}) : {};
        if (String(user.role || student.role || "student").trim().toLowerCase() !== "student") {
            throw new functions.https.HttpsError("failed-precondition", "Target user is not a student.");
        }
        const walletBefore = Math.max(getStoredWallet(user), getStoredWallet(student));
        const walletAfter = walletBefore + input.amountDelta;
        const now = admin.firestore.FieldValue.serverTimestamp();
        const targetEmail = String(user.email || student.email || student.campusEmail || "").toLowerCase();
        console.log("ADMIN WRITE →", input.uid, input.amountDelta);
        transaction.set(userRef, {
            id: input.uid,
            email: targetEmail,
            emailNormalized: targetEmail,
            displayName: String(user.displayName || student.fullName || student.name || targetEmail || "Student"),
            role: "student",
            status: normalizeStatus(String(user.status || student.status || student.accountStatus || "active")),
            dept: String(user.dept || student.dept || student.department || "").trim(),
            year: user.year ?? student.year ?? "",
            rollNo: normalizeRollNo(String(user.rollNo || student.rollNo || student.roll_no || "")),
            mentorName: normalizeMentorName(String(user.mentorName || student.mentorName || "")),
            mentorEmail: normalizeEmail(String(user.mentorEmail || student.mentorEmail || "")),
            mentorEmailNormalized: normalizeEmail(String(user.mentorEmailNormalized || user.mentorEmail || student.mentorEmailNormalized || student.mentorEmail || "")),
            ...buildWalletFieldPatch(walletAfter),
            updatedAt: now,
        }, { merge: true });
        if (studentDoc.exists) {
            const scanDerivedRp = Number(student.monthly_rp_earned ?? student.monthlyRpEarned ?? 0) || 0;
            const manualAdjustment = walletAfter - scanDerivedRp;
            transaction.set(studentRef, {
                ...buildWalletFieldPatch(walletAfter),
                manual_rp_adjustment: manualAdjustment,
                manualRpAdjustment: manualAdjustment,
                updatedAt: now,
            }, { merge: true });
        }
        transaction.set(db.collection("rpAdjustments").doc(), {
            userId: input.uid,
            email: targetEmail,
            amount: input.amountDelta,
            type: input.type,
            reason: input.reason,
            balanceBefore: walletBefore,
            balanceAfter: walletAfter,
            createdAt: now,
            createdAtIso: new Date().toISOString(),
            triggeredBy: input.adminUid,
            triggeredByEmail: String(input.adminEmail || "").toLowerCase(),
        });
        transaction.set(db.collection("adminAuditLogs").doc(), {
            action: input.type === "bulk-adjustment" ? "bulk-rp-adjustment" : "student-rp-adjustment",
            message: `${input.amountDelta >= 0 ? "+" : ""}${input.amountDelta} RP applied to ${targetEmail || input.uid}.`,
            targetUserId: input.uid,
            targetEmail,
            metadata: {
                amountDelta: input.amountDelta,
                balanceBefore: walletBefore,
                balanceAfter: walletAfter,
                reason: input.reason,
            },
            triggeredBy: input.adminUid,
            triggeredByEmail: String(input.adminEmail || "").toLowerCase(),
            createdAt: now,
            createdAtIso: new Date().toISOString(),
        });
        return {
            uid: input.uid,
            email: targetEmail,
            walletBefore,
            walletAfter,
            amountDelta: input.amountDelta,
        };
    });
}
exports.addScan = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const binId = normalizeId(request.data?.binId || "");
    const manualBinId = normalizeId(request.data?.manualBinId || "");
    const barcodeId = normalizeBarcodeId(String(request.data?.barcodeId || ""));
    const name = (0, validators_1.sanitizeOptionalText)(request.data?.name, { fieldName: "Item name", maxLength: 80 });
    const brand = (0, validators_1.sanitizeOptionalText)(request.data?.brand, { fieldName: "Brand", maxLength: 60 });
    const category = (0, validators_1.sanitizeOptionalText)(request.data?.category, { fieldName: "Category", maxLength: 40 });
    const packSize = (0, validators_1.sanitizeOptionalText)(request.data?.packSize, { fieldName: "Pack size", maxLength: 30 });
    const mrp = (0, validators_1.sanitizeOptionalText)(request.data?.mrp, { fieldName: "MRP", maxLength: 20 });
    const expDate = (0, validators_1.sanitizeOptionalText)(request.data?.expDate, { fieldName: "Expiry date", maxLength: 30 });
    const recycleTip = (0, validators_1.sanitizeOptionalText)(request.data?.recycleTip, { fieldName: "Recycle tip", maxLength: 140 });
    const notes = (0, validators_1.sanitizeOptionalText)(request.data?.notes, {
        fieldName: "Notes",
        maxLength: 280,
        allowNewlines: true,
    });
    if (!barcodeId) {
        throw new functions.https.HttpsError("failed-precondition", "EMPTY_SCAN");
    }
    if (!binId || !manualBinId) {
        throw new functions.https.HttpsError("invalid-argument", "SCAN_TRANSACTION_FAILED");
    }
    console.info("barcode.scan.detected", {
        uid: auth.uid,
        email: normalizeEmail(String(auth.token.email || "")),
        binId,
        manualBinId,
    });
    console.info("barcode.normalized", { raw: String(request.data?.barcodeId || ""), normalized: barcodeId });
    if (binId !== manualBinId) {
        throw new functions.https.HttpsError("failed-precondition", "R1");
    }
    const uid = auth.uid;
    const claimedByEmail = normalizeEmail(String(auth.token.email || ""));
    const now = admin.firestore.FieldValue.serverTimestamp();
    const today = getTodayString();
    const currentMonth = getCurrentMonthString(today);
    const monthStart = `${currentMonth}-01`;
    const monthEnd = `${currentMonth}-31`;
    const binRef = db.collection("bins").doc(binId);
    const userRef = db.collection("users").doc(uid);
    const studentRef = db.collection("students").doc(uid);
    const scanRef = db.collection("scans").doc(barcodeId);
    const maintenanceRef = db.collection("system").doc("maintenance");
    const studentBarcodeRef = db.collection("students").doc(uid).collection("scannedBarcodes").doc(barcodeId);
    const claimedBarcodeRef = db.collection("claimedBarcodes").doc(barcodeId);
    const globalBarcodeRef = db.collection("scannedBarcodes").doc(barcodeId);
    try {
        console.log("SCAN OK:", barcodeId);
        return await db.runTransaction(async (transaction) => {
            console.info("barcode.claim.check", { barcodeId, uid, claimedByEmail });
            const [binDoc, userDoc, studentDoc, maintenanceDoc, scanDoc, studentBarcodeDoc, claimedBarcodeDoc, globalBarcodeDoc] = await Promise.all([
                transaction.get(binRef),
                transaction.get(userRef),
                transaction.get(studentRef),
                transaction.get(maintenanceRef),
                transaction.get(scanRef),
                transaction.get(studentBarcodeRef),
                transaction.get(claimedBarcodeRef),
                transaction.get(globalBarcodeRef),
            ]);
            console.log("Doc exists:", scanDoc.exists);
            const existingMonthScans = await getStudentMonthScans(transaction, uid, monthStart, monthEnd);
            const storedBarcodeExists = await hasStoredBarcode(transaction, barcodeId);
            const binData = binDoc.exists
                ? binDoc.data() || {}
                : {
                    name: getDefaultBinName(binId),
                    isActive: true,
                    pointValue: IP_PER_SCAN,
                    createdAt: now,
                    autoRegistered: true,
                    autoRegisteredAt: now,
                };
            const canonicalBinLabel = normalizeBinLabel(String(binData.binLabel || binData.name || binId));
            const binUsageRef = db.collection("binUsage").doc(`${uid}_${canonicalBinLabel}_${today}`);
            const usageDoc = await transaction.get(binUsageRef);
            if (binData.isActive === false || !isCanonicalBinLabel(canonicalBinLabel)) {
                throw new functions.https.HttpsError("failed-precondition", "R2");
            }
            if (!studentDoc.exists) {
                throw new functions.https.HttpsError("failed-precondition", "PROFILE_MISSING");
            }
            const maintenanceState = resolveMaintenanceState(maintenanceDoc.data() || {});
            if (maintenanceState.active) {
                throw new functions.https.HttpsError("failed-precondition", "MAINTENANCE_ACTIVE");
            }
            const baseStudentData = studentDoc.data() || {};
            const baseUserData = userDoc.exists ? (userDoc.data() || {}) : {};
            const studentStatus = getAccountStatus(baseStudentData);
            if (studentStatus !== "active" || baseStudentData.isDisabled === true) {
                throw new functions.https.HttpsError("permission-denied", "ACCOUNT_INACTIVE");
            }
            const existingTodayScans = existingMonthScans.filter((scan) => scan.date === today);
            const existingTodayBinCount = usageDoc.exists ? (Number(usageDoc.data()?.count || 0) || 0) : 0;
            if (existingTodayBinCount >= MAX_SCANS_PER_BIN) {
                throw new functions.https.HttpsError("failed-precondition", "R4");
            }
            if (existingTodayScans.length >= MAX_SCANS_PER_DAY) {
                throw new functions.https.HttpsError("failed-precondition", "R5");
            }
            const currentMonthScanRp = existingMonthScans.reduce((sum, scan) => sum + Number(scan.rpEarned || 0), 0);
            if (currentMonthScanRp >= MAX_RP_PER_MONTH) {
                throw new functions.https.HttpsError("failed-precondition", "R6");
            }
            if (scanDoc.exists || claimedBarcodeDoc.exists || studentBarcodeDoc.exists || globalBarcodeDoc.exists || storedBarcodeExists) {
                console.info("barcode.claim.duplicate", { barcodeId, uid, claimedByEmail });
                throw new functions.https.HttpsError("failed-precondition", "BARCODE_ALREADY_USED");
            }
            const pointValue = IP_PER_SCAN;
            const co2Saved = pointValue > 0 ? 0.12 : 0;
            const currentMonthIp = existingMonthScans.reduce((sum, scan) => sum + Number(scan.ipEarned || 0), 0);
            const remainingImpactBefore = Math.max(0, currentMonthIp - currentMonthScanRp * IP_TO_RP_RATE);
            const provisionalImpact = remainingImpactBefore + pointValue;
            const provisionalEarnedRp = Math.floor(provisionalImpact / IP_TO_RP_RATE);
            const remainingCap = Math.max(0, MAX_RP_PER_MONTH - currentMonthScanRp);
            const earnedRp = Math.min(provisionalEarnedRp, remainingCap);
            const remainingIp = provisionalImpact - earnedRp * IP_TO_RP_RATE;
            const nextDailyScanCount = existingTodayScans.length + 1;
            const nextMonthlyRpEarned = currentMonthScanRp + earnedRp;
            const currentWallet = Math.max(getStoredWallet(baseUserData), getStoredWallet(baseStudentData));
            const nextRewardPoints = currentWallet + earnedRp;
            const nextTotalScans = (Number(baseStudentData.totalScans ?? 0) || 0) + 1;
            const nextTotalItemsLogged = (Number(baseStudentData.totalItemsLogged ?? 0) || 0) + 1;
            const nextTotalCo2Saved = (Number(baseStudentData.totalCo2Saved ?? 0) || 0) + co2Saved;
            const existingTotalImpactPoints = Number(baseStudentData.total_impact_points ??
                baseStudentData.totalImpactPoints ??
                currentMonthIp ??
                0) || 0;
            const nextTotalImpactPoints = existingTotalImpactPoints + pointValue;
            const nextBinScanCounts = getTodayBinCounts([
                ...existingTodayScans,
                {
                    id: scanRef.id,
                    studentId: uid,
                    userId: uid,
                    barcodeId,
                    date: today,
                    binId,
                    binLabel: canonicalBinLabel,
                    ipEarned: pointValue,
                    rpEarned: earnedRp,
                    timestampMs: Date.now(),
                },
            ]);
            const previousScanDate = String(baseStudentData.last_scan_date ?? baseStudentData.lastScanDate ?? "");
            const previousStreak = Number(baseStudentData.streakDays ?? 0) || 0;
            const yesterdayStr = getYesterdayString(today);
            const nextStreakDays = previousScanDate === today
                ? Math.max(1, previousStreak)
                : previousScanDate === yesterdayStr
                    ? Math.max(1, previousStreak) + 1
                    : 1;
            const studentPayload = {
                ...baseStudentData,
                ...buildWalletFieldPatch(nextRewardPoints),
                impact_points: remainingIp,
                daily_scan_count: nextDailyScanCount,
                last_scan_date: today,
                current_month: currentMonth,
                bin_scan_counts: nextBinScanCounts,
                impactPoints: remainingIp,
                monthImpact: currentMonthIp + pointValue,
                total_impact_points: nextTotalImpactPoints,
                totalImpactPoints: nextTotalImpactPoints,
                monthly_rp_earned: nextMonthlyRpEarned,
                monthlyRpEarned: nextMonthlyRpEarned,
                manual_rp_adjustment: Math.max(0, nextRewardPoints - nextMonthlyRpEarned),
                manualRpAdjustment: Math.max(0, nextRewardPoints - nextMonthlyRpEarned),
                scansToday: nextDailyScanCount,
                streakDays: nextStreakDays,
                totalScans: nextTotalScans,
                totalItemsLogged: nextTotalItemsLogged,
                totalCo2Saved: nextTotalCo2Saved,
                lastScanDate: today,
                lastActiveAt: now,
                updatedAt: now,
                lastSeen: now,
                email: String(baseStudentData.email || auth.token.email || "").toLowerCase(),
                role: String(baseStudentData.role || "student").toLowerCase(),
                accountStatus: studentStatus,
                status: studentStatus,
            };
            transaction.set(studentRef, studentPayload, { merge: true });
            transaction.set(userRef, {
                id: uid,
                email: String(baseUserData.email || baseStudentData.email || auth.token.email || "").toLowerCase(),
                emailNormalized: String(baseUserData.emailNormalized || baseUserData.email || baseStudentData.email || auth.token.email || "").toLowerCase(),
                displayName: String(baseUserData.displayName || baseStudentData.fullName || baseStudentData.name || "Student"),
                role: String(baseUserData.role || baseStudentData.role || "student").toLowerCase(),
                status: studentStatus,
                dept: String(baseUserData.dept || baseStudentData.dept || baseStudentData.department || "").trim(),
                year: baseUserData.year ?? baseStudentData.year ?? "",
                rollNo: normalizeRollNo(String(baseUserData.rollNo || baseStudentData.rollNo || "")),
                mentorName: normalizeMentorName(String(baseUserData.mentorName || baseStudentData.mentorName || "")),
                mentorEmail: normalizeEmail(String(baseUserData.mentorEmail || baseStudentData.mentorEmail || "")),
                mentorEmailNormalized: normalizeEmail(String(baseUserData.mentorEmailNormalized || baseUserData.mentorEmail || baseStudentData.mentorEmailNormalized || baseStudentData.mentorEmail || "")),
                ...buildWalletFieldPatch(nextRewardPoints),
                monthImpact: currentMonthIp + pointValue,
                totalScans: nextTotalScans,
                totalItemsLogged: nextTotalItemsLogged,
                totalCo2Saved: nextTotalCo2Saved,
                daily_scan_count: nextDailyScanCount,
                scansToday: nextDailyScanCount,
                streakDays: nextStreakDays,
                last_scan_date: today,
                lastScanDate: today,
                bin_scan_counts: nextBinScanCounts,
                lastActiveAt: now,
                updatedAt: now,
                lastSeen: now,
            }, { merge: true });
            transaction.set(binRef, {
                name: canonicalBinLabel,
                binLabel: canonicalBinLabel,
                isActive: binData.isActive !== false,
                pointValue: Number(binData.pointValue || IP_PER_SCAN) || IP_PER_SCAN,
                updatedAt: now,
                ...(binDoc.exists
                    ? {}
                    : {
                        createdAt: now,
                        autoRegistered: true,
                        autoRegisteredAt: now,
                    }),
            }, { merge: true });
            transaction.set(scanRef, {
                code: barcodeId,
                studentId: uid,
                userId: uid,
                scannedBy: uid,
                binId,
                barcodeId,
                barcode: barcodeId,
                timestamp: now,
                scannedAt: now,
                ipEarned: pointValue,
                points: pointValue,
                rpEarned: earnedRp,
                date: today,
                binName: canonicalBinLabel,
                binLabel: canonicalBinLabel,
                currentMonth,
                studentCode: normalizeRollNo(String(baseStudentData.rollNo || baseStudentData.studentCode || "")),
                product_name: name || `Item ${barcodeId.slice(-4)}`,
                brand,
                category,
                packSize,
                mrp,
                expiryDate: expDate,
                recycleTip,
                notes,
                co2Saved,
            });
            transaction.set(studentBarcodeRef, {
                barcodeId,
                scannedAt: now,
                date: today,
                binId,
                binLabel: canonicalBinLabel,
            });
            if (usageDoc.exists) {
                transaction.update(binUsageRef, {
                    count: existingTodayBinCount + 1,
                });
            }
            else {
                transaction.set(binUsageRef, {
                    count: 1,
                    userId: uid,
                    binId: canonicalBinLabel,
                    date: today,
                });
            }
            transaction.set(claimedBarcodeRef, {
                barcode: barcodeId,
                normalizedBarcode: barcodeId,
                claimedByUid: uid,
                claimedByEmail,
                claimedAt: now,
                itemType: category || "waste-item",
                sourceBinId: binId,
                sourceBinLabel: canonicalBinLabel,
                rpAwarded: earnedRp,
                status: "claimed",
            });
            transaction.set(globalBarcodeRef, {
                barcodeId,
                normalizedBarcode: barcodeId,
                scannedBy: uid,
                claimedByUid: uid,
                claimedByEmail,
                date: today,
                scannedAt: now,
                claimedAt: now,
                binId,
                binLabel: canonicalBinLabel,
                rpAwarded: earnedRp,
                status: "claimed",
            });
            console.info("barcode.claim.success", {
                barcodeId,
                uid,
                claimedByEmail,
                earnedRp,
                rewardPoints: nextRewardPoints,
            });
            return {
                success: true,
                binId,
                binName: canonicalBinLabel,
                ipEarned: pointValue,
                rpEarned: earnedRp,
                rewardPoints: nextRewardPoints,
                dailyScanCount: nextDailyScanCount,
                scansRemaining: Math.max(0, MAX_SCANS_PER_DAY - nextDailyScanCount),
            };
        });
    }
    catch (error) {
        console.error("barcode.claim.transactionFailed", {
            barcodeId,
            uid,
            claimedByEmail,
            error,
        });
        mapScanClaimError(error);
    }
});
exports.claimReward = functions.https.onCall(async (request) => {
    assertAllowedRequestAuth(request.auth);
    const maintenanceDoc = await db.collection("system").doc("maintenance").get();
    const maintenanceState = resolveMaintenanceState(maintenanceDoc.data() || {});
    if (maintenanceState.active) {
        throw new functions.https.HttpsError("failed-precondition", "MAINTENANCE_ACTIVE");
    }
    throw new functions.https.HttpsError("failed-precondition", "Reward points are now earned automatically after each successful scan.");
});
exports.resetStudentPassword = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const isAdmin = await isAdminUid(auth.uid, auth.token.email);
    if (!isAdmin) {
        throw new functions.https.HttpsError("permission-denied", "Only admins can reset student passwords.");
    }
    const uid = String(request.data?.uid || "").trim();
    const newPassword = String(request.data?.newPassword || "");
    if (!uid) {
        throw new functions.https.HttpsError("invalid-argument", "Missing student uid.");
    }
    if (newPassword.length < 6) {
        throw new functions.https.HttpsError("invalid-argument", "Password must be at least 6 characters.");
    }
    const studentRef = db.collection("students").doc(uid);
    const studentDoc = await studentRef.get();
    if (!studentDoc.exists) {
        throw new functions.https.HttpsError("not-found", "Student document not found.");
    }
    try {
        await admin.auth().updateUser(uid, { password: newPassword });
        await admin.auth().revokeRefreshTokens(uid);
    }
    catch (error) {
        console.error("resetStudentPassword auth update failed", { uid, error });
        mapAuthAdminError(error, "Failed to update student password.");
    }
    const now = admin.firestore.FieldValue.serverTimestamp();
    try {
        const batch = db.batch();
        batch.set(studentRef, {
            passwordResetByAdmin: true,
            forcePasswordChange: true,
            passwordResetAt: now,
            passwordResetMessage: "Your password was changed by admin. Please use the new password given by admin.",
            sessionVersion: admin.firestore.FieldValue.increment(1),
            isOnline: false,
            presenceStatus: "offline",
            presenceState: "offline",
            updatedAt: now,
        }, { merge: true });
        const eventRef = db.collection("authEvents").doc();
        batch.set(eventRef, {
            userId: uid,
            email: String(studentDoc.data()?.email || "").toLowerCase(),
            fullName: String(studentDoc.data()?.fullName || studentDoc.data()?.name || ""),
            type: "admin-password-reset",
            triggeredBy: auth.uid,
            triggeredByEmail: String(auth.token.email || "").toLowerCase(),
            createdAt: now,
            createdAtIso: new Date().toISOString(),
        });
        await batch.commit();
    }
    catch (error) {
        console.error("resetStudentPassword firestore write failed", { uid, error });
        mapFirestoreAdminError(error, "Failed to persist the password reset state.");
    }
    return { ok: true };
});
exports.createStudentAccount = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const isAdmin = await isAdminUid(auth.uid, auth.token.email);
    if (!isAdmin) {
        throw new functions.https.HttpsError("permission-denied", "Only admins can create student accounts.");
    }
    const name = String(request.data?.name || "").trim();
    const email = String(request.data?.email || "").trim().toLowerCase();
    const dept = normalizeDept(String(request.data?.dept || ""));
    const year = normalizeYear(request.data?.year);
    const rp = Math.max(0, Number(request.data?.rp || 0) || 0);
    const password = String(request.data?.password || "");
    const rollNo = normalizeRollNo(request.data?.rollNo);
    const mentorName = normalizeMentorName(request.data?.mentorName);
    const mentorEmail = normalizeEmail(request.data?.mentorEmail);
    console.log("createStudentAccount request", {
        adminUid: auth.uid,
        adminEmail: String(auth.token.email || "").toLowerCase(),
        email,
        dept,
        year,
        rollNo,
        mentorName,
        mentorEmail,
        rp,
    });
    assertValidStudentFields({ name, email, dept, year, password, status: "active" });
    await assertUniqueStudentIdentity(email, rollNo);
    let userRecord = null;
    try {
        userRecord = await admin.auth().createUser({
            email,
            password,
            displayName: name,
        });
    }
    catch (error) {
        console.error("createStudentAccount auth create failed", { email, error });
        mapAuthAdminError(error, "Unable to create student auth account.");
    }
    const now = admin.firestore.FieldValue.serverTimestamp();
    const currentMonth = getCurrentMonthString(getTodayString());
    const today = getTodayString();
    const profilePayload = buildStudentProfilePayload({
        uid: userRecord.uid,
        name,
        email,
        dept,
        year,
        rp,
        rollNo,
        mentorName,
        mentorEmail,
        now,
        today,
        currentMonth,
    });
    const barcode = String(profilePayload.barcode);
    const studentRef = db.collection("students").doc(userRecord.uid);
    const userProfileRef = db.collection("users").doc(userRecord.uid);
    try {
        const batch = db.batch();
        batch.set(studentRef, profilePayload, { merge: true });
        batch.set(userProfileRef, buildUserProfilePayload({
            uid: userRecord.uid,
            email,
            displayName: name,
            rp,
            role: "student",
            status: "active",
            dept,
            year,
            rollNo,
            mentorName,
            mentorEmail,
            now,
        }), { merge: true });
        batch.set(db.collection("approvedUsers").doc(email), {
            ...buildApprovedUserPayload({
                email,
                role: "student",
                status: "active",
                fullName: name,
                rollNo,
                department: dept,
                year,
                mentorName,
                mentorEmail,
                authUid: userRecord.uid,
                now,
                source: "admin-dashboard",
                passwordEnabled: true,
                pendingCredentialSetup: false,
            }),
            createdAt: now,
        }, { merge: true });
        const authEventRef = db.collection("authEvents").doc();
        batch.set(authEventRef, {
            userId: userRecord.uid,
            email,
            fullName: name,
            type: "admin-created",
            createdAt: now,
            createdAtIso: new Date().toISOString(),
            triggeredBy: auth.uid,
            triggeredByEmail: String(auth.token.email || "").toLowerCase(),
        });
        if (rp > 0) {
            const adjustmentRef = db.collection("rpAdjustments").doc();
            batch.set(adjustmentRef, {
                userId: userRecord.uid,
                email,
                amount: rp,
                type: "admin-seed",
                reason: "Student account created with opening RP.",
                createdAt: now,
                createdAtIso: new Date().toISOString(),
                triggeredBy: auth.uid,
                triggeredByEmail: String(auth.token.email || "").toLowerCase(),
            });
        }
        await batch.commit();
    }
    catch (error) {
        console.error("createStudentAccount firestore write failed", { uid: userRecord.uid, email, error });
        try {
            await admin.auth().deleteUser(userRecord.uid);
        }
        catch (rollbackError) {
            console.error("createStudentAccount rollback failed", { uid: userRecord.uid, rollbackError });
        }
        mapFirestoreAdminError(error, "Failed to create the student profile. The auth account was rolled back.");
    }
    await writeAdminAuditLog({
        authUid: auth.uid,
        authEmail: String(auth.token.email || ""),
        action: "student-created",
        message: `${name} was added to the student system.`,
        targetUserId: userRecord.uid,
        targetEmail: email,
        metadata: {
            dept,
            year,
            rollNo,
            mentorName,
            mentorEmail,
            openingRp: rp,
        },
    });
    return {
        ok: true,
        uid: userRecord.uid,
        barcode,
    };
});
exports.updateStudentAccount = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const isAdmin = await isAdminUid(auth.uid, auth.token.email);
    if (!isAdmin) {
        throw new functions.https.HttpsError("permission-denied", "Only admins can update student accounts.");
    }
    const uid = String(request.data?.uid || "").trim();
    const name = String(request.data?.name || "").trim();
    const email = String(request.data?.email || "").trim().toLowerCase();
    const dept = normalizeDept(String(request.data?.dept || ""));
    const year = normalizeYear(request.data?.year);
    const rollNo = normalizeRollNo(request.data?.rollNo);
    const mentorName = normalizeMentorName(request.data?.mentorName);
    const mentorEmail = normalizeEmail(request.data?.mentorEmail);
    if (!uid) {
        throw new functions.https.HttpsError("invalid-argument", "Missing student uid.");
    }
    await assertUniqueStudentIdentity(email, rollNo, uid);
    const studentRef = db.collection("students").doc(uid);
    const studentDoc = await studentRef.get();
    if (!studentDoc.exists) {
        throw new functions.https.HttpsError("not-found", "Student document not found.");
    }
    const current = studentDoc.data() || {};
    const currentEmail = normalizeEmail(String(current.email || current.campusEmail || ""));
    const previousEmail = normalizeEmail(String(current.email || current.campusEmail || ""));
    const hasStatus = typeof request.data?.status === "string" && String(request.data?.status).trim() !== "";
    const status = hasStatus ? normalizeStatus(request.data?.status) : normalizeStatus(String(current.status || "active"));
    assertValidStudentFields({ name, email, dept, year, status });
    const wasInactive = getAccountStatus(current) === "inactive" || current.isDisabled === true;
    const willBeInactive = status === "inactive";
    const statusChanged = wasInactive !== willBeInactive;
    const now = admin.firestore.FieldValue.serverTimestamp();
    const authUpdate = {};
    if (current.email !== email)
        authUpdate.email = email;
    if (String(current.fullName || "") !== name)
        authUpdate.displayName = name;
    if (hasStatus)
        authUpdate.disabled = willBeInactive;
    try {
        if (Object.keys(authUpdate).length > 0) {
            await admin.auth().updateUser(uid, authUpdate);
        }
    }
    catch (error) {
        console.error("updateStudentAccount auth update failed", { uid, email, error });
        mapAuthAdminError(error, "Failed to update student auth profile.");
    }
    if (statusChanged || current.email !== email) {
        try {
            await admin.auth().revokeRefreshTokens(uid);
        }
        catch (error) {
            console.error("updateStudentAccount revokeRefreshTokens failed", { uid, error });
            mapAuthAdminError(error, "Failed to revoke the student's active sessions.");
        }
    }
    try {
        await studentRef.set({
            fullName: name,
            name,
            email,
            campusEmail: email,
            dept,
            department: dept,
            year,
            yearStr: `y${year}`,
            rollNo,
            roll_no: rollNo,
            rollNumber: rollNo,
            studentCode: rollNo,
            mentorName,
            mentorEmail,
            mentorEmailNormalized: mentorEmail,
            accountStatus: status,
            status,
            isDisabled: willBeInactive,
            isOnline: false,
            presenceStatus: "offline",
            presenceState: "offline",
            disabledAt: willBeInactive ? now : admin.firestore.FieldValue.delete(),
            reactivatedAt: !willBeInactive && statusChanged ? now : admin.firestore.FieldValue.delete(),
            sessionVersion: statusChanged
                ? admin.firestore.FieldValue.increment(1)
                : Number(current.sessionVersion || 1),
            updatedAt: now,
            lastStatusChangedAt: statusChanged ? now : current.lastStatusChangedAt || now,
            lastStatusChangedBy: statusChanged ? auth.uid : current.lastStatusChangedBy || auth.uid,
        }, { merge: true });
        await db.collection("authEvents").add({
            userId: uid,
            email,
            fullName: name,
            type: statusChanged
                ? (willBeInactive ? "admin-inactivated-account" : "admin-reactivated-account")
                : "admin-updated-student",
            createdAt: now,
            createdAtIso: new Date().toISOString(),
            triggeredBy: auth.uid,
            triggeredByEmail: String(auth.token.email || "").toLowerCase(),
        });
    }
    catch (error) {
        console.error("updateStudentAccount firestore update failed", { uid, email, dept, year, rollNo, status, error });
        mapFirestoreAdminError(error, "Failed to save student account changes.");
    }
    await db.collection("users").doc(uid).set(buildUserProfilePayload({
        uid,
        email,
        displayName: name,
        role: "student",
        status,
        dept,
        year,
        rollNo,
        mentorName,
        mentorEmail,
        now,
    }), { merge: true });
    const approvedBatch = db.batch();
    approvedBatch.set(db.collection("approvedUsers").doc(email), buildApprovedUserPayload({
        email,
        role: "student",
        status,
        fullName: name,
        rollNo,
        department: dept,
        batch: String(current.batch || ""),
        year,
        mentorName,
        mentorEmail,
        authUid: uid,
        now,
        source: "admin-dashboard",
        passwordEnabled: true,
        pendingCredentialSetup: false,
    }), { merge: true });
    if (previousEmail && previousEmail !== email) {
        approvedBatch.delete(db.collection("approvedUsers").doc(previousEmail));
    }
    await approvedBatch.commit();
    await writeAdminAuditLog({
        authUid: auth.uid,
        authEmail: String(auth.token.email || ""),
        action: statusChanged ? "student-status-updated" : "student-updated",
        message: `${name} was ${statusChanged ? `marked ${status}` : "updated"} by admin.`,
        targetUserId: uid,
        targetEmail: email,
        metadata: { dept, year, rollNo, mentorName, mentorEmail, status },
    });
    return {
        ok: true,
        status,
        isDisabled: willBeInactive,
    };
});
exports.setStudentAccountStatus = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const isAdmin = await isAdminUid(auth.uid, auth.token.email);
    if (!isAdmin) {
        throw new functions.https.HttpsError("permission-denied", "Only admins can update student status.");
    }
    const uid = String(request.data?.uid || "").trim();
    const status = normalizeStatus(String(request.data?.status || ""));
    if (!uid) {
        throw new functions.https.HttpsError("invalid-argument", "Missing student uid.");
    }
    if (!ALLOWED_STATUSES.includes(status)) {
        throw new functions.https.HttpsError("invalid-argument", "Invalid status payload.");
    }
    console.log("setStudentAccountStatus request", {
        adminUid: auth.uid,
        adminEmail: String(auth.token.email || "").toLowerCase(),
        studentUid: uid,
        nextStatus: status,
    });
    const studentRef = db.collection("students").doc(uid);
    const studentDoc = await studentRef.get();
    if (!studentDoc.exists) {
        throw new functions.https.HttpsError("not-found", "Student record not found.");
    }
    const current = studentDoc.data() || {};
    const currentEmail = normalizeEmail(String(current.email || current.campusEmail || ""));
    const currentStatus = getAccountStatus(current);
    const wasInactive = currentStatus === "inactive" || current.isDisabled === true;
    const willBeInactive = status === "inactive";
    const statusChanged = wasInactive !== willBeInactive;
    const now = admin.firestore.FieldValue.serverTimestamp();
    if (statusChanged) {
        try {
            await admin.auth().updateUser(uid, { disabled: willBeInactive });
            await admin.auth().revokeRefreshTokens(uid);
        }
        catch (error) {
            console.error("setStudentAccountStatus auth update failed", { uid, status, error });
            mapAuthAdminError(error, "Failed to update student auth status.");
        }
    }
    try {
        await studentRef.set({
            accountStatus: status,
            status,
            isDisabled: willBeInactive,
            isOnline: false,
            presenceStatus: "offline",
            presenceState: "offline",
            disabledAt: willBeInactive ? now : admin.firestore.FieldValue.delete(),
            reactivatedAt: !willBeInactive && statusChanged ? now : admin.firestore.FieldValue.delete(),
            sessionVersion: statusChanged
                ? admin.firestore.FieldValue.increment(1)
                : Number(current.sessionVersion || 1),
            updatedAt: now,
            lastStatusChangedAt: now,
            lastStatusChangedBy: auth.uid,
        }, { merge: true });
        await db.collection("authEvents").add({
            userId: uid,
            email: String(current.email || "").toLowerCase(),
            fullName: String(current.fullName || current.name || ""),
            type: willBeInactive ? "admin-inactivated-account" : "admin-reactivated-account",
            createdAt: now,
            createdAtIso: new Date().toISOString(),
            triggeredBy: auth.uid,
            triggeredByEmail: String(auth.token.email || "").toLowerCase(),
        });
    }
    catch (error) {
        console.error("setStudentAccountStatus firestore update failed", { uid, status, error });
        mapFirestoreAdminError(error, `Failed to mark the student as ${status}.`);
    }
    await db.collection("users").doc(uid).set({
        status,
        updatedAt: now,
        lastAuthAt: now,
    }, { merge: true });
    if (currentEmail) {
        await db.collection("approvedUsers").doc(currentEmail).set(buildApprovedUserPayload({
            email: currentEmail,
            role: "student",
            status,
            fullName: String(current.fullName || current.name || currentEmail),
            rollNo: String(current.rollNo || current.roll_no || ""),
            department: String(current.dept || current.department || ""),
            batch: String(current.batch || ""),
            year: current.year,
            mentorName: String(current.mentorName || ""),
            mentorEmail: String(current.mentorEmail || ""),
            authUid: uid,
            now,
            source: "admin-dashboard",
            passwordEnabled: true,
            pendingCredentialSetup: false,
        }), { merge: true });
    }
    await writeAdminAuditLog({
        authUid: auth.uid,
        authEmail: String(auth.token.email || ""),
        action: status === "inactive" ? "student-inactivated" : "student-reactivated",
        message: `Student account was marked ${status}.`,
        targetUserId: uid,
        targetEmail: String(current.email || ""),
        metadata: { status, statusChanged },
    });
    return {
        ok: true,
        status,
        statusChanged,
        sessionInvalidated: statusChanged,
    };
});
exports.adjustStudentRewardPoints = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const isAdmin = await isAdminUid(auth.uid, auth.token.email);
    if (!isAdmin) {
        throw new functions.https.HttpsError("permission-denied", "Only admins can adjust student RP.");
    }
    const uid = String(request.data?.uid || "").trim();
    const amount = Number(request.data?.amount);
    const reason = String(request.data?.reason || "").trim() || "Manual admin wallet adjustment.";
    if (!uid) {
        throw new functions.https.HttpsError("invalid-argument", "Missing student uid.");
    }
    if (!Number.isFinite(amount) || amount === 0) {
        throw new functions.https.HttpsError("invalid-argument", "Enter a non-zero RP adjustment amount.");
    }
    return applyStudentRewardPointDelta({
        adminUid: auth.uid,
        adminEmail: String(auth.token.email || ""),
        uid,
        amountDelta: amount,
        reason,
        type: "admin-adjustment",
    });
});
exports.bulkAdjustStudentRewardPoints = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const isAdmin = await isAdminUid(auth.uid, auth.token.email);
    if (!isAdmin) {
        throw new functions.https.HttpsError("permission-denied", "Only admins can adjust student RP.");
    }
    const mode = String(request.data?.mode || "").trim().toLowerCase();
    const amount = Number(request.data?.amount);
    const dept = String(request.data?.dept || "all").trim().toLowerCase();
    const year = String(request.data?.year || "all").trim().toLowerCase();
    if (!["add", "remove"].includes(mode)) {
        throw new functions.https.HttpsError("invalid-argument", "Choose a valid RP adjustment mode.");
    }
    if (!Number.isFinite(amount) || amount <= 0) {
        throw new functions.https.HttpsError("invalid-argument", "Enter a valid positive RP amount.");
    }
    const delta = mode === "add" ? amount : -amount;
    const [usersSnap, studentsSnap] = await Promise.all([
        db.collection("users").where("role", "==", "student").get(),
        db.collection("students").where("role", "==", "student").get(),
    ]);
    const studentMap = new Map();
    usersSnap.docs.forEach((userDoc) => {
        const user = userDoc.data() || {};
        studentMap.set(userDoc.id, {
            id: userDoc.id,
            role: String(user.role || "student").toLowerCase(),
            status: normalizeStatus(String(user.status || "active")),
            isDisabled: user.isDisabled === true,
            dept: String(user.dept || user.department || "").toLowerCase(),
            year: asYearString(user.year || user.yearStr).toLowerCase(),
        });
    });
    studentsSnap.docs.forEach((studentDoc) => {
        const student = studentDoc.data() || {};
        const existing = studentMap.get(studentDoc.id);
        studentMap.set(studentDoc.id, {
            id: studentDoc.id,
            role: String(existing?.role || student.role || "student").toLowerCase(),
            status: normalizeStatus(String(existing?.status || student.status || student.accountStatus || "active")),
            isDisabled: existing?.isDisabled === true || student.isDisabled === true,
            dept: String(existing?.dept || student.dept || student.department || "").toLowerCase(),
            year: String(existing?.year || asYearString(student.year || student.yearStr)).toLowerCase(),
        });
    });
    const students = Array.from(studentMap.values());
    if (!students.length) {
        throw new functions.https.HttpsError("not-found", "No student records are available for RP policy.");
    }
    const canFilterByDept = dept === "all" || students.some((student) => !!student.dept);
    const canFilterByYear = year === "all" || students.some((student) => !!student.year);
    const matching = students.filter((student) => {
        if (student.role !== "student")
            return false;
        if (student.status !== "active" || student.isDisabled)
            return false;
        const deptMatches = dept === "all" || !canFilterByDept || student.dept === dept;
        const yearMatches = year === "all" || !canFilterByYear || student.year === year;
        return deptMatches && yearMatches;
    });
    const chunkSize = 25;
    let successCount = 0;
    const failedIds = [];
    for (let index = 0; index < matching.length; index += chunkSize) {
        const chunk = matching.slice(index, index + chunkSize);
        const results = await Promise.allSettled(chunk.map((student) => applyStudentRewardPointDelta({
            adminUid: auth.uid,
            adminEmail: String(auth.token.email || ""),
            uid: student.id,
            amountDelta: delta,
            reason: `Bulk RP ${mode} applied from the admin dashboard.`,
            type: "bulk-adjustment",
        })));
        results.forEach((result, resultIndex) => {
            if (result.status === "fulfilled") {
                successCount += 1;
                return;
            }
            const failedId = chunk[resultIndex]?.id || "";
            if (failedId)
                failedIds.push(failedId);
            console.error("RP update failed for:", failedId, result.reason);
        });
    }
    try {
        await writeAdminAuditLog({
            authUid: auth.uid,
            authEmail: String(auth.token.email || ""),
            action: "bulk-rp-adjustment",
            message: `${delta >= 0 ? "+" : ""}${delta} RP policy applied to ${successCount} students.`,
            metadata: {
                mode,
                dept,
                year,
                requestedAmount: amount,
                amountDelta: delta,
                matchedCount: matching.length,
                successCount,
                failedCount: failedIds.length,
                failedIds,
            },
        });
    }
    catch (error) {
        console.error("bulkAdjustStudentRewardPoints audit log failed", { error });
    }
    return {
        ok: true,
        count: successCount,
        failedCount: failedIds.length,
        amountDelta: delta,
    };
});
exports.sendBroadcastNotification = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const isAdmin = await isAdminUid(auth.uid, auth.token.email);
    if (!isAdmin) {
        throw new functions.https.HttpsError("permission-denied", "Only admins can send broadcasts.");
    }
    const message = (0, validators_1.sanitizeRequiredText)(request.data?.message, {
        fieldName: "Broadcast message",
        maxLength: 500,
        allowNewlines: true,
    });
    const now = admin.firestore.FieldValue.serverTimestamp();
    const notificationRef = await db.collection("notifications").add({
        icon: "i",
        title: "Admin Broadcast",
        desc: message,
        type: "info",
        unread: true,
        createdAt: now,
        updatedAt: now,
        createdAtIso: new Date().toISOString(),
        triggeredBy: auth.uid,
        triggeredByEmail: String(auth.token.email || "").toLowerCase(),
    });
    await writeAdminAuditLog({
        authUid: auth.uid,
        authEmail: String(auth.token.email || ""),
        action: "broadcast-sent",
        message: "Admin broadcast was sent.",
        metadata: { notificationId: notificationRef.id, message },
    });
    return { ok: true, notificationId: notificationRef.id };
});
exports.recordAdminExportEvent = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const isAdmin = await isAdminUid(auth.uid, auth.token.email);
    if (!isAdmin) {
        throw new functions.https.HttpsError("permission-denied", "Only admins can export admin data.");
    }
    const format = String(request.data?.format || "").trim().toLowerCase();
    const dataset = String(request.data?.dataset || "").trim().toLowerCase();
    if (!["xlsx", "csv", "json"].includes(format)) {
        throw new functions.https.HttpsError("invalid-argument", "Choose a valid export format.");
    }
    await writeAdminAuditLog({
        authUid: auth.uid,
        authEmail: String(auth.token.email || ""),
        action: "admin-export",
        message: `Admin exported ${format.toUpperCase()} data.`,
        metadata: { format, dataset },
    });
    return { ok: true };
});
exports.saveMaintenanceSettings = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const isAdmin = await isAdminUid(auth.uid, auth.token.email);
    if (!isAdmin) {
        throw new functions.https.HttpsError("permission-denied", "Only admins can update maintenance settings.");
    }
    console.log("saveMaintenanceSettings request", {
        adminUid: auth.uid,
        adminEmail: String(auth.token.email || "").toLowerCase(),
        payload: request.data || {},
    });
    const payload = validateMaintenanceInput(request.data || {});
    const now = admin.firestore.FieldValue.serverTimestamp();
    try {
        await db.collection("system").doc("maintenance").set({
            ...payload,
            updatedAt: now,
            updatedBy: auth.uid,
            updatedByEmail: String(auth.token.email || "").toLowerCase(),
        }, { merge: true });
    }
    catch (error) {
        console.error("saveMaintenanceSettings write failed", {
            adminUid: auth.uid,
            adminEmail: String(auth.token.email || "").toLowerCase(),
            payload,
            error,
        });
        mapFirestoreAdminError(error, "Failed to save maintenance settings.");
    }
    await writeAdminAuditLog({
        authUid: auth.uid,
        authEmail: String(auth.token.email || ""),
        action: "maintenance-saved",
        message: payload.maintenanceManualEnabled
            ? "Manual maintenance was enabled."
            : payload.maintenanceScheduleEnabled
                ? "Scheduled maintenance window was updated."
                : "Maintenance settings were updated.",
        metadata: {
            maintenanceManualEnabled: payload.maintenanceManualEnabled,
            maintenanceScheduleEnabled: payload.maintenanceScheduleEnabled,
            scheduleDate: payload.scheduleDate,
            startTime: payload.startTime,
            endTime: payload.endTime,
            maintenanceMessage: payload.maintenanceMessage,
            rpFreezeEnabled: payload.rpFreezeEnabled,
        },
    });
    return {
        ok: true,
        maintenance: {
            maintenanceManualEnabled: payload.maintenanceManualEnabled,
            maintenanceScheduleEnabled: payload.maintenanceScheduleEnabled,
            scheduleDate: payload.scheduleDate,
            startTime: payload.startTime,
            endTime: payload.endTime,
            maintenanceMessage: payload.maintenanceMessage,
            rpFreezeEnabled: payload.rpFreezeEnabled,
        },
    };
});
exports.updateStudentProfile = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const isAdmin = await isAdminUid(auth.uid, auth.token.email);
    if (!isAdmin) {
        throw new functions.https.HttpsError("permission-denied", "Only admins can update student profiles.");
    }
    const uid = String(request.data?.uid || "").trim();
    const name = String(request.data?.name || "").trim();
    const email = String(request.data?.email || "").trim().toLowerCase();
    const dept = normalizeDept(String(request.data?.dept || ""));
    const year = normalizeYear(request.data?.year);
    const rollNo = normalizeRollNo(request.data?.rollNo);
    const mentorName = normalizeMentorName(request.data?.mentorName);
    const mentorEmail = normalizeEmail(request.data?.mentorEmail);
    if (!uid) {
        throw new functions.https.HttpsError("invalid-argument", "Missing student uid.");
    }
    assertValidStudentFields({ name, email, dept, year, status: "active" });
    await assertUniqueStudentIdentity(email, rollNo, uid);
    const studentRef = db.collection("students").doc(uid);
    const studentDoc = await studentRef.get();
    if (!studentDoc.exists) {
        throw new functions.https.HttpsError("not-found", "Student record not found.");
    }
    const current = studentDoc.data() || {};
    const previousEmail = normalizeEmail(String(current.email || current.campusEmail || ""));
    const currentStatus = getAccountStatus(current);
    const now = admin.firestore.FieldValue.serverTimestamp();
    const authUpdate = {};
    if (String(current.email || "").toLowerCase() !== email)
        authUpdate.email = email;
    if (String(current.fullName || current.name || "").trim() !== name)
        authUpdate.displayName = name;
    if (Object.keys(authUpdate).length > 0) {
        try {
            await admin.auth().updateUser(uid, authUpdate);
        }
        catch (error) {
            console.error("updateStudentProfile auth update failed", { uid, email, error });
            mapAuthAdminError(error, "Failed to update student auth profile.");
        }
    }
    if (String(current.email || "").toLowerCase() !== email) {
        try {
            await admin.auth().revokeRefreshTokens(uid);
        }
        catch (error) {
            console.error("updateStudentProfile revokeRefreshTokens failed", { uid, error });
        }
    }
    try {
        await studentRef.set({
            fullName: name,
            name,
            email,
            campusEmail: email,
            dept,
            department: dept,
            year,
            yearStr: `y${year}`,
            rollNo,
            roll_no: rollNo,
            rollNumber: rollNo,
            studentCode: rollNo,
            mentorName,
            mentorEmail,
            mentorEmailNormalized: mentorEmail,
            accountStatus: currentStatus,
            status: currentStatus,
            isDisabled: currentStatus === "inactive" || current.isDisabled === true,
            updatedAt: now,
        }, { merge: true });
        await db.collection("authEvents").add({
            userId: uid,
            email,
            fullName: name,
            type: "admin-updated-student-profile",
            createdAt: now,
            createdAtIso: new Date().toISOString(),
            triggeredBy: auth.uid,
            triggeredByEmail: String(auth.token.email || "").toLowerCase(),
        });
    }
    catch (error) {
        console.error("updateStudentProfile firestore update failed", { uid, email, dept, year, error });
        mapFirestoreAdminError(error, "Failed to save student profile changes.");
    }
    await db.collection("users").doc(uid).set(buildUserProfilePayload({
        uid,
        email,
        displayName: name,
        role: "student",
        status: currentStatus,
        dept,
        year,
        rollNo,
        mentorName,
        mentorEmail,
        now,
    }), { merge: true });
    const approvedBatch = db.batch();
    approvedBatch.set(db.collection("approvedUsers").doc(email), buildApprovedUserPayload({
        email,
        role: "student",
        status: currentStatus,
        fullName: name,
        rollNo,
        department: dept,
        batch: String(current.batch || ""),
        year,
        mentorName,
        mentorEmail,
        authUid: uid,
        now,
        source: "admin-dashboard",
        passwordEnabled: true,
        pendingCredentialSetup: false,
    }), { merge: true });
    if (previousEmail && previousEmail !== email) {
        approvedBatch.delete(db.collection("approvedUsers").doc(previousEmail));
    }
    await approvedBatch.commit();
    await writeAdminAuditLog({
        authUid: auth.uid,
        authEmail: String(auth.token.email || ""),
        action: "student-profile-updated",
        message: `${name}'s profile details were updated.`,
        targetUserId: uid,
        targetEmail: email,
        metadata: { dept, year, rollNo, mentorName, mentorEmail },
    });
    return {
        ok: true,
        uid,
        status: currentStatus,
    };
});
exports.runRpSync = functions.https.onCall(async (request) => {
    const auth = assertAllowedRequestAuth(request.auth);
    const isAdmin = await isAdminUid(auth.uid, auth.token.email);
    if (!isAdmin) {
        throw new functions.https.HttpsError("permission-denied", "Only admins can run RP sync.");
    }
    const [studentsSnap, scansSnap] = await Promise.all([
        db.collection("students").get(),
        db.collection("scans").get(),
    ]);
    const today = getTodayString();
    const currentMonth = getCurrentMonthString(today);
    const now = admin.firestore.FieldValue.serverTimestamp();
    const scansByStudent = new Map();
    const scanOperations = [];
    const globalBarcodeOperations = new Map();
    const studentBarcodeOperations = new Map();
    scansSnap.docs.forEach((scanDoc) => {
        const raw = scanDoc.data();
        const normalized = normalizeScanDoc(scanDoc.id, raw);
        if (!normalized)
            return;
        const ownerId = normalized.studentId || normalized.userId;
        if (ownerId) {
            const current = scansByStudent.get(ownerId) || [];
            current.push(normalized);
            scansByStudent.set(ownerId, current);
        }
        const nextScanPayload = {};
        if (normalized.studentId && String(raw.studentId || "") !== normalized.studentId)
            nextScanPayload.studentId = normalized.studentId;
        if (normalized.userId && String(raw.userId || "") !== normalized.userId)
            nextScanPayload.userId = normalized.userId;
        if (normalized.barcodeId && String(raw.barcodeId || raw.barcode || "") !== normalized.barcodeId) {
            nextScanPayload.barcodeId = normalized.barcodeId;
            nextScanPayload.barcode = normalized.barcodeId;
        }
        if (normalized.date && String(raw.date || "") !== normalized.date)
            nextScanPayload.date = normalized.date;
        if (normalized.binId && String(raw.binId || "") !== normalized.binId)
            nextScanPayload.binId = normalized.binId;
        if (isCanonicalBinLabel(normalized.binLabel)) {
            if (String(raw.binLabel || "") !== normalized.binLabel)
                nextScanPayload.binLabel = normalized.binLabel;
            if (String(raw.binName || "") !== normalized.binLabel)
                nextScanPayload.binName = normalized.binLabel;
        }
        if (Object.keys(nextScanPayload).length > 0) {
            scanOperations.push({
                ref: scanDoc.ref,
                data: nextScanPayload,
            });
        }
        if (ownerId && normalized.barcodeId) {
            globalBarcodeOperations.set(normalized.barcodeId, {
                ref: db.collection("scannedBarcodes").doc(normalized.barcodeId),
                data: {
                    barcodeId: normalized.barcodeId,
                    scannedBy: ownerId,
                    date: normalized.date,
                    scannedAt: raw.scannedAt || raw.timestamp || now,
                    binId: normalized.binId,
                    binLabel: normalized.binLabel,
                },
            });
            studentBarcodeOperations.set(`${ownerId}:${normalized.barcodeId}`, {
                ref: db.collection("students").doc(ownerId).collection("scannedBarcodes").doc(normalized.barcodeId),
                data: {
                    barcodeId: normalized.barcodeId,
                    scannedAt: raw.scannedAt || raw.timestamp || now,
                    date: normalized.date,
                    binId: normalized.binId,
                    binLabel: normalized.binLabel,
                },
            });
        }
    });
    const studentOperations = [];
    const userProfileOperations = [];
    studentsSnap.docs.forEach((studentDoc) => {
        const current = studentDoc.data() || {};
        const email = String(current.email || "").trim().toLowerCase();
        const role = String(current.role || "student").trim().toLowerCase();
        if (role === "admin")
            return;
        const studentScans = (scansByStudent.get(studentDoc.id) || []).sort((a, b) => b.timestampMs - a.timestampMs);
        const todayScans = studentScans.filter((scan) => scan.date === today);
        const currentMonthScans = studentScans.filter((scan) => scan.date.startsWith(currentMonth));
        const totalScanRp = studentScans.reduce((sum, scan) => sum + Number(scan.rpEarned || 0), 0);
        const currentMonthScanRp = currentMonthScans.reduce((sum, scan) => sum + Number(scan.rpEarned || 0), 0);
        const totalImpactPoints = studentScans.reduce((sum, scan) => sum + Number(scan.ipEarned || 0), 0);
        const currentMonthImpactPoints = currentMonthScans.reduce((sum, scan) => sum + Number(scan.ipEarned || 0), 0);
        const storedWallet = getStoredWallet(current);
        const manualAdjustment = Number(current.manual_rp_adjustment ?? current.manualRpAdjustment ?? (storedWallet - totalScanRp)) || 0;
        const syncedWallet = totalScanRp + manualAdjustment;
        const todayBinCounts = getTodayBinCounts(todayScans);
        const lastScanDate = studentScans[0]?.date || "";
        studentOperations.push({
            ref: studentDoc.ref,
            data: {
                id: studentDoc.id,
                authUid: String(current.authUid || studentDoc.id),
                fullName: String(current.fullName || current.name || ""),
                name: String(current.name || current.fullName || ""),
                email,
                dept: String(current.dept || current.department || ""),
                department: String(current.department || current.dept || ""),
                year: normalizeYear(current.year || current.yearStr),
                yearStr: asYearString(current.year || current.yearStr),
                rollNo: normalizeRollNo(String(current.rollNo || "")),
                mentorName: normalizeMentorName(String(current.mentorName || "")),
                mentorEmail: normalizeEmail(String(current.mentorEmail || "")),
                mentorEmailNormalized: normalizeEmail(String(current.mentorEmailNormalized || current.mentorEmail || "")),
                reward_points: syncedWallet,
                rewardPoints: syncedWallet,
                walletRP: syncedWallet,
                walletRp: syncedWallet,
                monthly_rp_earned: currentMonthScanRp,
                monthlyRpEarned: currentMonthScanRp,
                manual_rp_adjustment: manualAdjustment,
                manualRpAdjustment: manualAdjustment,
                impact_points: Math.max(0, currentMonthImpactPoints - currentMonthScanRp * IP_TO_RP_RATE),
                impactPoints: Math.max(0, currentMonthImpactPoints - currentMonthScanRp * IP_TO_RP_RATE),
                monthImpact: currentMonthImpactPoints,
                total_impact_points: totalImpactPoints,
                totalImpactPoints: totalImpactPoints,
                daily_scan_count: todayScans.length,
                scansToday: todayScans.length,
                totalScans: studentScans.length,
                totalItemsLogged: studentScans.length,
                totalCo2Saved: Number(current.totalCo2Saved ?? 0) || 0,
                last_scan_date: lastScanDate,
                lastScanDate: lastScanDate,
                current_month: currentMonth,
                bin_scan_counts: todayBinCounts,
                streakDays: getStreakDays(studentScans, today),
                role: role || "student",
                accountStatus: getAccountStatus(current),
                status: getAccountStatus(current),
                isDisabled: current.isDisabled === true || getAccountStatus(current) === "inactive",
                barcode: String(current.barcode || `BC2026${studentDoc.id.slice(0, 4).toUpperCase()}`),
                lastRpSyncAt: now,
                updatedAt: now,
            },
        });
        userProfileOperations.push({
            ref: db.collection("users").doc(studentDoc.id),
            data: buildUserProfilePayload({
                uid: studentDoc.id,
                email,
                displayName: String(current.fullName || current.name || ""),
                rp: syncedWallet,
                role: "student",
                status: getAccountStatus(current),
                dept: String(current.dept || current.department || ""),
                year: normalizeYear(current.year || current.yearStr),
                rollNo: normalizeRollNo(String(current.rollNo || "")),
                mentorName: normalizeMentorName(String(current.mentorName || "")),
                mentorEmail: normalizeEmail(String(current.mentorEmail || "")),
                now,
            }),
        });
    });
    await commitBatchOperations(scanOperations);
    await commitBatchOperations(Array.from(globalBarcodeOperations.values()));
    await commitBatchOperations(Array.from(studentBarcodeOperations.values()));
    await commitBatchOperations(studentOperations);
    await commitBatchOperations(userProfileOperations);
    await db.collection("system").doc("sync").set({
        lastGlobalSyncAt: now,
        lastRpSyncAt: now,
        lastGlobalSyncAtIso: new Date().toISOString(),
        lastGlobalSyncCount: studentOperations.length,
        lastNormalizedScanCount: scanOperations.length,
        lastBarcodeLedgerCount: globalBarcodeOperations.size,
        triggeredBy: auth.uid,
        triggeredByEmail: String(auth.token.email || "").toLowerCase(),
    }, { merge: true });
    await db.collection("authEvents").add({
        userId: auth.uid,
        email: String(auth.token.email || "").toLowerCase(),
        fullName: "",
        type: "admin-rp-sync",
        createdAt: now,
        createdAtIso: new Date().toISOString(),
        triggeredBy: auth.uid,
        triggeredByEmail: String(auth.token.email || "").toLowerCase(),
    });
    await writeAdminAuditLog({
        authUid: auth.uid,
        authEmail: String(auth.token.email || ""),
        action: "rp-sync-run",
        message: `RP sync rebuilt ${studentOperations.length} student records.`,
        metadata: {
            syncedStudents: studentOperations.length,
            normalizedScans: scanOperations.length,
            rebuiltBarcodeLedger: globalBarcodeOperations.size,
        },
    });
    return {
        ok: true,
        syncedStudents: studentOperations.length,
        normalizedScans: scanOperations.length,
        rebuiltBarcodeLedger: globalBarcodeOperations.size,
    };
});
//# sourceMappingURL=index.js.map
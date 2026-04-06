"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetStudentPassword = exports.claimReward = exports.addScan = void 0;
const functions = require("firebase-functions/v2");
const admin = require("firebase-admin");
admin.initializeApp();
const db = admin.firestore();
const IP_PER_SCAN = 10;
const MAX_SCANS_PER_DAY = 6;
const MAX_SCANS_PER_BIN = 2;
const IP_TO_RP_RATE = 10;
const MAX_RP_PER_MONTH = 180;
const GPS_RADIUS_METERS = 30;
const ADMIN_EMAILS = ["admin@bitsathy.ac.in"];
function normalizeId(value) {
    return String(value || "").trim().toUpperCase();
}
function getTodayString() {
    return new Date().toISOString().split("T")[0];
}
function getCurrentMonthString(date) {
    return String(date || "").slice(0, 7);
}
function getDistanceInMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLambda = ((lng2 - lng1) * Math.PI) / 180;
    const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
        Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}
function isValidBarcode(barcode) {
    return /^\d{12,13}$/.test(String(barcode || "").trim());
}
async function isAdminUid(uid, email) {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (ADMIN_EMAILS.includes(normalizedEmail))
        return true;
    const adminDoc = await db.collection("admins").doc(uid).get();
    if (adminDoc.exists)
        return true;
    const studentDoc = await db.collection("students").doc(uid).get();
    const role = String(studentDoc.data()?.role || "").trim().toLowerCase();
    return role === "admin";
}
exports.addScan = functions.https.onCall(async (request) => {
    const auth = request.auth;
    if (!auth) {
        throw new functions.https.HttpsError("unauthenticated", "AUTH_REQUIRED");
    }
    const binId = normalizeId(request.data?.binId || "");
    const manualBinId = normalizeId(request.data?.manualBinId || "");
    const barcodeId = String(request.data?.barcodeId || "").trim();
    const studentLat = Number(request.data?.studentLat);
    const studentLng = Number(request.data?.studentLng);
    if (!binId || !manualBinId || !barcodeId) {
        throw new functions.https.HttpsError("invalid-argument", "INVALID_REQUEST");
    }
    if (binId !== manualBinId) {
        throw new functions.https.HttpsError("failed-precondition", "R1");
    }
    if (!isValidBarcode(barcodeId)) {
        throw new functions.https.HttpsError("failed-precondition", "R7");
    }
    if (!Number.isFinite(studentLat) || !Number.isFinite(studentLng)) {
        throw new functions.https.HttpsError("failed-precondition", "R8");
    }
    const uid = auth.uid;
    const now = admin.firestore.FieldValue.serverTimestamp();
    const today = getTodayString();
    const currentMonth = getCurrentMonthString(today);
    const binRef = db.collection("bins").doc(binId);
    const studentRef = db.collection("students").doc(uid);
    const scanRef = db.collection("scans").doc();
    return db.runTransaction(async (transaction) => {
        const [binDoc, studentDoc] = await Promise.all([
            transaction.get(binRef),
            transaction.get(studentRef),
        ]);
        if (!binDoc.exists) {
            throw new functions.https.HttpsError("failed-precondition", "R2");
        }
        const binData = binDoc.data() || {};
        if (binData.isActive === false) {
            throw new functions.https.HttpsError("failed-precondition", "R2");
        }
        const binLat = Number(binData.location?.lat);
        const binLng = Number(binData.location?.lng);
        if (!Number.isFinite(binLat) || !Number.isFinite(binLng)) {
            throw new functions.https.HttpsError("failed-precondition", "R2");
        }
        const distance = getDistanceInMeters(studentLat, studentLng, binLat, binLng);
        if (distance > GPS_RADIUS_METERS) {
            throw new functions.https.HttpsError("failed-precondition", "R3");
        }
        const baseStudentData = studentDoc.exists
            ? studentDoc.data() || {}
            : {
                email: String(auth.token.email || "").toLowerCase(),
                role: "student",
                status: "active",
                createdAt: now,
            };
        let impactPoints = Number(baseStudentData.impact_points ?? baseStudentData.impactPoints ?? 0);
        let rewardPoints = Number(baseStudentData.reward_points ?? baseStudentData.walletRP ?? 0);
        let dailyScanCount = Number(baseStudentData.daily_scan_count ?? baseStudentData.scansToday ?? 0);
        let lastScanDate = String(baseStudentData.last_scan_date ?? baseStudentData.lastScanDate ?? "");
        let storedMonth = String(baseStudentData.current_month ?? "");
        let binScanCounts = baseStudentData.bin_scan_counts || {};
        if (storedMonth !== currentMonth) {
            rewardPoints = 0;
            impactPoints = 0;
            dailyScanCount = 0;
            binScanCounts = {};
            storedMonth = currentMonth;
            lastScanDate = today;
        }
        else if (lastScanDate !== today) {
            dailyScanCount = 0;
            binScanCounts = {};
            lastScanDate = today;
        }
        const binCountToday = Number(binScanCounts?.[binId] || 0);
        if (binCountToday >= MAX_SCANS_PER_BIN) {
            throw new functions.https.HttpsError("failed-precondition", "R4");
        }
        if (dailyScanCount >= MAX_SCANS_PER_DAY) {
            throw new functions.https.HttpsError("failed-precondition", "R5");
        }
        if (rewardPoints >= MAX_RP_PER_MONTH) {
            throw new functions.https.HttpsError("failed-precondition", "R6");
        }
        const pointValue = Number(binData.pointValue || IP_PER_SCAN) || IP_PER_SCAN;
        const provisionalImpact = impactPoints + pointValue;
        const provisionalEarnedRp = Math.floor(provisionalImpact / IP_TO_RP_RATE);
        const remainingCap = Math.max(0, MAX_RP_PER_MONTH - rewardPoints);
        const earnedRp = Math.min(provisionalEarnedRp, remainingCap);
        const remainingIp = provisionalImpact - earnedRp * IP_TO_RP_RATE;
        const nextRewardPoints = rewardPoints + earnedRp;
        const nextDailyScanCount = dailyScanCount + 1;
        const nextBinScanCounts = {
            ...binScanCounts,
            [binId]: binCountToday + 1,
        };
        const studentPayload = {
            ...baseStudentData,
            impact_points: remainingIp,
            reward_points: nextRewardPoints,
            daily_scan_count: nextDailyScanCount,
            last_scan_date: today,
            current_month: currentMonth,
            bin_scan_counts: nextBinScanCounts,
            impactPoints: remainingIp,
            walletRP: nextRewardPoints,
            scansToday: nextDailyScanCount,
            lastScanDate: today,
            updatedAt: now,
            lastSeen: now,
            email: String(baseStudentData.email || auth.token.email || "").toLowerCase(),
            role: String(baseStudentData.role || "student").toLowerCase(),
            status: String(baseStudentData.status || "active").toLowerCase(),
        };
        transaction.set(studentRef, studentPayload, { merge: true });
        transaction.set(scanRef, {
            studentId: uid,
            userId: uid,
            binId,
            barcodeId,
            barcode: barcodeId,
            timestamp: now,
            scannedAt: now,
            ipEarned: pointValue,
            points: pointValue,
            rpEarned: earnedRp,
            date: today,
            binName: String(binData.name || binId),
        });
        return {
            success: true,
            binId,
            binName: String(binData.name || binId),
            ipEarned: pointValue,
            rpEarned: earnedRp,
            rewardPoints: nextRewardPoints,
            dailyScanCount: nextDailyScanCount,
            scansRemaining: Math.max(0, MAX_SCANS_PER_DAY - nextDailyScanCount),
        };
    });
});
exports.claimReward = functions.https.onCall(async (_request) => {
    throw new functions.https.HttpsError("failed-precondition", "Reward points are now earned automatically after each successful scan.");
});
exports.resetStudentPassword = functions.https.onCall(async (request) => {
    const auth = request.auth;
    if (!auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be logged in.");
    }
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
    await admin.auth().updateUser(uid, { password: newPassword });
    await admin.auth().revokeRefreshTokens(uid);
    const now = admin.firestore.FieldValue.serverTimestamp();
    await studentRef.set({
        passwordResetByAdmin: true,
        passwordResetAt: now,
        passwordResetMessage: "Your password was changed by admin. Please use the new password given by admin.",
        updatedAt: now,
    }, { merge: true });
    const eventRef = db.collection("authEvents").doc();
    await eventRef.set({
        userId: uid,
        type: "admin-password-reset",
        triggeredBy: auth.uid,
        triggeredByEmail: String(auth.token.email || "").toLowerCase(),
        createdAt: now,
    });
    return { ok: true };
});
//# sourceMappingURL=index.js.map
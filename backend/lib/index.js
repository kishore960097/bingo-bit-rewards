"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.claimReward = exports.addScan = void 0;
const functions = require("firebase-functions/v2");
const admin = require("firebase-admin");
admin.initializeApp();
const db = admin.firestore();
const POINTS_PER_SCAN = 10;
const MAX_SCANS_PER_DAY = 5;
exports.addScan = functions.https.onCall(async (request) => {
    const auth = request.auth;
    if (!auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be logged in.");
    }
    const { barcode } = request.data;
    if (!barcode) {
        throw new functions.https.HttpsError("invalid-argument", "Missing barcode.");
    }
    const uid = auth.uid;
    const studentRef = db.collection("students").doc(uid);
    return db.runTransaction(async (transaction) => {
        const studentDoc = await transaction.get(studentRef);
        if (!studentDoc.exists) {
            throw new functions.https.HttpsError("not-found", "Student document not found.");
        }
        const data = studentDoc.data() || {};
        const scansCount = data.scansToday || 0;
        const lastScanDate = data.lastScanDate || "";
        const now = new Date();
        const todayStr = now.toISOString().split("T")[0];
        let newScansToday = scansCount;
        if (lastScanDate !== todayStr) {
            newScansToday = 0;
        }
        if (newScansToday >= MAX_SCANS_PER_DAY) {
            throw new functions.https.HttpsError("failed-precondition", "Daily scan limit reached.");
        }
        newScansToday += 1;
        const newPoints = (data.impactPoints || 0) + POINTS_PER_SCAN;
        transaction.update(studentRef, {
            impactPoints: newPoints,
            scansToday: newScansToday,
            lastScanDate: todayStr,
        });
        const scanRef = db.collection("scans").doc();
        transaction.set(scanRef, {
            userId: uid,
            barcode: barcode,
            points: POINTS_PER_SCAN,
            scannedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return {
            success: true,
            scansToday: newScansToday,
            impactPoints: newPoints,
        };
    });
});
exports.claimReward = functions.https.onCall(async (request) => {
    const auth = request.auth;
    if (!auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be logged in.");
    }
    const { rpClaimed, pointsDeducted } = request.data;
    if (!rpClaimed || !pointsDeducted) {
        throw new functions.https.HttpsError("invalid-argument", "Missing claim details.");
    }
    const uid = auth.uid;
    const studentRef = db.collection("students").doc(uid);
    return db.runTransaction(async (transaction) => {
        const studentDoc = await transaction.get(studentRef);
        if (!studentDoc.exists) {
            throw new functions.https.HttpsError("not-found", "Student document not found.");
        }
        const data = studentDoc.data() || {};
        const walletRP = data.walletRP || 0;
        if (walletRP < rpClaimed) {
            throw new functions.https.HttpsError("failed-precondition", "Insufficient RP in wallet.");
        }
        const newWalletRP = walletRP - rpClaimed;
        transaction.update(studentRef, {
            walletRP: newWalletRP,
        });
        const claimRef = db.collection("claims").doc();
        transaction.set(claimRef, {
            userId: uid,
            rpClaimed: rpClaimed,
            pointsDeducted: pointsDeducted,
            dateTime: admin.firestore.FieldValue.serverTimestamp(),
        });
        return {
            success: true,
            walletRP: newWalletRP,
        };
    });
});
//# sourceMappingURL=index.js.map
import * as functions from "firebase-functions/v2";
import * as admin from "firebase-admin";

admin.initializeApp();
const db = admin.firestore();

const POINTS_PER_SCAN = 10;
const MAX_SCANS_PER_DAY = 5;

interface ScanRequest {
  barcode: string;
}

interface ClaimRequest {
  rpClaimed: number;
  pointsDeducted: number;
}

/**
 * addScan
 * Increments impactPoints and scansToday securely after checking limits.
 */
export const addScan = functions.https.onCall(async (request: functions.https.CallableRequest<ScanRequest>) => {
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

  return db.runTransaction(async (transaction: admin.firestore.Transaction) => {
    const studentDoc = await transaction.get(studentRef);
    if (!studentDoc.exists) {
      throw new functions.https.HttpsError("not-found", "Student document not found.");
    }

    const data = studentDoc.data() || {};
    const scansCount = data.scansToday || 0;
    const lastScanDate = data.lastScanDate || "";

    // Calculate today string (YYYY-MM-DD)
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    let newScansToday = scansCount;
    if (lastScanDate !== todayStr) {
      // Reset daily count if it's a new day
      newScansToday = 0;
    }

    if (newScansToday >= MAX_SCANS_PER_DAY) {
      throw new functions.https.HttpsError("failed-precondition", "Daily scan limit reached.");
    }

    newScansToday += 1;
    const newPoints = (data.impactPoints || 0) + POINTS_PER_SCAN;

    // Update Student
    transaction.update(studentRef, {
      impactPoints: newPoints,
      scansToday: newScansToday,
      lastScanDate: todayStr,
    });

    // Log the Scan Event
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

/**
 * claimReward
 * Deducts walletRP after validates
 */
export const claimReward = functions.https.onCall(async (request: functions.https.CallableRequest<ClaimRequest>) => {
  const auth = request.auth;
  if (!auth) {
    throw new functions.https.HttpsError("unauthenticated", "User must be logged in.");
  }

  const { pointsDeducted } = request.data;
  if (!pointsDeducted) {
    throw new functions.https.HttpsError("invalid-argument", "Missing pointsDeducted.");
  }

  // Calculate securely on server (1 RP = 3 points)
  const rpClaimed = Math.floor(pointsDeducted / 3);
  if (rpClaimed <= 0) {
    throw new functions.https.HttpsError("invalid-argument", "pointsDeducted must yield at least 1 RP.");
  }

  const uid = auth.uid;
  const studentRef = db.collection("students").doc(uid);

  return db.runTransaction(async (transaction: admin.firestore.Transaction) => {
    const studentDoc = await transaction.get(studentRef);
    if (!studentDoc.exists) {
      throw new functions.https.HttpsError("not-found", "Student document not found.");
    }

    const data = studentDoc.data() || {};
    const walletRP = data.walletRP || 0;
    const impactPoints = data.impactPoints || 0;

    if (impactPoints < pointsDeducted) {
      throw new functions.https.HttpsError("failed-precondition", "Insufficient Impact Points.");
    }

    const newWalletRP = walletRP + rpClaimed;
    const newImpactPoints = impactPoints - pointsDeducted;

    transaction.update(studentRef, {
      walletRP: newWalletRP,
      impactPoints: newImpactPoints
    });

    // Log Claim Reference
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

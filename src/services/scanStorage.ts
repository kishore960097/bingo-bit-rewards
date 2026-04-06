import { addDoc, collection, getFirestore, serverTimestamp } from "firebase/firestore";
import { app, auth } from "./firebase";

export const SCAN_REWARD_POINTS = 1;
export const SCAN_IMPACT_POINTS = 10;

function normalizeScanValue(value: string) {
  return String(value || "").trim().toUpperCase();
}

export async function saveScan(binId: string, barcode: string) {
  const currentUser = auth.currentUser;
  if (!currentUser?.uid) {
    throw new Error("AUTH_REQUIRED");
  }

  const normalizedBinId = normalizeScanValue(binId);
  const normalizedBarcode = normalizeScanValue(barcode);

  if (!normalizedBinId || !normalizedBarcode) {
    throw new Error("EMPTY_SCAN");
  }

  try {
    const firestore = getFirestore(app);
    const scanRef = await addDoc(collection(firestore, "scans"), {
      userId: currentUser.uid,
      binId: normalizedBinId,
      barcode: normalizedBarcode,
      points: SCAN_REWARD_POINTS,
      impact: SCAN_IMPACT_POINTS,
      createdAt: serverTimestamp(),
      ipEarned: SCAN_IMPACT_POINTS,
      rpEarned: SCAN_REWARD_POINTS,
    });

    return {
      id: scanRef.id,
      binId: normalizedBinId,
      barcode: normalizedBarcode,
    };
  } catch (error: any) {
    console.error("scan.save.failed", {
      binId: normalizedBinId,
      barcode: normalizedBarcode,
      uid: currentUser.uid,
      code: error?.code || "",
      message: error?.message || String(error || ""),
    });
    throw error;
  }
}

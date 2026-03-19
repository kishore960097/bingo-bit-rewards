import { db } from "./firebase";
import { doc, getDoc, collection, query, where, getDocs, orderBy, limit } from "firebase/firestore";
import { Profile, ScanLog, ClaimLog } from "../types/types";

/**
 * fetchStudentProfile
 * Reads student document and formats to Profile type.
 */
export const fetchStudentProfile = async (uid: string) => {
  const docRef = doc(db, 'students', uid);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    const data = docSnap.data();
    
    // Scans calculations
    const todayStr = new Date().toISOString().split('T')[0];
    const lastScanDate = data.last_scan_date || data.lastScanDate || '';
    const scansForToday = lastScanDate === todayStr ? Number(data.daily_scan_count ?? data.scansToday ?? 0) : 0;

    return {
      profile: {
        id: uid,
        email: data.email || '',
        name: data.fullName || data.name || 'User',
        full_name: data.fullName || data.name || 'User',
        role: data.role || 'student',
        dept: data.dept || 'Engineering',
        year: data.year || 1,
        rollNo: data.rollNo || '',
        roll_no: data.rollNo || '',
        status: data.status || 'active',
        color: data.color || '#0055cc',
        barcode: data.barcode || `BC2026${uid.substring(0,4).toUpperCase()}`
      } as Profile,
      metrics: {
        impactPoints: Number(data.impact_points ?? data.impactPoints ?? 0),
        walletRP: Number(data.reward_points ?? data.walletRP ?? 0),
        scansToday: scansForToday,
        streakDays: data.streakDays || 0,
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

/**
 * fetchRecentScans
 * Fetches recent 10 scans of a user
 */
export const fetchRecentScans = async (uid: string): Promise<ScanLog[]> => {
  const scansQ = query(
    collection(db, 'scans'), 
    where('studentId', '==', uid), 
    orderBy('timestamp', 'desc'), 
    limit(10)
  );
  let scansSnap;
  try {
    scansSnap = await getDocs(scansQ);
  } catch {
    scansSnap = await getDocs(query(
      collection(db, 'scans'),
      where('userId', '==', uid),
      orderBy('scannedAt', 'desc'),
      limit(10)
    ));
  }
  const freshLogs: ScanLog[] = [];
  
  scansSnap.forEach((snap: any) => {
    const d = snap.data();
    freshLogs.push({
      id: snap.id,
      userId: uid,
      barcode: d.barcodeId || d.barcode,
      source: d.source,
      points: d.ipEarned ?? d.points,
      rp_earned: d.rpEarned ?? d.rp_earned ?? 0,
      scannedAt: d.timestamp?.toDate?.()?.toISOString() || d.scannedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
      createdAt: d.timestamp?.toDate?.()?.toISOString() || d.scannedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
      created_at: d.timestamp?.toDate?.()?.toISOString() || d.scannedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
      product_name: d.product_name || d.binName,
      brand: d.brand,
    });
  });
  return freshLogs;
};

/**
 * fetchRecentClaims
 * Fetches recent 10 claims of a user
 */
export const fetchRecentClaims = async (uid: string): Promise<ClaimLog[]> => {
  const claimsQ = query(
    collection(db, 'claims'), 
    where('userId', '==', uid), 
    orderBy('dateTime', 'desc'), 
    limit(10)
  );
  const claimsSnap = await getDocs(claimsQ);
  const freshClaims: ClaimLog[] = [];

  claimsSnap.forEach((snap: any) => {
    const c = snap.data();
    freshClaims.push({
      id: snap.id,
      rpClaimed: c.rpClaimed || 0,
      dateTime: c.dateTime?.toDate?.()?.toISOString() || new Date().toISOString(),
      pointsDeducted: c.pointsDeducted || 0,
    });
  });
  return freshClaims;
};

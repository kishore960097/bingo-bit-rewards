import React, { createContext, useContext, useState, useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { auth, db, functions } from '../services/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as firebaseSignOut, onAuthStateChanged, updateProfile, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, orderBy, limit, increment, addDoc, serverTimestamp } from 'firebase/firestore';
import { saveAuthUser, saveIdentityDetails } from '../services/identity';

export const POINTS_PER_SCAN = 10;
export const POINTS_PER_RP = 10;
export const MAX_SCANS_PER_DAY = 6;
export const MAX_SCANS_PER_BIN = 2;
export const MAX_RP_PER_MONTH = 180;
export const GPS_RADIUS_METERS = 30;
const ADMIN_EMAILS = ['admin@bitsathy.ac.in'];

function isAdminEmail(email?: string | null) {
  return ADMIN_EMAILS.includes(String(email || '').trim().toLowerCase());
}

function isExpectedFirestoreAvailabilityError(error: any) {
  const code = String(error?.code || '').toLowerCase();
  const message = String(error?.message || '').toLowerCase();

  return (
    code.includes('unavailable') ||
    code.includes('failed-precondition') ||
    message.includes('offline') ||
    message.includes('not found') ||
    message.includes("database '(default)' not found")
  );
}

async function getStudentDocByEmail(email: string) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) return null;
  const studentsQ = query(collection(db, 'students'), where('email', '==', normalizedEmail), limit(1));
  const studentsSnap = await getDocs(studentsQ);
  if (studentsSnap.empty) return null;
  return studentsSnap.docs[0];
}

export interface Profile {
  id: string;
  email: string;
  name: string;
  full_name?: string;
  role: 'student' | 'admin' | 'STUDENT' | 'ADMIN';
  dept?: string;
  year?: number | string;
  rollNo?: string;
  roll_no?: string;
  status: string;
  barcode?: string;
  color?: string;
}

import { ScanLog } from '../types/types';
export type { ScanLog };

export interface ClaimLog {
  id: string;
  rpClaimed: number;
  dateTime: string;
  pointsDeducted?: number;
}

interface AppContextType {
  session: { access_token: string; user: { id: string; email: string } } | null;
  profile: Profile | null;
  isHydrating: boolean;
  isConfigured: boolean;
  
  impactPoints: number;
  walletRP: number;
  scansToday: number;
  streakDays: number;
  rpClaimedThisMonth: number;
  
  logs: ScanLog[];
  claims: ClaimLog[];
  justLoggedOut: boolean;
  
  signIn: (email: string, pass: string) => Promise<{ ok: boolean; error?: string }>;
  join: (data: any) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  terminateMyAccount: () => Promise<{ message: string }>;
  
  addScan: (barcodeOrPayload: string | any, sourceOrPayload?: any) => Promise<{ ok: boolean; reason?: string; binName?: string; earnedIp?: number; earnedRp?: number; rewardPoints?: number; dailyScanCount?: number; scansRemaining?: number }>;
  claimRewards: (points: number) => Promise<{ ok: boolean; reason?: string; claimedRp?: number; deductedPoints?: number }>;
  refreshUserData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionObj, setSessionObj] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);
  
  const [impactPoints, setImpactPoints] = useState(0);
  const [walletRP, setWalletRP] = useState(0);
  const [scansToday, setScansToday] = useState(0);
  const [streakDays, setStreakDays] = useState(0);
  const [logs, setLogs] = useState<ScanLog[]>([]);
  const [claims, setClaims] = useState<ClaimLog[]>([]);
  const [justLoggedOut, setJustLoggedOut] = useState(false);

  useEffect(() => {
    let hydrationTimeout = setTimeout(() => {
      setIsHydrating(false);
    }, 1500);

    const unsubscribe = onAuthStateChanged(auth, async (user: FirebaseUser | null) => {
      try {
        if (user) {
          setSessionObj({ access_token: "firebase-managed", user: { id: user.uid, email: user.email || '' } });
          await refreshUserData(user.uid);
        } else {
          setSessionObj(null);
          setProfile(null);
        }
      } catch (err) {
        console.error("Hydration error:", err);
      } finally {
        setIsHydrating(false);
        clearTimeout(hydrationTimeout);
      }
    });
    return () => {
      unsubscribe();
      clearTimeout(hydrationTimeout);
    };
  }, []);

  const refreshUserData = async (uid?: string) => {
    const targetUid = uid || sessionObj?.user?.id;
    if (!targetUid) return;

    try {
      const netState = await NetInfo.fetch();
      if (netState.isConnected === false) {
        return;
      }
    } catch {
      // Proceed with the Firestore read if network state is unavailable.
    }

    try {
      const { fetchStudentProfile, checkIsAdmin, fetchRecentScans, fetchRecentClaims } = await import('../services/data');
      
      // 1. Check Admin status
      const isAdminUser = isAdminEmail(auth.currentUser?.email) || await checkIsAdmin(targetUid);
      if (isAdminUser) {
        setProfile({ id: targetUid, email: auth.currentUser?.email || '', name: auth.currentUser?.displayName || 'Admin', role: 'admin', status: 'active' } as Profile);
        return;
      }

      // 2. Fetch Student Profile & Metrics
      const result = await fetchStudentProfile(targetUid);
      if (result) {
        setProfile(result.profile);
        setImpactPoints(result.metrics.impactPoints);
        setWalletRP(result.metrics.walletRP);
        setScansToday(result.metrics.scansToday);
        setStreakDays(result.metrics.streakDays);

        const todayStr = new Date().toISOString().split('T')[0];
        if (result.metrics.lastScanDate !== todayStr && result.metrics.scansToday > 0) {
          const resetRef = doc(db, 'students', targetUid);
          updateDoc(resetRef, { scansToday: 0, lastScanDate: todayStr }).catch(() => {});
        }

        // 3. Fetch Scans & Claims Logs
        const freshLogs = await fetchRecentScans(targetUid);
        setLogs(freshLogs);

        const freshClaims = await fetchRecentClaims(targetUid);
        setClaims(freshClaims);
      } else {
        // Fallback for new users or missing student documents to bypass loading gate node
        setProfile({
          id: targetUid,
          email: auth.currentUser?.email || '',
          name: auth.currentUser?.displayName || 'User',
          role: 'student',
          status: 'active',
        } as Profile);
      }
    } catch (e: any) {
      if (isExpectedFirestoreAvailabilityError(e)) {
        return;
      }
      console.error("Failed to refresh user data", e);
    }
  };

  const trackAuthEvent = async (
    uid: string,
    payload: {
      type: 'login' | 'join';
      email: string;
      fullName?: string;
    }
  ) => {
    const nowIso = new Date().toISOString();
    const studentRef = doc(db, 'students', uid);
    const updatePayload: Record<string, any> = {
      email: payload.email.toLowerCase(),
      lastSeen: serverTimestamp(),
      updatedAt: serverTimestamp(),
      loginCount: increment(1),
      lastLoginAt: serverTimestamp(),
      lastLoginAtIso: nowIso,
      lastAuthEvent: payload.type,
      passwordResetByAdmin: false,
      passwordResetMessage: '',
    };

    if (payload.fullName) {
      updatePayload.fullName = payload.fullName;
    }

    await setDoc(studentRef, updatePayload, { merge: true });
    await addDoc(collection(db, 'authEvents'), {
      userId: uid,
      email: payload.email.toLowerCase(),
      fullName: payload.fullName || '',
      type: payload.type,
      createdAt: serverTimestamp(),
      createdAtIso: nowIso,
    });
  };

  const signIn = async (email: string, pass: string) => {
    try {
      if (!email.endsWith('@bitsathy.ac.in')) {
        return { ok: false, error: 'Only @bitsathy.ac.in email addresses are allowed.' };
      }
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      setSessionObj({ access_token: "firebase-managed", user: { id: cred.user.uid, email: cred.user.email || email } });
      setProfile((current) => current ?? {
        id: cred.user.uid,
        email: cred.user.email || email,
        name: cred.user.displayName || 'User',
        role: 'student',
        status: 'active',
      } as Profile);
      // Determine role: check admins collection first
      let role: 'student' | 'admin' = isAdminEmail(cred.user.email) ? 'admin' : 'student';
      try {
        const { checkIsAdmin } = await import('../services/data');
        if (role !== 'admin' && await checkIsAdmin(cred.user.uid)) role = 'admin';
      } catch {
        // If admins collection read fails, default to student
      }
      await refreshUserData(cred.user.uid);
      if (role === 'admin') {
        // Ensure profile reflects admin role even if no student doc exists
        setProfile(p => p ? { ...p, role: 'admin' } : {
          id: cred.user.uid,
          email: cred.user.email || email,
          name: cred.user.displayName || 'Admin',
          role: 'admin',
          status: 'active',
        } as Profile);
      }
      await trackAuthEvent(cred.user.uid, {
        type: 'login',
        email: cred.user.email || email,
        fullName: cred.user.displayName || 'User',
      });
      await saveAuthUser({ fullName: cred.user.displayName || 'User', email: cred.user.email || email });
      return { ok: true };
    } catch (error: any) {
      const code = error?.code || '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        try {
          const studentDoc = await getStudentDocByEmail(email);
          const studentData = studentDoc?.data?.();
          if (studentData?.passwordResetByAdmin) {
            return { ok: false, error: studentData?.passwordResetMessage || 'Your password was changed by admin. Please get the new password from admin and sign in again.' };
          }
        } catch {
          // fall through to generic invalid credential message
        }
        return { ok: false, error: 'Incorrect email or password.' };
      }
      if (code === 'auth/user-not-found') {
        return { ok: false, error: 'No account found with this email.' };
      }
      if (code === 'auth/too-many-requests') {
        return { ok: false, error: 'Too many attempts. Try again later.' };
      }
      return { ok: false, error: error.message || 'Login failed.' };
    }
  };

  const join = async (formData: any) => {
    try {
      if (!formData.email.endsWith('@bitsathy.ac.in')) {
         return { ok: false, error: "Only @bitsathy.ac.in emails are allowed" };
      }
      const cred = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      setSessionObj({ access_token: "firebase-managed", user: { id: cred.user.uid, email: cred.user.email || formData.email } });
      setProfile({
        id: cred.user.uid,
        email: cred.user.email || formData.email,
        name: formData.fullName,
        full_name: formData.fullName,
        role: 'student',
        dept: formData.dept || '',
        year: formData.year || 1,
        rollNo: formData.rollNo || '',
        status: 'active',
      } as Profile);
      // Set displayName on the Firebase Auth profile immediately after creation
      await updateProfile(cred.user, { displayName: formData.fullName });
      
      const monthKey = new Date().toISOString().slice(0, 7);
      const today = new Date().toISOString().slice(0, 10);
      const baseStudentRecord = {
        fullName: formData.fullName,
        email: formData.email,
        rollNo: formData.rollNo || '',
        dept: formData.dept || '',
        year: formData.year || 1,
        role: 'student',
        status: 'active',
        createdAtIso: new Date().toISOString(),
        current_month: monthKey,
        last_scan_date: today,
        daily_scan_count: 0,
        bin_scan_counts: {},
        impact_points: 0,
        reward_points: 0,
        impactPoints: 0,
        walletRP: 0,
        scansToday: 0,
        streakDays: 0,
        rpScore: 0,
        color: ['#0055cc', '#28a745', '#e08000', '#d92b2b', '#7e3af2'][Math.floor(Math.random()*5)],
        barcode: `BC2026${cred.user.uid.substring(0,4).toUpperCase()}`
      };
      const userDocRef = doc(db, 'students', cred.user.uid);
      await setDoc(userDocRef, {
        id: cred.user.uid,
        ...baseStudentRecord,
        createdAt: serverTimestamp(),
      });
      await trackAuthEvent(cred.user.uid, {
        type: 'join',
        email: formData.email,
        fullName: formData.fullName,
      });

      await saveAuthUser({ fullName: formData.fullName, email: formData.email });
      await saveIdentityDetails({
        fullName: formData.fullName,
        rollNumber: formData.rollNo || '',
        dept: formData.dept || '',
        year: String(formData.year || ''),
        campusEmail: formData.email
      });
      await refreshUserData(cred.user.uid);
      return { ok: true };
    } catch (error: any) {
      return { ok: false, error: error.message || 'Registration failed' };
    }
  };

  const signOut = async () => {
    setJustLoggedOut(true);
    await firebaseSignOut(auth);
    setSessionObj(null);
    setProfile(null);
    setLogs([]);
    setClaims([]);
    setImpactPoints(0);
    setWalletRP(0);
    setScansToday(0);
    setStreakDays(0);
    setTimeout(() => setJustLoggedOut(false), 2000);
  };

  const terminateMyAccount = async () => {
    await signOut();
    return { message: "Account deleted locally." };
  };



  const addScan = async (barcodeOrPayload: any, sourceOrPayload: any = 'CAMERA') => {
    if (!profile) return { ok: false, reason: "Unauthorized" };
    try {
      const { httpsCallable } = await import('firebase/functions');
      const addScanFn = httpsCallable(functions, 'addScan');
      const payload =
        typeof barcodeOrPayload === 'string'
          ? { barcodeId: barcodeOrPayload, ...sourceOrPayload }
          : barcodeOrPayload;
      const response: any = await addScanFn(payload);
      
      await refreshUserData();
      return {
        ok: true,
        binName: response?.data?.binName,
        earnedIp: response?.data?.ipEarned,
        earnedRp: response?.data?.rpEarned,
        rewardPoints: response?.data?.rewardPoints,
        dailyScanCount: response?.data?.dailyScanCount,
        scansRemaining: response?.data?.scansRemaining,
      };
    } catch (e: any) {
      return { ok: false, reason: e.message };
    }
  };

  const claimRewards = async (_points: number) => {
    return { ok: false, reason: "Reward points are added automatically after each successful scan." };
  };

  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const rpClaimedThisMonth = claims
    .filter((c: ClaimLog) => c.dateTime && c.dateTime.startsWith(monthKey))
    .reduce((acc: number, c: ClaimLog) => acc + c.rpClaimed, 0);

  return (
    <AppContext.Provider value={{
      session: sessionObj, profile, isHydrating, isConfigured: true,
      impactPoints, walletRP, scansToday, streakDays, rpClaimedThisMonth,
      logs, claims, justLoggedOut,
      signIn, join, signOut, terminateMyAccount,
      addScan, claimRewards, refreshUserData,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

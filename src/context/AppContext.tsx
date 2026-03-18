import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db, functions } from '../services/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as firebaseSignOut, onAuthStateChanged, updateProfile, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, orderBy, limit, increment, addDoc, serverTimestamp } from 'firebase/firestore';
import { saveAuthUser, saveIdentityDetails } from '../services/identity';

export const POINTS_PER_SCAN = 10;
export const POINTS_PER_RP = 30;
export const MAX_SCANS_PER_DAY = 5;
export const MAX_RP_PER_MONTH = 500;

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
  
  addScan: (barcode: string, sourceOrPayload?: any) => Promise<{ ok: boolean; reason?: string }>;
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
    }, 5000);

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
      const { fetchStudentProfile, checkIsAdmin, fetchRecentScans, fetchRecentClaims } = await import('../services/data');
      
      // 1. Check Admin status
      const isAdminUser = await checkIsAdmin(targetUid);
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
    } catch (e) {
      console.error("Failed to refresh user data", e);
    }
  };

  const signIn = async (email: string, pass: string) => {
    try {
      if (!email.endsWith('@bitsathy.ac.in')) {
        return { ok: false, error: 'Only @bitsathy.ac.in email addresses are allowed.' };
      }
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      // Determine role: check admins collection first
      let role: 'student' | 'admin' = 'student';
      try {
        const { checkIsAdmin } = await import('../services/data');
        if (await checkIsAdmin(cred.user.uid)) role = 'admin';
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
      await saveAuthUser({ fullName: cred.user.displayName || 'User', email: cred.user.email || email });
      return { ok: true };
    } catch (error: any) {
      const code = error?.code || '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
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
      // Set displayName on the Firebase Auth profile immediately after creation
      await updateProfile(cred.user, { displayName: formData.fullName });
      
      const userDocRef = doc(db, 'students', cred.user.uid);
      await setDoc(userDocRef, {
        fullName: formData.fullName,
        email: formData.email,
        rollNo: formData.rollNo || '',
        dept: formData.dept || '',
        year: formData.year || 1,
        role: 'student',
        status: 'active',
        createdAt: serverTimestamp(),
        impactPoints: 0,
        walletRP: 0,
        scansToday: 0,
        streakDays: 0,
        rpScore: 0,
        color: ['#0055cc', '#28a745', '#e08000', '#d92b2b', '#7e3af2'][Math.floor(Math.random()*5)],
        barcode: `BC2026${cred.user.uid.substring(0,4).toUpperCase()}`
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



  const addScan = async (barcode: string, sourceOrPayload: any = 'CAMERA') => {
    if (!profile) return { ok: false, reason: "Unauthorized" };
    try {
      const { httpsCallable } = await import('firebase/functions');
      const addScanFn = httpsCallable(functions, 'addScan');
      await addScanFn({ barcode });
      
      await refreshUserData();
      return { ok: true };
    } catch (e: any) {
      return { ok: false, reason: e.message };
    }
  };

  const claimRewards = async (points: number) => {
    if (!profile || impactPoints < points) return { ok: false, reason: "Insufficient points" };
    try {
      const { httpsCallable } = await import('firebase/functions');
      const claimRewardFn = httpsCallable(functions, 'claimReward');
      const claimedRp = Math.floor(points / 3);
      
      await claimRewardFn({ rpClaimed: claimedRp, pointsDeducted: points });

      await refreshUserData();
      return { ok: true, claimedRp, deductedPoints: points };
    } catch (e: any) {
      return { ok: false, reason: e.message };
    }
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

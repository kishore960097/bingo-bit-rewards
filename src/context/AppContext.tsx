import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Alert, AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import Constants from 'expo-constants';
import { auth, db, firebaseBootStatus, runFirebasePreflightCheck } from '../services/firebase';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, setDoc, collection, query, where, getDocs, limit, increment, addDoc, serverTimestamp, getDoc, onSnapshot, orderBy } from 'firebase/firestore';
import { saveAuthUser } from '../services/identity';
import { buildStudentDashboardMetrics, fetchStudentActivity, mapStudentScanRecord } from '../services/data';
import { ensureOwnUserProfile, resolveUserProfileTrace } from '../services/userProfiles';
import { addScanDirectFallback } from '../services/directScanFallback';
import {
  MaintenanceState,
  fetchMaintenanceState,
  getNextMaintenanceTransitionAtMs,
  getNextStudentAccessTransitionAtMs,
  resolveMaintenanceState,
  resolveStudentAppAccessState,
  subscribeMaintenanceState,
} from '../services/system';
import {
  AccessDecision,
  AuthPhase,
  getBlockedAccessCopy,
  getPlatformFamily,
  isRoleAllowedOnPlatform,
  normalizeRole,
  resolveAccessDecision,
} from '../services/accessControl';
import { ScanLog, Profile } from '../types/types';
import { normalizeEmail } from '../services/authHelpers';
import { isSuccessfulScanLog, sortLogsByLatest } from '../services/activity';

const ADMIN_EMAIL = 'admin@bitsathy.ac.in';

export const POINTS_PER_SCAN = 10;
export const POINTS_PER_RP = 10;
export const MAX_SCANS_PER_DAY = 6;
export const MAX_SCANS_PER_BIN = 2;
export const MAX_RP_PER_MONTH = 180;
const CONFIG = Constants.expoConfig?.extra || {};

function applyStudentAccessRules(state: MaintenanceState, nowMs = Date.now()) {
  return resolveStudentAppAccessState(state, nowMs);
}

function normalizeScannedBarcode(value: any) {
  return String(value || '')
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
    .trim()
    .replace(/\s+/g, '')
    .toUpperCase();
}

function buildEmptyBinUsage(): BinUsageEntry[] {
  return ['Bin A', 'Bin B', 'Bin C', 'Bin D', 'Bin E'].map((label) => ({
    label,
    count: 0,
    limit: MAX_SCANS_PER_BIN,
    isFull: false,
  }));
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

function isDevBundleLoadError(error: any) {
  const message = String(error?.message || error || '').toLowerCase();
  return message.includes('loadbundlefromserverrequesterror') || message.includes('could not load bundle');
}

function isInactiveStudentRecord(data: any) {
  return String(data?.accountStatus || data?.status || '').toLowerCase() === 'inactive' || data?.isDisabled === true;
}

function isStudentRole(role?: string | null) {
  return normalizeRole(role) === 'student';
}


async function getStudentDocByEmail(email: string) {
  if (!db) return null;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) return null;
  const studentsQ = query(collection(db, 'students'), where('email', '==', normalizedEmail), limit(1));
  const studentsSnap = await getDocs(studentsQ);
  if (studentsSnap.empty) return null;
  return studentsSnap.docs[0];
}

export type { ScanLog, Profile };

type BinUsageEntry = {
  label: string;
  count: number;
  limit: number;
  isFull: boolean;
};

interface AppContextType {
  session: { access_token: string; user: { id: string; email: string } } | null;
  profile: Profile | null;
  accessDecision: AccessDecision;
  authNotice: string | null;
  isHydrating: boolean;
  isConfigured: boolean;
  isRefreshingUserData: boolean;
  isLoadingDashboard: boolean;
  isRefreshingDashboard: boolean;
  hasDashboardData: boolean;
  lastRefreshError: string | null;
  preflightWarnings: string[];
  maintenanceState: MaintenanceState;
  
  impactPoints: number;
  currentMonthImpactPoints: number;
  todayImpactPoints: number;
  walletRP: number;
  scansToday: number;
  streakDays: number;
  rpEarnedThisMonth: number;
  binUsage: BinUsageEntry[];
  
  logs: ScanLog[];
  justLoggedOut: boolean;
  
  signIn: (email: string, pass: string) => Promise<{ ok: boolean; error?: string }>;
  join: (data: any) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  terminateMyAccount: () => Promise<{ message: string }>;
  
  addScan: (barcodeOrPayload: string | any, sourceOrPayload?: any) => Promise<{ ok: boolean; reason?: string; binName?: string; earnedIp?: number; earnedRp?: number; rewardPoints?: number; dailyScanCount?: number; scansRemaining?: number }>;
  refreshUserData: () => Promise<void>;
  touchPresence: (reason?: string) => Promise<void>;
  clearAuthNotice: () => void;
}

const defaultMaintenanceState = resolveMaintenanceState({});

const defaultAppContextValue: AppContextType = {
  session: null,
  profile: null,
  accessDecision: resolveAccessDecision({
    session: null,
    profile: null,
    authPhase: 'unauthenticated',
    maintenanceState: defaultMaintenanceState,
  }),
  authNotice: null,
  isHydrating: false,
  isConfigured: firebaseBootStatus.isConfigured,
  isRefreshingUserData: false,
  isLoadingDashboard: false,
  isRefreshingDashboard: false,
  hasDashboardData: false,
  lastRefreshError: null,
  preflightWarnings: [],
  maintenanceState: defaultMaintenanceState,
  impactPoints: 0,
  currentMonthImpactPoints: 0,
  todayImpactPoints: 0,
  walletRP: 0,
  scansToday: 0,
  streakDays: 0,
  rpEarnedThisMonth: 0,
  binUsage: buildEmptyBinUsage(),
  logs: [],
  justLoggedOut: false,
  signIn: async () => ({ ok: false, error: 'App context not ready.' }),
  join: async () => ({ ok: false, error: 'App context not ready.' }),
  signOut: async () => {},
  terminateMyAccount: async () => ({ message: 'App context not ready.' }),
  addScan: async () => ({ ok: false, reason: 'App context not ready.' }),
  refreshUserData: async () => {},
  touchPresence: async () => {},
  clearAuthNotice: () => {},
};

const AppContext = createContext<AppContextType>(defaultAppContextValue);

const DASHBOARD_VISIBLE_LOADER_DELAY_MS = 250;
const DASHBOARD_REFRESH_TIMEOUT_MS = 8000;
const DASHBOARD_TIMEOUT_ERROR = 'DASHBOARD_REFRESH_TIMEOUT';
const LOGIN_ADMIN_WEB_ONLY_MESSAGE = 'Admin access only available on web';
const LOGIN_STUDENT_MOBILE_ONLY_MESSAGE = 'Student access only available on mobile';
const LOGIN_NETWORK_ERROR_MESSAGE = 'Network error. Please try again.';
const PROFILE_LOAD_ERROR_MESSAGE = 'Unable to load your profile. Please try again.';

function nextResolutionToken(ref: React.MutableRefObject<number>) {
  ref.current += 1;
  return ref.current;
}

function getPlatformAccessDeniedMessage(role?: string | null) {
  return role === 'admin' ? LOGIN_ADMIN_WEB_ONLY_MESSAGE : LOGIN_STUDENT_MOBILE_ONLY_MESSAGE;
}

function normalizeLoginError(error: any) {
  const code = String(error?.code || '').toLowerCase();
  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/user-not-found') {
    return 'Invalid email or password';
  }
  if (
    code === 'auth/network-request-failed' ||
    code.includes('network') ||
    code.includes('unavailable')
  ) {
    return LOGIN_NETWORK_ERROR_MESSAGE;
  }
  if (code === 'auth/user-disabled') {
    return 'Account disabled.';
  }
  if (code === 'auth/invalid-email') {
    return 'Enter a valid campus email address.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Try again later.';
  }
  return String(error?.message || 'Unable to sign in right now. Please try again.');
}

function normalizeSignupError(error: any) {
  const code = String(error?.code || '').toLowerCase();
  if (code === 'auth/email-already-in-use') {
    return 'An account already exists with this email.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters.';
  }
  if (code === 'auth/invalid-email') {
    return 'Enter a valid campus email address.';
  }
  if (
    code === 'auth/network-request-failed' ||
    code.includes('network') ||
    code.includes('unavailable')
  ) {
    return LOGIN_NETWORK_ERROR_MESSAGE;
  }
  return String(error?.message || 'Unable to create your account right now. Please try again.');
}

function normalizeJoinName(value: any) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionObj, setSessionObj] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authPhase, setAuthPhase] = useState<AuthPhase>('booting');
  const [isHydrating, setIsHydrating] = useState(true);
  const [isConfigured, setIsConfigured] = useState(firebaseBootStatus.isConfigured);
  const [isRefreshingUserData, setIsRefreshingUserData] = useState(false);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(false);
  const [isRefreshingDashboard, setIsRefreshingDashboard] = useState(false);
  const [hasDashboardData, setHasDashboardData] = useState(false);
  const [lastRefreshError, setLastRefreshError] = useState<string | null>(null);
  const [preflightWarnings, setPreflightWarnings] = useState<string[]>(firebaseBootStatus.warnings);
  
  const [impactPoints, setImpactPoints] = useState(0);
  const [currentMonthImpactPoints, setCurrentMonthImpactPoints] = useState(0);
  const [todayImpactPoints, setTodayImpactPoints] = useState(0);
  const [walletRP, setWalletRP] = useState(0);
  const [scansToday, setScansToday] = useState(0);
  const [streakDays, setStreakDays] = useState(0);
  const [rpEarnedThisMonth, setRpEarnedThisMonth] = useState(0);
  const [binUsage, setBinUsage] = useState<BinUsageEntry[]>(buildEmptyBinUsage);
  const [logs, setLogs] = useState<ScanLog[]>([]);
  const [justLoggedOut, setJustLoggedOut] = useState(false);
  const [maintenanceState, setMaintenanceState] = useState<MaintenanceState>(resolveMaintenanceState({}));
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const refreshInFlightRef = useRef<Promise<void> | null>(null);
  const refreshUidRef = useRef<string | null>(null);
  const appStateRef = useRef(AppState.currentState);
  const isMountedRef = useRef(true);
  const activeRefreshRequestRef = useRef(0);
  const hasDashboardDataRef = useRef(false);
  const visibleLoaderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshTimeoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maintenanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionResolutionRef = useRef<Promise<{ ok: boolean; error?: string; role?: 'admin' | 'student' | 'faculty' } | undefined> | null>(null);
  const sessionResolutionUidRef = useRef<string | null>(null);
  const authResolutionTokenRef = useRef(0);
  const loginAttemptRef = useRef(0);
  const scanInFlightRef = useRef(false);
  const pendingSignupUidRef = useRef<string | null>(null);
  const seenBroadcastIdsRef = useRef<Set<string>>(new Set());
  const lastPublishedWalletRef = useRef<number>(0);

  const setDashboardDataReady = useCallback((nextValue: boolean) => {
    hasDashboardDataRef.current = nextValue;
    if (isMountedRef.current) {
      setHasDashboardData(nextValue);
    }
  }, []);

  const applyDerivedDashboardState = useCallback((nextLogs: ScanLog[]) => {
    const successfulLogs = sortLogsByLatest(nextLogs.filter(isSuccessfulScanLog));
    const metrics = buildStudentDashboardMetrics(successfulLogs);

    setLogs(successfulLogs);
    setImpactPoints(metrics.impactPoints);
    setCurrentMonthImpactPoints(metrics.currentMonthImpactPoints);
    setTodayImpactPoints(metrics.todayImpactPoints);
    setScansToday(metrics.scansToday);
    setStreakDays(metrics.streakDays);
    setRpEarnedThisMonth(metrics.rpEarnedThisMonth);
    setBinUsage(metrics.binUsage);
    setProfile((current) => current ? ({
      ...current,
      monthImpact: metrics.currentMonthImpactPoints,
      totalScans: metrics.totalScans,
      totalItemsLogged: metrics.totalItemsLogged,
      totalCo2Saved: metrics.totalCo2Saved,
    }) : current);
    setDashboardDataReady(true);
    setLastRefreshError(null);
  }, [setDashboardDataReady]);

  const clearRefreshTimers = useCallback(() => {
    if (visibleLoaderTimerRef.current) {
      clearTimeout(visibleLoaderTimerRef.current);
      visibleLoaderTimerRef.current = null;
    }
    if (refreshTimeoutTimerRef.current) {
      clearTimeout(refreshTimeoutTimerRef.current);
      refreshTimeoutTimerRef.current = null;
    }
  }, []);

  const clearMaintenanceTimer = useCallback(() => {
    if (maintenanceTimerRef.current) {
      clearTimeout(maintenanceTimerRef.current);
      maintenanceTimerRef.current = null;
    }
  }, []);

  const isCurrentRefreshRequest = useCallback((requestId: number) => {
    return isMountedRef.current && activeRefreshRequestRef.current === requestId;
  }, []);

  const finishRefreshState = useCallback((requestId: number) => {
    if (!isCurrentRefreshRequest(requestId)) return;
    activeRefreshRequestRef.current += 1;
    clearRefreshTimers();
    setIsLoadingDashboard(false);
    setIsRefreshingDashboard(false);
    setIsRefreshingUserData(false);
    refreshInFlightRef.current = null;
    refreshUidRef.current = null;
  }, [clearRefreshTimers, isCurrentRefreshRequest]);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  const isResolutionStillCurrent = useCallback((token: number, uid?: string | null) => {
    if (!isMountedRef.current) return false;
    if (authResolutionTokenRef.current !== token) return false;
    if (uid && auth.currentUser?.uid !== uid) return false;
    return true;
  }, []);

  const resolveAuthorizedProfileForUser = useCallback(async (user: FirebaseUser) => {
    const email = normalizeEmail(user.email);
    let profileLookup = await resolveUserProfileTrace(user.uid, email);
    let resolvedProfile = profileLookup.profile;

    if (!resolvedProfile && pendingSignupUidRef.current === user.uid) {
      for (let attempt = 0; attempt < 8; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        profileLookup = await resolveUserProfileTrace(user.uid, email);
        resolvedProfile = profileLookup.profile;
        if (resolvedProfile) {
          break;
        }
      }
    }

    const role = normalizeRole(resolvedProfile?.role) || 'student';

    if (!resolvedProfile || !role) {
      return {
        email,
        approved: null,
        role: 'student' as const,
        message: PROFILE_LOAD_ERROR_MESSAGE,
        approvedState: {
          approved: true,
          approvedUser: null,
          resolvedRole: 'student' as const,
          allowedOnPlatform: true,
          blockReason: null,
          emailNormalized: email,
        },
        profileLookup,
        resolvedProfile: null,
      };
    }

    return {
      email,
      approved: null,
      role,
      message: '',
      approvedState: {
        approved: true,
        approvedUser: null,
        resolvedRole: role,
        allowedOnPlatform: isRoleAllowedOnPlatform(role, getPlatformFamily()),
        blockReason: null,
        emailNormalized: email,
      },
      profileLookup,
      resolvedProfile,
    };
  }, []);

  const resetAuthState = useCallback((notice?: string | null) => {
    nextResolutionToken(authResolutionTokenRef);
    loginAttemptRef.current += 1;
    activeRefreshRequestRef.current += 1;
    clearRefreshTimers();
    clearMaintenanceTimer();
    refreshInFlightRef.current = null;
    refreshUidRef.current = null;
    sessionResolutionRef.current = null;
    sessionResolutionUidRef.current = null;
    seenBroadcastIdsRef.current = new Set();
    setSessionObj(null);
    setProfile(null);
    setAuthPhase('unauthenticated');
    setLogs([]);
    setImpactPoints(0);
    setCurrentMonthImpactPoints(0);
    setTodayImpactPoints(0);
    setWalletRP(0);
    setScansToday(0);
    setStreakDays(0);
    setRpEarnedThisMonth(0);
    setBinUsage(buildEmptyBinUsage());
    setMaintenanceState(resolveMaintenanceState({}));
    setIsLoadingDashboard(false);
    setIsRefreshingDashboard(false);
    setIsRefreshingUserData(false);
    setDashboardDataReady(false);
    setLastRefreshError(null);
    if (notice !== undefined) {
      setAuthNotice(notice);
    }
  }, [clearMaintenanceTimer, clearRefreshTimers, setDashboardDataReady]);

  const clearSessionWithSignOut = useCallback(async (notice: string) => {
    resetAuthState(notice);
    try {
      if (auth) {
        await firebaseSignOut(auth);
      }
    } catch {
      // Ignore sign-out cleanup issues and continue clearing local state.
    }
  }, [resetAuthState]);

  const forceInactiveSignOut = useCallback(async () => {
    const message = 'Your account is inactive. Please contact admin.';
    await clearSessionWithSignOut(message);
    Alert.alert('Account Inactive', message);
  }, [clearSessionWithSignOut]);

  const ensureStudentProfileRecord = useCallback(async (
    uid: string,
    email: string,
    displayName: string
  ) => {
    const normalizedEmail = normalizeEmail(email);
    const normalizedName = normalizeJoinName(displayName || 'Student') || 'Student';
    await setDoc(doc(db, 'students', uid), {
      uid,
      id: uid,
      authUid: uid,
      name: normalizedName,
      fullName: normalizedName,
      email: normalizedEmail,
      campusEmail: normalizedEmail,
      rp: 0,
      walletRP: 0,
      walletRp: 0,
      role: 'student',
      accountStatus: 'active',
      status: 'active',
      isDisabled: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }, []);

  const applyFallbackAuthorizedSession = useCallback(async (
    user: FirebaseUser,
    source: 'hydration' | 'refresh',
    preferredRole?: 'admin' | 'student' | 'faculty' | null,
    approvedUser?: any
  ) => {
    const fallbackEmail = normalizeEmail(user.email || approvedUser?.email || '');
    const fallbackRole = preferredRole || (fallbackEmail === ADMIN_EMAIL ? 'admin' : 'student');
    const fallbackName = normalizeJoinName(
      user.displayName ||
      approvedUser?.fullName ||
      approvedUser?.displayName ||
      'Student'
    ) || 'Student';
    const fallbackStatus = String(approvedUser?.status || 'active').trim() || 'active';
    const fallbackDept = String(approvedUser?.department || '').trim();
    const fallbackRollNo = String(approvedUser?.rollNo || '').trim().toUpperCase();
    const fallbackYear = approvedUser?.year ?? '';
    const fallbackProfile: Profile = {
      id: user.uid,
      email: fallbackEmail,
      emailNormalized: fallbackEmail,
      name: fallbackName,
      displayName: fallbackName,
      full_name: fallbackName,
      role: fallbackRole,
      dept: fallbackDept,
      department: fallbackDept,
      year: fallbackYear,
      rollNo: fallbackRollNo,
      accountStatus: fallbackStatus,
      status: fallbackStatus,
      rp: 0,
      walletRp: 0,
      presenceStatus: 'offline',
    };

    try {
      const existingUserSnap = await getDoc(doc(db, 'users', user.uid));
      const existingUser = existingUserSnap.exists() ? (existingUserSnap.data() || {}) : {};
      const persistedRole = fallbackEmail === ADMIN_EMAIL
        ? 'admin'
        : (normalizeRole(existingUser.role) || null);
      await setDoc(doc(db, 'users', user.uid), {
        id: user.uid,
        uid: user.uid,
        email: fallbackEmail,
        emailNormalized: fallbackEmail,
        name: fallbackName,
        displayName: fallbackName,
        full_name: fallbackName,
        role: persistedRole || fallbackRole,
        status: fallbackStatus,
        dept: fallbackDept,
        department: fallbackDept,
        year: fallbackYear,
        rollNo: fallbackRollNo,
        rp: 0,
        updatedAt: serverTimestamp(),
      }, { merge: true });
    } catch (error) {
      console.log('Fallback profile bootstrap failed:', error);
    }

    setProfile(fallbackProfile);
    setImpactPoints(0);
    setCurrentMonthImpactPoints(0);
    setTodayImpactPoints(0);
    setWalletRP(0);
    setScansToday(0);
    setStreakDays(0);
    setRpEarnedThisMonth(0);
    setBinUsage(buildEmptyBinUsage());
    setLogs([]);
    setMaintenanceState(resolveMaintenanceState({}));
    setSessionObj({ access_token: 'firebase-managed', user: { id: user.uid, email: fallbackEmail } });
    setDashboardDataReady(true);
    setLastRefreshError(null);
    setAuthNotice(null);
    setAuthPhase('authorized');
    if (pendingSignupUidRef.current === user.uid) {
      pendingSignupUidRef.current = null;
    }

    await ensureOwnUserProfile({
      uid: user.uid,
      email: fallbackEmail,
      role: fallbackRole,
      displayName: fallbackName,
      status: fallbackStatus,
      dept: fallbackDept,
      year: fallbackYear,
      rollNo: fallbackRollNo,
    }).catch(() => undefined);

    if (source === 'hydration') {
      trackAuthEvent(user.uid, {
        type: 'login',
        email: fallbackEmail,
        fullName: fallbackName,
        role: fallbackRole,
      }).catch(() => undefined);
      await saveAuthUser({
        fullName: fallbackName,
        email: fallbackEmail,
      }).catch(() => undefined);
    }

    console.log('LOGIN SUCCESS:', user.uid);
    return { ok: true as const, role: fallbackRole };
  }, [setDashboardDataReady]);

  const applyResolvedSession = useCallback(async (
    user: FirebaseUser,
    authorizedState: Awaited<ReturnType<typeof resolveAuthorizedProfileForUser>>,
    source: 'hydration' | 'refresh',
    resolutionToken: number
  ) => {
    if (!isResolutionStillCurrent(resolutionToken, user.uid)) {
      return { ok: false, error: 'stale' as const };
    }
    const resolvedProfile = authorizedState.resolvedProfile;
    const resolvedRole = authorizedState.role;
    const targetUid = user.uid;

    if (!resolvedProfile || !resolvedRole) {
      return applyFallbackAuthorizedSession(
        user,
        source,
        authorizedState.approvedState?.resolvedRole || 'student',
        authorizedState.approved
      );
    }

    if (!isResolutionStillCurrent(resolutionToken, user.uid)) {
      return { ok: false, error: 'stale' as const };
    }

    if (!isRoleAllowedOnPlatform(resolvedRole, getPlatformFamily())) {
      const blockReason = resolvedRole === 'admin' ? 'admin-mobile' : 'student-web';
      await clearSessionWithSignOut(getPlatformAccessDeniedMessage(resolvedRole));
      return { ok: false, error: getPlatformAccessDeniedMessage(resolvedRole) };
    }

    if (!isResolutionStillCurrent(resolutionToken, user.uid)) {
      return { ok: false, error: 'stale' as const };
    }

    if (resolvedRole === 'student') {
      let result = await fetchStudentActivity(targetUid);
      if (!result) {
        console.log("Creating missing profile...");
        try {
          await ensureStudentProfileRecord(
            targetUid,
            user.email || resolvedProfile.email || '',
            resolvedProfile.full_name || resolvedProfile.name || user.displayName || 'Student'
          );
          result = await fetchStudentActivity(targetUid);
        } catch (error) {
          console.log('Missing student profile bootstrap failed:', error);
        }
      }
      if (!result) {
        return applyFallbackAuthorizedSession(
          user,
          source,
          resolvedRole,
          authorizedState.approved || {
            fullName: resolvedProfile.full_name || resolvedProfile.name,
            displayName: resolvedProfile.displayName || resolvedProfile.full_name || resolvedProfile.name,
            email: resolvedProfile.email,
            status: resolvedProfile.status,
            department: resolvedProfile.department || resolvedProfile.dept,
            year: resolvedProfile.year,
            rollNo: resolvedProfile.rollNo || resolvedProfile.roll_no,
          }
        );
      }
      if (!isResolutionStillCurrent(resolutionToken, user.uid)) {
        return { ok: false, error: 'stale' as const };
      }
      if (isInactiveStudentRecord(result.profile)) {
        await forceInactiveSignOut();
        return { ok: false, error: 'Your account is inactive. Please contact admin.' };
      }

      setProfile(result.profile);
      setImpactPoints(result.metrics.impactPoints);
      setCurrentMonthImpactPoints(Number(result.metrics.currentMonthImpactPoints || 0));
      setTodayImpactPoints(result.metrics.todayImpactPoints);
      setScansToday(result.metrics.scansToday);
      setStreakDays(result.metrics.streakDays);
      setRpEarnedThisMonth(result.metrics.rpEarnedThisMonth);
      setBinUsage(result.metrics.binUsage);
      setLogs(result.logs);
      setSessionObj({ access_token: 'firebase-managed', user: { id: targetUid, email: user.email || resolvedProfile.email || '' } });
      setDashboardDataReady(true);
      setLastRefreshError(null);
      setAuthNotice(null);
      setAuthPhase('authorized');
      if (pendingSignupUidRef.current === targetUid) {
        pendingSignupUidRef.current = null;
      }

      await ensureOwnUserProfile({
        uid: targetUid,
        email: result.profile.email,
        role: 'student',
        displayName: result.profile.full_name || result.profile.name || 'Student',
        status: result.profile.status,
        dept: result.profile.dept,
        year: result.profile.year,
        rollNo: result.profile.rollNo,
      }).catch(() => undefined);

      if (source === 'hydration') {
        trackAuthEvent(targetUid, {
          type: 'login',
          email: user.email || result.profile.email,
          fullName: result.profile.full_name || user.displayName || 'User',
          role: resolvedRole,
        }).catch((error) => {
          console.error('Auth event tracking failed after sign in', { uid: targetUid, error });
        });
        await saveAuthUser({
          fullName: result.profile.full_name || user.displayName || 'User',
          email: user.email || result.profile.email,
        });
      }
      console.log('LOGIN SUCCESS:', targetUid);
      return { ok: true as const, role: resolvedRole };
    }

    if (!isResolutionStillCurrent(resolutionToken, user.uid)) {
      return { ok: false, error: 'stale' as const };
    }

    setProfile(resolvedProfile);
    setImpactPoints(0);
    setCurrentMonthImpactPoints(0);
    setTodayImpactPoints(0);
    setWalletRP(0);
    setScansToday(0);
    setStreakDays(0);
    setRpEarnedThisMonth(0);
    setBinUsage(buildEmptyBinUsage());
    setLogs([]);
    setMaintenanceState(resolveMaintenanceState({}));
    setSessionObj({ access_token: 'firebase-managed', user: { id: targetUid, email: user.email || resolvedProfile.email || '' } });
    setDashboardDataReady(true);
    setLastRefreshError(null);
    setAuthNotice(null);
    setAuthPhase('authorized');
    if (pendingSignupUidRef.current === targetUid) {
      pendingSignupUidRef.current = null;
    }

    await ensureOwnUserProfile({
      uid: targetUid,
      email: resolvedProfile.email,
      role: resolvedRole,
      displayName: resolvedProfile.full_name || resolvedProfile.name || 'User',
      status: resolvedProfile.status,
      dept: resolvedProfile.dept,
      year: resolvedProfile.year,
      rollNo: resolvedProfile.rollNo,
    }).catch(() => undefined);

    if (source === 'hydration') {
      trackAuthEvent(targetUid, {
        type: 'login',
        email: user.email || resolvedProfile.email,
        fullName: resolvedProfile.full_name || user.displayName || 'User',
        role: resolvedRole,
      }).catch((error) => {
        console.error('Auth event tracking failed after sign in', { uid: targetUid, error });
      });
      await saveAuthUser({
        fullName: resolvedProfile.full_name || user.displayName || 'User',
        email: user.email || resolvedProfile.email,
      });
    }
    console.log('LOGIN SUCCESS:', targetUid);
    return { ok: true as const, role: resolvedRole };
  }, [applyFallbackAuthorizedSession, clearSessionWithSignOut, forceInactiveSignOut, isResolutionStillCurrent, setDashboardDataReady]);

  const resolveAndApplyAuthSession = useCallback(async (
    user: FirebaseUser,
    source: 'hydration' | 'refresh'
  ) => {
    if (sessionResolutionRef.current && sessionResolutionUidRef.current === user.uid) {
      return sessionResolutionRef.current;
    }
    const resolutionToken = nextResolutionToken(authResolutionTokenRef);

    const task = (async () => {
      if (!isResolutionStillCurrent(resolutionToken, user.uid)) return { ok: false, error: 'stale' as const };
      if (source === 'hydration') {
        setAuthPhase('resolvingProfile');
      }
      try {
        const bootstrapName = normalizeJoinName(user.displayName || 'Student') || 'Student';
        const bootstrapEmail = normalizeEmail(user.email || '');
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userRef);
        if (!userDoc.exists()) {
          await setDoc(userRef, {
            id: user.uid,
            uid: user.uid,
            email: bootstrapEmail,
            emailNormalized: bootstrapEmail,
            name: bootstrapName,
            displayName: bootstrapName,
            full_name: bootstrapName,
            role: 'user',
            status: 'active',
            rp: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }, { merge: true });
        }
        await ensureStudentProfileRecord(user.uid, bootstrapEmail, bootstrapName);
      } catch (error) {
        console.log('Auth bootstrap failed:', error);
      }

      try {
        const authorizedState = await resolveAuthorizedProfileForUser(user);
        if (!isResolutionStillCurrent(resolutionToken, user.uid)) return { ok: false, error: 'stale' as const };
        return applyResolvedSession(user, authorizedState, source, resolutionToken);
      } catch (error) {
        console.log('Auth resolve error:', error);
        if (!isResolutionStillCurrent(resolutionToken, user.uid)) return { ok: false, error: 'stale' as const };
        return applyFallbackAuthorizedSession(user, source, 'student');
      }
    })().finally(() => {
      if (sessionResolutionRef.current === task) {
        sessionResolutionRef.current = null;
        sessionResolutionUidRef.current = null;
      }
    });

    sessionResolutionRef.current = task;
    sessionResolutionUidRef.current = user.uid;
    return task;
  }, [applyFallbackAuthorizedSession, applyResolvedSession, ensureStudentProfileRecord, isResolutionStillCurrent, resolveAuthorizedProfileForUser]);

  const updatePresence = async (
    uid?: string,
    presenceState: 'online' | 'background' | 'offline' = 'online',
    options?: { touchLastSeen?: boolean; reason?: string }
  ) => {
    if (!db) return;
    const targetUid = uid || auth?.currentUser?.uid;
    if (!targetUid || !isStudentRole(profile?.role)) return;

    const payload: Record<string, any> = {
      isOnline: presenceState === 'online',
      presenceState,
      presenceUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (presenceState === 'online') {
      payload.lastHeartbeatAt = serverTimestamp();
      if (options?.touchLastSeen !== false) {
        payload.lastSeen = serverTimestamp();
      }
    }

    if (options?.reason) {
      payload.lastPresenceReason = options.reason;
    }

    try {
      await setDoc(doc(db, 'students', targetUid), payload, { merge: true });
    } catch (error) {
      console.error('Presence update failed', {
        uid: targetUid,
        presenceState,
        reason: options?.reason || '',
        error,
      });
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      activeRefreshRequestRef.current += 1;
      clearRefreshTimers();
      clearMaintenanceTimer();
    };
  }, [clearMaintenanceTimer, clearRefreshTimers]);

  useEffect(() => {
    let mounted = true;
    runFirebasePreflightCheck()
      .then((result) => {
        if (!mounted) return;
        setIsConfigured(result.ok);
        setPreflightWarnings(result.warnings);
      })
      .catch((error) => {
        if (!mounted) return;
        console.error("Firebase preflight failed", error);
        setIsConfigured(false);
        setPreflightWarnings((current) => current.concat("Firebase preflight check failed."));
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    console.log('Auth phase:', authPhase);
    const needsTimeout =
      authPhase === 'booting' ||
      authPhase === 'authenticating' ||
      authPhase === 'resolvingProfile';
    if (!needsTimeout) {
      return;
    }

    const timer = setTimeout(() => {
      if (!isMountedRef.current) return;
      console.log('Auth timeout fallback');
      setAuthPhase('unauthenticated');
      setIsHydrating(false);
      setAuthNotice((current) => current || 'Startup is taking longer than expected. Please sign in again.');
    }, 4000);

    return () => clearTimeout(timer);
  }, [authPhase]);

  useEffect(() => {
    if (!auth) {
      console.log('User:', null);
      setAuthPhase('unauthenticated');
      setIsHydrating(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (user: FirebaseUser | null) => {
      console.log('AUTH STATE CHANGED:', user?.uid || null);
      try {
        if (user) {
          const bootstrapEmail = normalizeEmail(user.email || '');
          const bootstrapName = normalizeJoinName(user.displayName || 'Student') || 'Student';
          try {
            const userRef = doc(db, 'users', user.uid);
            const userSnap = await getDoc(userRef);
            if (!userSnap.exists()) {
              await setDoc(userRef, {
                uid: user.uid,
                email: bootstrapEmail,
                emailNormalized: bootstrapEmail,
                name: bootstrapName,
                displayName: bootstrapName,
                full_name: bootstrapName,
                rp: 0,
                createdAt: Date.now(),
                updatedAt: serverTimestamp(),
              }, { merge: true });
            }
          } catch (profileError) {
            console.log('PROFILE ERROR:', profileError);
          }

          try {
            await resolveAndApplyAuthSession(user, 'hydration');
          } catch (profileError) {
            console.log('PROFILE ERROR:', profileError);
            await applyFallbackAuthorizedSession(user, 'hydration', 'student');
          }
        } else {
          resetAuthState(undefined);
        }
      } catch (err) {
        console.log('PROFILE ERROR:', err);
        if (user) {
          await applyFallbackAuthorizedSession(user, 'hydration', 'student');
        } else {
          resetAuthState(undefined);
        }
      } finally {
        setIsHydrating(false);
      }
    });
    return () => {
      unsubscribe();
    };
  }, [applyFallbackAuthorizedSession, resetAuthState, resolveAndApplyAuthSession]);

  useEffect(() => {
    const uid = sessionObj?.user?.id;
    if (!uid || !isStudentRole(profile?.role)) return;

    const unsub = onSnapshot(doc(db, 'students', uid), async (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() || {};
      if (isInactiveStudentRecord(data)) {
        await forceInactiveSignOut();
        return;
      }
      setProfile((current) => current ? ({
        ...current,
        presenceStatus: String(data.presenceStatus || data.presenceState || current.presenceStatus || 'offline'),
      }) : current);
    });

    return () => unsub();
  }, [forceInactiveSignOut, profile?.role, sessionObj?.user?.id]);

  useEffect(() => {
    const uid = sessionObj?.user?.id;
    if (!uid || !isStudentRole(profile?.role)) {
      setBinUsage(buildEmptyBinUsage());
      return;
    }

    const userRef = doc(db, 'users', uid);
    const studentRef = doc(db, 'students', uid);
    let latestUserData: Record<string, any> = {};
    let latestStudentData: Record<string, any> = {};

    const publishWalletState = () => {
      const nextRp = Math.max(
        Number(
          latestUserData.rp ??
          latestUserData.walletRP ??
          latestUserData.walletRp ??
          0
        ) || 0,
        Number(
          latestStudentData.walletRP ??
          latestStudentData.walletRp ??
          latestStudentData.reward_points ??
          latestStudentData.rewardPoints ??
          latestStudentData.rp ??
          0
        ) || 0
      );
      const nextPresence =
        String(
          latestStudentData.presenceStatus ||
          latestStudentData.presenceState ||
          latestUserData.presenceStatus ||
          latestUserData.presenceState ||
          profile?.presenceStatus ||
          'offline'
        ).trim() || 'offline';
      setProfile((current) => current ? ({
        ...current,
        walletRp: nextRp,
        presenceStatus: nextPresence,
      }) : current);
      if (lastPublishedWalletRef.current !== nextRp) {
        if (__DEV__) {
          console.log('RP Updated:', nextRp);
        }
        lastPublishedWalletRef.current = nextRp;
        setWalletRP(nextRp);
      }
    };

    const unsubUser = onSnapshot(userRef, (snap) => {
      latestUserData = snap.exists() ? (snap.data() || {}) : {};
      publishWalletState();
    });

    const unsubStudent = onSnapshot(studentRef, (snap) => {
      latestStudentData = snap.exists() ? (snap.data() || {}) : {};
      publishWalletState();
    });

    return () => {
      unsubUser();
      unsubStudent();
    };
  }, [profile?.presenceStatus, profile?.role, sessionObj?.user?.id]);

  useEffect(() => {
    const uid = sessionObj?.user?.id;
    if (!uid || !isStudentRole(profile?.role)) {
      setLogs([]);
      setImpactPoints(0);
      setCurrentMonthImpactPoints(0);
      setTodayImpactPoints(0);
      setWalletRP(0);
      setScansToday(0);
      setStreakDays(0);
      setRpEarnedThisMonth(0);
      setBinUsage(buildEmptyBinUsage());
      return;
    }

    const docsById = new Map<string, ScanLog>();

    const publishCombinedLogs = () => {
      applyDerivedDashboardState(Array.from(docsById.values()));
    };

    const buildSnapshotHandler = () => (snapshot: any) => {
      snapshot.docs.forEach((scanDoc: any) => {
        docsById.set(scanDoc.id, mapStudentScanRecord(uid, scanDoc.id, scanDoc.data() || {}));
      });

      snapshot.docChanges().forEach((change: any) => {
        if (change.type === 'removed') {
          docsById.delete(change.doc.id);
        }
      });

      publishCombinedLogs();
    };

    const handleSnapshotError = (error: any) => {
      if (!isExpectedFirestoreAvailabilityError(error)) {
        console.warn('Student scans subscription failed', error);
      }
    };

    const unsubByStudentId = onSnapshot(
      query(collection(db, 'scans'), where('studentId', '==', uid)),
      buildSnapshotHandler(),
      handleSnapshotError
    );
    const unsubByUserId = onSnapshot(
      query(collection(db, 'scans'), where('userId', '==', uid)),
      buildSnapshotHandler(),
      handleSnapshotError
    );

    return () => {
      unsubByStudentId();
      unsubByUserId();
    };
  }, [applyDerivedDashboardState, profile?.role, sessionObj?.user?.id]);

  useEffect(() => {
    const uid = sessionObj?.user?.id;
    if (!uid || !isStudentRole(profile?.role)) {
      clearMaintenanceTimer();
      setMaintenanceState(resolveMaintenanceState({}));
      return;
    }

    const unsub = subscribeMaintenanceState(
      (nextState) => setMaintenanceState(applyStudentAccessRules(nextState)),
      (error) => {
        if (!isExpectedFirestoreAvailabilityError(error)) {
          console.warn('Maintenance subscription failed', error);
        }
      }
    );

    return () => unsub();
  }, [clearMaintenanceTimer, profile?.role, sessionObj?.user?.id]);

  useEffect(() => {
    const uid = sessionObj?.user?.id;
    if (!uid || !isStudentRole(profile?.role)) {
      seenBroadcastIdsRef.current = new Set();
      return;
    }

    const unsub = onSnapshot(
      query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(1)),
      (snapshot) => {
        const latest = snapshot.docs[0];
        if (!latest) return;
        if (seenBroadcastIdsRef.current.has(latest.id)) return;
        const data = latest.data() || {};
        const title = String(data.title || '').trim();
        const type = String(data.type || '').trim().toLowerCase();
        if (title !== 'Admin Broadcast' && type !== 'broadcast') return;
        const message = String(data.message || data.desc || '').trim();
        if (!message) return;
        seenBroadcastIdsRef.current.add(latest.id);
        Alert.alert('Broadcast', message);
      },
      (error) => {
        if (!isExpectedFirestoreAvailabilityError(error)) {
          console.warn('Broadcast subscription failed', error);
        }
      }
    );

    return () => unsub();
  }, [profile?.role, sessionObj?.user?.id]);

  const refreshMaintenance = useCallback(async () => {
    const uid = sessionObj?.user?.id;
    if (!uid || !isStudentRole(profile?.role)) {
      const emptyState = resolveMaintenanceState({});
      setMaintenanceState(emptyState);
      return emptyState;
    }
    try {
      const nextState = applyStudentAccessRules(await fetchMaintenanceState());
      if (isMountedRef.current) {
        setMaintenanceState(nextState);
      }
      return nextState;
    } catch (error) {
      if (!isExpectedFirestoreAvailabilityError(error)) {
        console.warn('Maintenance refresh failed', error);
      }
      return maintenanceState;
    }
  }, [maintenanceState, profile?.role, sessionObj?.user?.id]);

  useEffect(() => {
    const uid = sessionObj?.user?.id;
    if (!uid || !isStudentRole(profile?.role)) {
      clearMaintenanceTimer();
      return;
    }

    clearMaintenanceTimer();
    const maintenanceTransitionAt = getNextMaintenanceTransitionAtMs(maintenanceState.config);
    const studentAccessTransitionAt = getNextStudentAccessTransitionAtMs();
    const nextTransitionAt = [maintenanceTransitionAt, studentAccessTransitionAt]
      .filter((value): value is number => typeof value === 'number' && value > 0)
      .sort((a, b) => a - b)[0] ?? null;
    if (!nextTransitionAt) return;

    const delay = Math.max(250, Math.min(nextTransitionAt - Date.now() + 250, 2147483647));
    maintenanceTimerRef.current = setTimeout(() => {
      if (!isMountedRef.current) return;
      setMaintenanceState((current) => applyStudentAccessRules(resolveMaintenanceState(current.config)));
      refreshMaintenance();
    }, delay);

    return () => clearMaintenanceTimer();
  }, [clearMaintenanceTimer, maintenanceState.config, profile?.role, refreshMaintenance, sessionObj?.user?.id]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      appStateRef.current = state;
      if (state === 'active' && auth?.currentUser?.uid) {
        updatePresence(auth.currentUser.uid, 'online', { reason: 'app-active' });
        refreshUserData(auth.currentUser.uid);
        refreshMaintenance();
      } else if ((state === 'background' || state === 'inactive') && auth?.currentUser?.uid) {
        updatePresence(auth.currentUser.uid, 'offline', { touchLastSeen: false, reason: `app-${state}` });
      }
    });
    return () => sub.remove();
  }, [refreshMaintenance, sessionObj?.user?.id]);

  useEffect(() => {
    const uid = sessionObj?.user?.id;
    if (!uid || !isStudentRole(profile?.role)) return;
    updatePresence(uid, 'online', { reason: 'session-start' });
    const timer = setInterval(() => {
      if (appStateRef.current === 'active') {
        updatePresence(uid, 'online', { reason: 'heartbeat' });
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [profile?.role, sessionObj?.user?.id]);

  const refreshUserData = useCallback(async (uid?: string) => {
    const targetUid = uid || sessionObj?.user?.id;
    if (!targetUid) return;
    if (refreshInFlightRef.current && refreshUidRef.current === targetUid) {
      return refreshInFlightRef.current;
    }

    const requestId = activeRefreshRequestRef.current + 1;
    activeRefreshRequestRef.current = requestId;
    clearRefreshTimers();

    const hadDashboardData = hasDashboardDataRef.current;
    if (isMountedRef.current) {
      setIsRefreshingUserData(true);
      if (hadDashboardData) {
        setIsLoadingDashboard(false);
        setIsRefreshingDashboard(true);
      } else {
        setIsRefreshingDashboard(false);
        setIsLoadingDashboard(false);
        visibleLoaderTimerRef.current = setTimeout(() => {
          if (isCurrentRefreshRequest(requestId) && !hasDashboardDataRef.current) {
            setIsLoadingDashboard(true);
          }
        }, DASHBOARD_VISIBLE_LOADER_DELAY_MS);
      }
    }

    const refreshTask = (async () => {
      setIsRefreshingUserData(true);
      try {
        await Promise.race([
          (async () => {
            try {
              const netState = await NetInfo.fetch();
              if (netState.isConnected === false) {
                if (!isCurrentRefreshRequest(requestId)) return;
                setLastRefreshError((current) => current || (hadDashboardData
                  ? 'Offline. Showing the last synced dashboard data.'
                  : 'Offline. Connect to the internet to load your dashboard.'));
                return;
              }
            } catch {
              // Proceed with the refresh if network state is unavailable.
            }

            const currentUser = auth?.currentUser;
            if (!currentUser || currentUser.uid !== targetUid) {
              await clearSessionWithSignOut('Your session is no longer valid. Please sign in again.');
              return;
            }

            await resolveAndApplyAuthSession(currentUser, 'refresh');
            if (!isCurrentRefreshRequest(requestId)) return;
            setLastRefreshError(null);
          })(),
          new Promise((_, reject) => {
            refreshTimeoutTimerRef.current = setTimeout(() => {
              reject(new Error(DASHBOARD_TIMEOUT_ERROR));
            }, DASHBOARD_REFRESH_TIMEOUT_MS);
          }),
        ]);
      } catch (e: any) {
            if (!isCurrentRefreshRequest(requestId)) return;
        if (String(e?.message || '') === DASHBOARD_TIMEOUT_ERROR) {
          setLastRefreshError(
            hadDashboardData
              ? 'Showing last saved data while the dashboard refresh is taking longer than expected.'
              : 'Dashboard is taking longer than expected to load. Check your connection and try again.'
          );
          return;
        }
        if (isExpectedFirestoreAvailabilityError(e)) {
          setLastRefreshError((current) => current || (hadDashboardData
            ? 'Network issue while refreshing data. Showing the last synced values.'
            : 'Network issue while loading your dashboard. Please try again.'));
          return;
        }
        if (isDevBundleLoadError(e)) {
          console.warn('Development bundle reload failed during refresh; keeping the last known user data.', e);
          setLastRefreshError((current) => current || 'Development bundle reload failed. Existing user data has been kept.');
          return;
        }
        console.error('User data refresh failed', {
          uid: targetUid,
          code: e?.code || '',
          message: e?.message || String(e || ''),
        });
        setLastRefreshError('Failed to refresh user data. Please try again.');
      } finally {
        finishRefreshState(requestId);
      }
    })();

    refreshUidRef.current = targetUid;
    refreshInFlightRef.current = refreshTask;
    return refreshTask;
  }, [clearRefreshTimers, clearSessionWithSignOut, finishRefreshState, isCurrentRefreshRequest, resolveAndApplyAuthSession, sessionObj?.user?.id]);

  const trackAuthEvent = async (
    uid: string,
    payload: {
      type: 'login' | 'join';
      email: string;
      fullName?: string;
      role?: string;
    }
  ) => {
    const nowIso = new Date().toISOString();
    const updatePayload: Record<string, any> = {
      updatedAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
      lastLoginAtIso: nowIso,
      lastAuthEvent: payload.type,
    };

    if (payload.fullName) {
      updatePayload.displayName = payload.fullName;
    }

    const role = normalizeRole(payload.role) || 'student';
    const writes: Promise<any>[] = [
      addDoc(collection(db, 'authEvents'), {
        userId: uid,
        email: payload.email.toLowerCase(),
        fullName: payload.fullName || '',
        type: payload.type,
        role,
        createdAt: serverTimestamp(),
        createdAtIso: nowIso,
      }),
      ensureOwnUserProfile({
        uid,
        email: payload.email,
        role,
        displayName: payload.fullName || 'User',
        status: 'active',
      }),
    ];

    if (role === 'student') {
      const studentRef = doc(db, 'students', uid);
      writes.push(
        setDoc(studentRef, {
          email: payload.email.toLowerCase(),
          lastSeen: serverTimestamp(),
          loginCount: increment(1),
          passwordResetByAdmin: false,
          passwordResetMessage: '',
          ...updatePayload,
          ...(payload.fullName ? { fullName: payload.fullName } : {}),
        }, { merge: true })
      );
    }

    await Promise.allSettled([
      ...writes,
    ]);
    if (role === 'student') {
      await updatePresence(uid, 'online', { reason: payload.type });
    }
  };

  const signIn = async (email: string, pass: string) => {
    const normalizedSignInEmail = String(email || '').trim().toLowerCase();
    const loginAttemptId = ++loginAttemptRef.current;

    try {
      if (!auth || !db) {
        return { ok: false, error: 'Firebase not configured' };
      }
      setLastRefreshError(null);
      setAuthNotice(null);
    if (!normalizedSignInEmail) {
      return { ok: false, error: 'Enter your email.' };
    }
    if (!pass.trim()) {
      return { ok: false, error: 'Enter your password.' };
    }
    await signInWithEmailAndPassword(auth, normalizedSignInEmail, pass);
      if (loginAttemptRef.current !== loginAttemptId) {
        return { ok: false, error: '' };
      }
      return { ok: true };
    } catch (error: any) {
      if (loginAttemptRef.current !== loginAttemptId) {
        return { ok: false, error: '' };
      }
      console.log('LOGIN ERROR:', error);
      const code = String(error?.code || '');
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
        return { ok: false, error: 'Invalid email or password' };
      }
      return { ok: false, error: normalizeLoginError(error) };
    }
  };

  const join = async (data: any) => {
    const fullName = normalizeJoinName(data?.name);
    const email = String(data?.email || '').trim().toLowerCase();
    const password = String(data?.password || '');

    try {
      if (!auth || !db) {
        return { ok: false, error: 'Firebase not configured' };
      }

      setLastRefreshError(null);
      setAuthNotice(null);

      if (!fullName) {
        return { ok: false, error: 'Enter your name.' };
      }
      if (!email) {
        return { ok: false, error: 'Enter your email.' };
      }
      if (password.trim().length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' };
      }

      const created = await createUserWithEmailAndPassword(auth, email, password);
      pendingSignupUidRef.current = created.user.uid;

      try {
        await updateProfile(created.user, { displayName: fullName });
      } catch (error) {
        console.log('Join profile update failed:', error);
      }

      await setDoc(doc(db, 'users', created.user.uid), {
        id: created.user.uid,
        uid: created.user.uid,
        email,
        emailNormalized: email,
        name: fullName || 'Student',
        displayName: fullName || 'Student',
        full_name: fullName || 'Student',
        role: 'user',
        status: 'active',
        dept: '',
        department: '',
        year: '',
        rollNo: '',
        rp: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });

      await setDoc(doc(db, 'students', created.user.uid), {
        uid: created.user.uid,
        id: created.user.uid,
        authUid: created.user.uid,
        name: fullName || 'Student',
        fullName: fullName || 'Student',
        email,
        campusEmail: email,
        rp: 0,
        walletRP: 0,
        walletRp: 0,
        role: 'student',
        accountStatus: 'active',
        status: 'active',
        isDisabled: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });

      await trackAuthEvent(created.user.uid, {
        type: 'join',
        email,
        fullName,
        role: 'student',
      });

      await saveAuthUser({
        fullName,
        email,
      });

      console.log('LOGIN SUCCESS:', created.user.uid);
      return { ok: true };
    } catch (error: any) {
      console.log('SIGNUP ERROR:', error);
      console.error('Join failed', {
        code: error?.code || '',
        message: error?.message || String(error || ''),
      });
      return { ok: false, error: normalizeSignupError(error) };
    }
  };

  const signOut = async () => {
    nextResolutionToken(authResolutionTokenRef);
    loginAttemptRef.current += 1;
    setJustLoggedOut(true);
    resetAuthState(null);
    try {
      await updatePresence(auth?.currentUser?.uid, 'offline', { touchLastSeen: false, reason: 'sign-out' });
    } catch {
      // Ignore presence cleanup issues during sign out.
    }
    try {
      if (auth) {
        await firebaseSignOut(auth);
      }
    } catch {
      // Local state is already cleared above.
    }
    setTimeout(() => setJustLoggedOut(false), 2000);
  };

  const terminateMyAccount = async () => {
    await signOut();
    return { message: "Signed out from this device. Account deletion is not enabled in this app yet." };
  };
  const touchPresence = async (reason = 'navigation') => {
    try {
      const user = auth?.currentUser;
      if (!user || !user.uid) return;
      if (!isStudentRole(profile?.role)) return;
      await updatePresence(user.uid, 'online', { reason });
    } catch (error) {
      console.log('touchPresence crash:', error);
    }
  };
  const addScan = async (barcodeOrPayload: any, sourceOrPayload?: any) => {
    if (!profile) return { ok: false, reason: "Unauthorized" };
    if (!isStudentRole(profile.role)) return { ok: false, reason: "READ_ONLY_ROLE" };
    if (scanInFlightRef.current) return { ok: false, reason: "SCAN_IN_PROGRESS" };
    if (isInactiveStudentRecord(profile)) {
      await forceInactiveSignOut();
      return { ok: false, reason: "ACCOUNT_INACTIVE" };
    }
    scanInFlightRef.current = true;
    if (maintenanceState.active) {
      scanInFlightRef.current = false;
      return { ok: false, reason: "MAINTENANCE_ACTIVE" };
    }
    try {
      const latestMaintenanceState = await refreshMaintenance();
      if (latestMaintenanceState?.active) {
        return { ok: false, reason: "MAINTENANCE_ACTIVE" };
      }
      const payload = typeof barcodeOrPayload === 'string'
        ? {
            barcodeId: barcodeOrPayload,
            ...(sourceOrPayload && typeof sourceOrPayload === 'object' ? sourceOrPayload : {}),
          }
        : barcodeOrPayload;
      const rawBarcode = String(payload?.barcodeId || '');
      const normalizedBarcode = rawBarcode.replace(/[^0-9]/g, '');
      const normalizedBinId = String(payload?.binId || '').trim().toUpperCase();
      if (!normalizedBinId || !normalizedBarcode) {
        return { ok: false, reason: 'EMPTY_SCAN' };
      }
      if (normalizedBarcode.length < 8 || normalizedBarcode.length > 14) {
        return { ok: false, reason: 'INVALID_BARCODE' };
      }

      const saveResult = await addScanDirectFallback({
        uid: profile.id,
        email: profile.email,
        binId: normalizedBinId,
        manualBinId: normalizedBinId,
        barcodeId: normalizedBarcode,
      });

      if (!saveResult.ok) {
        return { ok: false, reason: saveResult.reason };
      }

      await refreshUserData();
      await updatePresence(profile.id, 'online', { reason: 'scan-success' });

      return {
        ok: true,
        binName: saveResult.binName,
        earnedIp: saveResult.earnedIp,
        earnedRp: saveResult.earnedRp,
        rewardPoints: saveResult.rewardPoints,
        dailyScanCount: saveResult.dailyScanCount,
        scansRemaining: saveResult.scansRemaining,
      };
    } catch (e: any) {
      const message = String(e?.details || e?.message || e?.code || '');
      if (message.includes('EMPTY_SCAN')) {
        return { ok: false, reason: 'EMPTY_SCAN' };
      } else if (message.includes('BARCODE_ALREADY_USED')) {
        return { ok: false, reason: 'BARCODE_ALREADY_USED' };
      } else {
        console.error('barcode.claim.transactionFailed', { message });
      }
      if (message.includes('ACCOUNT_INACTIVE')) {
        await forceInactiveSignOut();
      }
      return { ok: false, reason: message || 'SCAN_SAVE_FAILED' };
    } finally {
      scanInFlightRef.current = false;
    }
  };

  const accessDecision = useMemo(() => {
    return resolveAccessDecision({
      session: sessionObj,
      profile,
      authPhase,
      maintenanceState,
    });
  }, [authPhase, maintenanceState, profile, sessionObj]);

  return (
    <AppContext.Provider value={{
      session: sessionObj, profile, accessDecision, authNotice, isHydrating, isConfigured, isRefreshingUserData, isLoadingDashboard, isRefreshingDashboard, hasDashboardData, lastRefreshError, preflightWarnings,
      maintenanceState,
      impactPoints, currentMonthImpactPoints, todayImpactPoints, walletRP, scansToday, streakDays, rpEarnedThisMonth, binUsage,
      logs, justLoggedOut,
      signIn, join, signOut, terminateMyAccount,
      addScan, refreshUserData, touchPresence, clearAuthNotice,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    console.log('AppContext missing, using fallback');
    return defaultAppContextValue;
  }
  return context;
};

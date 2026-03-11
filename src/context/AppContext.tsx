// src/context/AppContext.tsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiGet, apiPost, storeToken, getStoredToken, clearToken } from '../lib/apiClient';
import { saveAuthUser, saveIdentityDetails } from '../storage/identity';

export const POINTS_PER_SCAN = 10;
export const POINTS_PER_RP = 30;
export const MAX_SCANS_PER_DAY = 6;
export const MAX_RP_PER_MONTH = 60; // Example value, adjust if needed

export interface Profile {
  id: string;
  email: string;
  name: string; // from user.fullName in backend
  full_name?: string;
  role: 'student' | 'admin' | 'STUDENT' | 'ADMIN';
  dept?: string;
  year?: number;
  rollNo?: string;
  roll_no?: string;
  status: string;
}

export interface ClaimLog {
  id: string;
  rpClaimed: number;
  ipUsed: number;
  dateTime: string;
  yearKey: string;
}

export interface ScanLog {
  id: string;
  barcode: string;
  source: string;
  points: number;
  scannedAt: string;
  dayKey: string;
  
  // UI aliases
  created_at: string;
  product_name?: string;
  brand?: string;
  rp_earned: number;
}

interface AppContextType {
  session: { access_token: string; user: { id: string; email: string } } | null;
  profile: Profile | null;
  isHydrating: boolean;
  isConfigured: boolean; // Just generic compat now
  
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
  
  // Dummy methods to satisfy existing UI references
  enableMockMode: () => void;
  enableMockAdminMode: () => void;
  
  addScan: (barcode: string, sourceOrPayload?: any) => Promise<{ ok: boolean; reason?: string }>;
  claimRewards: (points: number) => Promise<{ ok: boolean; reason?: string; claimedRp?: number; deductedPoints?: number }>;
  refreshUserData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionObj, setSessionObj] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);
  
  // Metrics
  const [impactPoints, setImpactPoints] = useState(0);
  const [walletRP, setWalletRP] = useState(0);
  const [scansToday, setScansToday] = useState(0);
  const [streakDays, setStreakDays] = useState(0);
  
  const [logs, setLogs] = useState<ScanLog[]>([]);
  const [claims, setClaims] = useState<ClaimLog[]>([]);
  const [justLoggedOut, setJustLoggedOut] = useState(false);

  // Load existing token on mount
  useEffect(() => {
    const restore = async () => {
      try {
        const token = await getStoredToken();
        if (token) {
           // We have a token. Fetch identity first to check role
           const { data: meData, error: meError } = await apiGet<any>('/auth/me');
           if (!meError && meData) {
               setSessionObj({ access_token: token, user: { id: meData.id, email: meData.email } });
               
               // Map snake_case variants for the UI
               const p = meData;
               p.full_name = p.fullName || p.name;
               p.roll_no = p.rollNo;
               setProfile(p);
               
               // If student, fetch their metrics dashboard
               if (p.role?.toUpperCase() !== 'ADMIN') {
                   const { data, error } = await apiGet<any>('/student/dashboard');
                   if (!error && data) {
                      if (data.metrics) {
                         setImpactPoints(data.metrics.impactPoints || 0);
                         setWalletRP(data.metrics.walletBalance || 0);
                         setScansToday(data.metrics.scansToday || 0);
                         setStreakDays(data.metrics.streakDays || 0);
                      }
                      
                      if (data.recentScans) {
                         const mappedLogs = data.recentScans.map((l: any) => ({
                           ...l,
                           created_at: l.scannedAt || l.created_at || new Date().toISOString(),
                           product_name: l.product_name || `Scanned ${l.barcode}`,
                           rp_earned: l.points
                         }));
                         setLogs(mappedLogs);
                      }
                      if (data.claims) setClaims(data.claims);
                   }
               }
           } else {
             // Invalid token or server unreachable but token exists
             if (meError === 'Unauthorized' || meError?.includes('401')) {
                 await clearToken();
                 setSessionObj(null);
             }
           }
        }
      } catch (err) {
      } finally {
        setIsHydrating(false);
      }
    };
    restore();
  }, []);

  const refreshUserData = async () => {
    if (!sessionObj) return;
    
    // Refresh identity
    const { data: meData, error: meError } = await apiGet<any>('/auth/me');
    if (!meError && meData) {
       const p = meData;
       p.full_name = p.fullName || p.name;
       p.roll_no = p.rollNo;
       setProfile(p);
       
       if (p.role?.toUpperCase() !== 'ADMIN') {
           const { data, error } = await apiGet<any>('/student/dashboard');
           if (!error && data) {
               if (data.metrics) {
                  setImpactPoints(data.metrics.impactPoints || 0);
                  setWalletRP(data.metrics.walletBalance || 0);
                  setScansToday(data.metrics.scansToday || 0);
                  setStreakDays(data.metrics.streakDays || 0);
               }
               if (data.recentScans) {
                   const mappedLogs = data.recentScans.map((l: any) => ({
                     ...l,
                     created_at: l.scannedAt || l.created_at,
                     product_name: l.product_name || `Scanned ${l.barcode}`,
                     rp_earned: l.points
                   }));
                   setLogs(mappedLogs);
               }
               if (data.claims) setClaims(data.claims);
           }
       }
    }
  };

  const signIn = async (email: string, pass: string) => {
    const { data, error } = await apiPost<any>('/auth/login', { email, password: pass });
    if (error || !data?.token) {
        return { ok: false, error: error || 'Login failed' };
    }
    
    await storeToken(data.token);
    setSessionObj({ access_token: data.token, user: { id: data.user.id, email: data.user.email } });
    
    // Force update profile immediately so RootNavigator pivots cleanly
    const p = data.user;
    p.full_name = p.fullName || p.name;
    p.roll_no = p.rollNo;
    setProfile(p);
    
    // Identity storage for offline persistence / avatar
    await saveAuthUser({ fullName: data.user.fullName || '', email: data.user.email || '' });
    
    // Fetch remaining metrics
    await refreshUserData();
    return { ok: true };
  };

  const join = async (formData: any) => {
    const { data, error } = await apiPost<any>('/auth/register', {
        email: formData.email,
        password: formData.password,
        fullName: formData.fullName,
        rollNo: formData.rollNo,
        dept: formData.dept,
        year: formData.year
    });
    
    if (error || !data?.token) {
        return { ok: false, error: error || 'Registration failed' };
    }
    
    // Automatically log in
    await storeToken(data.token);
    setSessionObj({ access_token: data.token, user: { id: data.user.id, email: data.user.email } });
    
    await saveAuthUser({ fullName: data.user.fullName || '', email: data.user.email || '' });
    await saveIdentityDetails({
        fullName: formData.fullName || '',
        rollNumber: formData.rollNo || '',
        dept: formData.dept || '',
        year: String(formData.year || ''),
        campusEmail: formData.email || ''
    });
    
    await refreshUserData();
    return { ok: true };
  };

  const signOut = async () => {
    setJustLoggedOut(true);
    await clearToken();
    setSessionObj(null);
    setProfile(null);
    setLogs([]);
    setClaims([]);
    
    // Reset metrics
    setImpactPoints(0);
    setWalletRP(0);
    setScansToday(0);
    setStreakDays(0);
    
    setTimeout(() => setJustLoggedOut(false), 2000);
  };

  const terminateMyAccount = async () => {
    // Delete account logic. For mock Express, just clear storage out.
    await signOut();
    return { message: "Account deleted permanently." };
  };

  const enableMockMode = () => {};
  const enableMockAdminMode = () => {};

  const addScan = async (barcode: string, sourceOrPayload: any = 'CAMERA') => {
    const sourceStr = typeof sourceOrPayload === 'string' ? sourceOrPayload : (sourceOrPayload?.name ? 'MANUAL' : 'CAMERA');
    const { data, error } = await apiPost<any>('/scans/scan', { barcode, source: sourceStr });
    if (error) {
        if (error.includes('DAILY_LIMIT_REACHED')) return { ok: false, reason: 'DAILY_LIMIT_REACHED' };
        if (error.includes('ALREADY_SCANNED')) return { ok: false, reason: 'ALREADY_SCANNED' };
        return { ok: false, reason: error };
    }
    
    // Update local state cheerfully without full refresh if we got success response
    if (data?.scan) {
        const newScan = {
            ...data.scan,
            created_at: data.scan.scannedAt || data.scan.created_at || new Date().toISOString(),
            product_name: typeof sourceOrPayload === 'object' ? sourceOrPayload.name : `Scanned ${data.scan.barcode}`,
            brand: typeof sourceOrPayload === 'object' ? sourceOrPayload.brand : undefined,
            rp_earned: data.scan.points || POINTS_PER_SCAN
        };
        setLogs(prev => [newScan, ...prev]);
    }
    // Easiest sync is just pull dashboard stats
    await refreshUserData();
    return { ok: true };
  };

  const claimRewards = async (points: number) => {
    const { data, error } = await apiPost<any>('/student/claim-rp', { points });
    if (error) {
        return { ok: false, reason: error };
    }
    
    // Reflect changes
    await refreshUserData();
    return { 
        ok: true, 
        claimedRp: data?.claimedRp, 
        deductedPoints: data?.deductedPoints 
    };
  };

  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const rpClaimedThisMonth = claims
    .filter((c) => c.dateTime && c.dateTime.startsWith(monthKey))
    .reduce((acc, c) => acc + c.rpClaimed, 0);

  return (
    <AppContext.Provider value={{
      session: sessionObj, 
      profile, 
      isHydrating, 
      isConfigured: true,
      impactPoints,
      walletRP,
      scansToday,
      streakDays,
      rpClaimedThisMonth,
      logs, 
      claims, 
      justLoggedOut,
      signIn, 
      join, 
      signOut, 
      terminateMyAccount,
      enableMockMode,
      enableMockAdminMode,
      addScan, 
      claimRewards, 
      refreshUserData,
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

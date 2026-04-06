// src/services/identity.ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const AUTH_USER_KEY = "bb.authUser.v1";
const IDENTITY_KEY = "bb.identity.v1";

export type AuthUser = {
    fullName: string;
    email: string;
};

export type IdentityDetails = {
    fullName: string;
    rollNumber: string;
    dept: string;
    year: string;
    campusEmail: string;
};

const DEFAULTS: IdentityDetails = {
    fullName: "",
    rollNumber: "",
    dept: "",
    year: "",
    campusEmail: "",
};

/** Save auth user (called during login/join) */
export async function saveAuthUser(user: AuthUser) {
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

/** Load auth user */
export async function loadAuthUser(): Promise<AuthUser | null> {
    const raw = await AsyncStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
}

/** Save identity details */
export async function saveIdentityDetails(details: IdentityDetails) {
    await AsyncStorage.setItem(IDENTITY_KEY, JSON.stringify(details));
}

export async function clearStoredIdentity(): Promise<void> {
    await AsyncStorage.multiRemove([AUTH_USER_KEY, IDENTITY_KEY]);
}

/** Load identity details - merges with auth user defaults if identity not yet saved */
export async function loadIdentityDetails(): Promise<IdentityDetails> {
    const raw = await AsyncStorage.getItem(IDENTITY_KEY);
    const authUser = await loadAuthUser();

    let saved: Partial<IdentityDetails> = {};
    if (raw) {
        try { saved = JSON.parse(raw); } catch { /* ignore */ }
    }

    return {
        fullName: saved.fullName || authUser?.fullName || DEFAULTS.fullName,
        rollNumber: saved.rollNumber || DEFAULTS.rollNumber,
        dept: saved.dept || DEFAULTS.dept,
        year: saved.year || DEFAULTS.year,
        campusEmail: saved.campusEmail || authUser?.email || DEFAULTS.campusEmail,
    };
}

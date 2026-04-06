import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, db, storage } from "./firebase";
import type { AppRole, Profile, UserProfileRecord } from "../types/types";
import { fetchApprovedUserByEmail } from "./approvedUsers";
import { buildApprovedUserProfile, normalizeEmail, normalizeRole } from "./authHelpers";

const ADMIN_EMAIL = "admin@bitsathy.ac.in";

export type ProfileLookupTrace = {
  profile: Profile | null;
  checkedPaths: string[];
  resolvedPath: string;
};

function getStatus(data: any) {
  return String(data?.accountStatus || data?.status || "active").trim().toLowerCase() || "active";
}

function getDisplayName(data: any, fallback = "User") {
  return String(data?.displayName || data?.fullName || data?.full_name || data?.name || fallback).trim() || fallback;
}

function toIsoDate(value: any) {
  if (!value) return "";
  if (typeof value?.toDate === "function") {
    try {
      return value.toDate().toISOString();
    } catch {
      return "";
    }
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString();
}

async function safeGetDoc(path: string) {
  try {
    return await getDoc(doc(db, path));
  } catch (error: any) {
    const code = String(error?.code || "").toLowerCase();
    if (code.includes("permission-denied")) {
      return null;
    }
    throw error;
  }
}

function buildProfileFromUserDoc(uid: string, data: any): Profile {
  const role = normalizeRole(data?.role) || "student";
  const email = normalizeEmail(data?.email);
  const displayName = getDisplayName(data);
  return {
    id: uid,
    email,
    emailNormalized: normalizeEmail(data?.emailNormalized || email),
    name: displayName,
    displayName,
    full_name: displayName,
    role,
    dept: String(data?.dept || "").trim(),
    department: String(data?.department || data?.dept || "").trim(),
    batch: String(data?.batch || "").trim(),
    year: data?.year ?? "",
    rollNo: String(data?.rollNo || "").trim().toUpperCase(),
    roll_no: String(data?.rollNo || "").trim().toUpperCase(),
    mentorName: String(data?.mentorName || "").trim(),
    mentorEmail: normalizeEmail(data?.mentorEmail),
    mentorEmailNormalized: normalizeEmail(data?.mentorEmailNormalized || data?.mentorEmail),
    accountStatus: getStatus(data),
    status: getStatus(data),
    isDisabled: data?.isDisabled === true || getStatus(data) === "inactive",
    presenceState: String(data?.presenceState || "").trim(),
    isOnline: data?.isOnline === true,
    monthImpact: Number(data?.monthImpact ?? 0) || 0,
    walletRp: Number(data?.rp ?? data?.walletRP ?? data?.walletRp ?? data?.reward_points ?? data?.rewardPoints ?? 0) || 0,
    bin_scan_counts: data?.bin_scan_counts && typeof data?.bin_scan_counts === 'object' ? data.bin_scan_counts : {},
    presenceStatus: String(data?.presenceStatus || data?.presenceState || "offline").trim() || "offline",
    totalScans: Number(data?.totalScans ?? 0) || 0,
    totalItemsLogged: Number(data?.totalItemsLogged ?? 0) || 0,
    totalCo2Saved: Number(data?.totalCo2Saved ?? 0) || 0,
    lastSeen: toIsoDate(data?.lastSeen),
    lastActiveAt: toIsoDate(data?.lastActiveAt || data?.lastSeen),
  };
}

function buildProfileFromStudentDoc(uid: string, data: any, fallbackEmail?: string | null): Profile {
  const email = normalizeEmail(data?.email || data?.campusEmail || fallbackEmail);
  const displayName = getDisplayName(data);
  return {
    id: uid,
    email,
    emailNormalized: email,
    name: displayName,
    displayName,
    full_name: displayName,
    role: normalizeRole(data?.role) || "student",
    dept: String(data?.dept || data?.department || "").trim(),
    department: String(data?.department || data?.dept || "").trim(),
    batch: String(data?.batch || "").trim(),
    year: data?.year ?? "",
    rollNo: String(data?.rollNo || data?.roll_no || "").trim().toUpperCase(),
    roll_no: String(data?.rollNo || data?.roll_no || "").trim().toUpperCase(),
    mentorName: String(data?.mentorName || "").trim(),
    mentorEmail: normalizeEmail(data?.mentorEmail),
    mentorEmailNormalized: normalizeEmail(data?.mentorEmailNormalized || data?.mentorEmail),
    accountStatus: getStatus(data),
    status: getStatus(data),
    isDisabled: data?.isDisabled === true || getStatus(data) === "inactive",
    isOnline: data?.isOnline === true,
    presenceState: String(data?.presenceState || "").trim(),
    sessionVersion: Number(data?.sessionVersion || 1),
    forcePasswordChange: data?.forcePasswordChange === true,
    barcode: String(data?.barcode || "").trim(),
    color: String(data?.color || "#0055cc").trim(),
    monthImpact: Number(data?.monthImpact ?? data?.currentMonthImpactPoints ?? 0) || 0,
    walletRp: Number(data?.rp ?? data?.walletRP ?? data?.walletRp ?? data?.reward_points ?? data?.rewardPoints ?? 0) || 0,
    bin_scan_counts: data?.bin_scan_counts && typeof data?.bin_scan_counts === 'object' ? data.bin_scan_counts : {},
    presenceStatus: String(data?.presenceStatus || data?.presenceState || "offline").trim() || "offline",
    totalScans: Number(data?.totalScans ?? data?.scanCount ?? 0) || 0,
    totalItemsLogged: Number(data?.totalItemsLogged ?? data?.totalScans ?? data?.scanCount ?? 0) || 0,
    totalCo2Saved: Number(data?.totalCo2Saved ?? 0) || 0,
    lastSeen: toIsoDate(data?.lastSeen),
    lastActiveAt: toIsoDate(data?.lastActiveAt || data?.lastSeen),
  };
}

export async function resolveUserProfileTrace(uid: string, fallbackEmail?: string | null): Promise<ProfileLookupTrace> {
  const normalizedFallbackEmail = normalizeEmail(fallbackEmail);
  const checkedPaths = [`approvedUsers/${normalizedFallbackEmail}`, `users/${uid}`, `admins/${uid}`, `students/${uid}`];
  const [approvedUser, userSnap, adminSnap, studentSnap] = await Promise.all([
    fetchApprovedUserByEmail(normalizedFallbackEmail),
    safeGetDoc(`users/${uid}`),
    safeGetDoc(`admins/${uid}`),
    safeGetDoc(`students/${uid}`),
  ]);
  const hasExplicitAdminSource = (approvedUser?.role === "admin") || adminSnap?.exists() === true;
  const isAdminEmail = normalizedFallbackEmail === ADMIN_EMAIL;

  if (adminSnap?.exists()) {
    return {
      profile: buildProfileFromUserDoc(uid, {
        ...(userSnap?.data() || {}),
        ...(adminSnap.data() || {}),
        email: normalizedFallbackEmail || userSnap?.data()?.email || adminSnap.data()?.email,
        emailNormalized: normalizedFallbackEmail || userSnap?.data()?.emailNormalized || adminSnap.data()?.emailNormalized,
        displayName: getDisplayName(adminSnap.data(), auth.currentUser?.displayName || "Admin"),
        role: "admin",
        status: getStatus(adminSnap.data()),
      }),
      checkedPaths,
      resolvedPath: `admins/${uid}`,
    };
  }

  if (isAdminEmail) {
    await setDoc(doc(db, "admins", uid), {
      email: normalizedFallbackEmail,
      role: "admin",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }, { merge: true });

    return {
      profile: buildProfileFromUserDoc(uid, {
        ...(userSnap?.data() || {}),
        email: normalizedFallbackEmail,
        emailNormalized: normalizedFallbackEmail,
        displayName: getDisplayName(userSnap?.data(), auth.currentUser?.displayName || "Admin"),
        role: "admin",
        status: getStatus(userSnap?.data()),
      }),
      checkedPaths,
      resolvedPath: `admins/${uid} (email fallback)`,
    };
  }

  if (approvedUser && approvedUser.role !== "admin" && !approvedUser.authUid) {
    return {
      profile: buildApprovedUserProfile(uid, approvedUser),
      checkedPaths,
      resolvedPath: `approvedUsers/${normalizedFallbackEmail}`,
    };
  }

  if (approvedUser && approvedUser.role === "faculty") {
    if (userSnap?.exists()) {
      return {
        profile: buildProfileFromUserDoc(uid, {
          ...userSnap.data(),
          email: approvedUser.email,
          emailNormalized: approvedUser.emailNormalized,
          displayName: approvedUser.fullName || userSnap.data()?.displayName,
          role: "faculty",
          status: approvedUser.status,
          dept: approvedUser.department || userSnap.data()?.dept,
          batch: approvedUser.batch || userSnap.data()?.batch,
        }),
        checkedPaths,
        resolvedPath: `users/${uid}`,
      };
    }

    return {
      profile: buildApprovedUserProfile(uid, approvedUser),
      checkedPaths,
      resolvedPath: `approvedUsers/${normalizedFallbackEmail}`,
    };
  }

  if (userSnap?.exists()) {
    const userData = userSnap.data();
    const userRole = normalizeRole(userData?.role);

    if (hasExplicitAdminSource && userRole !== "admin") {
      return {
        profile: buildProfileFromUserDoc(uid, {
          ...userData,
          email: approvedUser?.email || normalizedFallbackEmail || userData?.email,
          emailNormalized: approvedUser?.emailNormalized || normalizedFallbackEmail || userData?.emailNormalized || userData?.email,
          displayName: getDisplayName(userData, auth.currentUser?.displayName || "Admin"),
          role: "admin",
          status: approvedUser?.status || getStatus(userData),
        }),
        checkedPaths,
        resolvedPath: `users/${uid} (admin override)`,
      };
    }

    if (userRole) {
      return {
        profile: buildProfileFromUserDoc(uid, userData),
        checkedPaths,
        resolvedPath: `users/${uid}`,
      };
    }
  }

  if (hasExplicitAdminSource) {
    return {
      profile: buildProfileFromUserDoc(uid, {
        ...(adminSnap?.data() || {}),
        email: approvedUser?.email || normalizedFallbackEmail,
        emailNormalized: approvedUser?.emailNormalized || normalizedFallbackEmail,
        displayName: getDisplayName(adminSnap?.data(), approvedUser?.fullName || auth.currentUser?.displayName || "Admin"),
        role: "admin",
        status: approvedUser?.status || getStatus(adminSnap?.data()),
      }),
      checkedPaths,
      resolvedPath: adminSnap?.exists() ? `admins/${uid}` : `approvedUsers/${normalizedFallbackEmail}`,
    };
  }

  if (approvedUser && approvedUser.role === "student") {
    if (studentSnap?.exists()) {
      return {
        profile: buildProfileFromStudentDoc(uid, {
          ...studentSnap.data(),
          email: approvedUser.email,
          campusEmail: approvedUser.email,
          fullName: approvedUser.fullName || studentSnap.data()?.fullName,
          dept: approvedUser.department || studentSnap.data()?.dept,
          department: approvedUser.department || studentSnap.data()?.department,
          batch: approvedUser.batch || studentSnap.data()?.batch,
          year: approvedUser.year || studentSnap.data()?.year,
          mentorName: approvedUser.mentorName || studentSnap.data()?.mentorName,
          mentorEmail: approvedUser.mentorEmail || studentSnap.data()?.mentorEmail,
          mentorEmailNormalized: approvedUser.mentorEmailNormalized || studentSnap.data()?.mentorEmailNormalized,
          status: approvedUser.status,
          accountStatus: approvedUser.status,
        }, normalizedFallbackEmail),
        checkedPaths,
        resolvedPath: `students/${uid}`,
      };
    }

    return {
      profile: buildApprovedUserProfile(uid, approvedUser),
      checkedPaths,
      resolvedPath: `approvedUsers/${normalizedFallbackEmail}`,
    };
  }

  if (studentSnap?.exists()) {
    return {
      profile: buildProfileFromStudentDoc(uid, studentSnap.data(), normalizedFallbackEmail),
      checkedPaths,
      resolvedPath: `students/${uid}`,
    };
  }

  return {
    profile: null,
    checkedPaths,
    resolvedPath: "none",
  };
}

export async function resolveUserProfile(uid: string, fallbackEmail?: string | null) {
  const result = await resolveUserProfileTrace(uid, fallbackEmail);
  return result.profile;
}

export async function ensureOwnUserProfile(input: {
  uid: string;
  email: string;
  role: AppRole;
  displayName: string;
  rp?: number;
  status?: string;
  dept?: string;
  year?: number | string;
  rollNo?: string;
}) {
  const email = normalizeEmail(input.email);
  if (!input.uid || !email) return;

  const payload: UserProfileRecord & Record<string, any> = {
    id: input.uid,
    email,
    emailNormalized: email,
    displayName: String(input.displayName || "User").trim() || "User",
    role: input.role,
    status: String(input.status || "active").trim().toLowerCase() || "active",
    dept: String(input.dept || "").trim(),
    year: input.year ?? "",
    rollNo: String(input.rollNo || "").trim().toUpperCase(),
    updatedAt: serverTimestamp(),
    lastAuthAt: serverTimestamp(),
  };

  if (input.rp != null) {
    payload.rp = Math.max(0, Number(input.rp) || 0);
  }

  await setDoc(doc(db, "users", input.uid), payload, { merge: true });
}

export async function uploadUserProfilePhoto(input: { uid: string; uri: string }) {
  const uid = String(input?.uid || "").trim();
  const uri = String(input?.uri || "").trim();

  if (!uid) {
    throw new Error("User session is missing.");
  }
  if (!uri) {
    throw new Error("No image selected.");
  }

  let response: Response;
  try {
    response = await fetch(uri);
  } catch {
    throw new Error("Unable to read the selected image.");
  }
  const blob = await response.blob();
  const userRef = doc(db, "users", uid);
  const saveBase64Fallback = async () => {
    const base64data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Upload failed"));
      reader.readAsDataURL(blob);
    });

    if (!base64data) {
      throw new Error("Upload failed");
    }

    await updateDoc(userRef, {
      photoURL: base64data,
      updatedAt: serverTimestamp(),
    });

    return base64data;
  };

  if (!storage?.app?.options?.storageBucket) {
    try {
      const fallbackPhotoURL = await saveBase64Fallback();
      if (typeof (blob as any)?.close === "function") {
        (blob as any).close();
      }
      return fallbackPhotoURL;
    } catch (error) {
      if (typeof (blob as any)?.close === "function") {
        (blob as any).close();
      }
      console.log("Temp upload failed:", error);
      throw new Error("Upload failed");
    }
  }

  const storageRef = ref(storage, `users/${uid}/profile.jpg`);
  let didUploadToStorage = false;

  try {
    await uploadBytes(storageRef, blob, {
      contentType: blob.type || "image/jpeg",
    });
    didUploadToStorage = true;
  } catch (error: any) {
    const code = String(error?.code || "").toLowerCase();
    if (code === "storage/unauthorized") {
      throw new Error("Permission denied. Contact admin.");
    }
    if (code === "storage/unknown") {
      throw new Error("Storage not configured properly.");
    }
    console.log("Upload failed:", error);
    throw new Error("Upload failed. Check internet or permissions.");
  } finally {
    if (typeof (blob as any)?.close === "function") {
      (blob as any).close();
    }
  }

  const photoURL = await getDownloadURL(storageRef);
  const payload = {
    photoURL,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(userRef, payload);
  } catch (error: any) {
    console.log("Upload failed:", error);
    if (didUploadToStorage) {
      try {
        await deleteObject(storageRef);
      } catch {
        // Keep the original Firestore failure as the surfaced error.
      }
    }
    try {
      return await saveBase64Fallback();
    } catch (fallbackError) {
      console.log("Temp upload failed:", fallbackError);
      throw new Error("Upload failed");
    }
  }

  return photoURL;
}

import type { ApprovedUserRecord, AppRole, Profile } from "../types/types";

const DEFAULT_BATCH = "";

export function normalizeEmail(value?: string | null) {
  return String(value || "").trim().toLowerCase();
}

export function normalizeRole(value?: string | null): AppRole | null {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "admin") return "admin";
  if (normalized === "student") return "student";
  if (normalized === "faculty" || normalized === "mentor") return "faculty";
  return null;
}

export function normalizeStatus(value?: string | null) {
  return String(value || "active").trim().toLowerCase() || "active";
}

export function normalizeYear(value: unknown) {
  const parsed = Number(String(value ?? "").replace(/[^0-9]/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : "";
}

export function buildApprovedUserProfile(uid: string, approved: ApprovedUserRecord): Profile {
  const displayName = String(approved.fullName || approved.displayName || approved.email).trim() || approved.email;
  return {
    id: uid,
    email: approved.email,
    emailNormalized: approved.emailNormalized,
    name: displayName,
    displayName,
    full_name: displayName,
    role: approved.role,
    dept: String(approved.department || "").trim(),
    department: String(approved.department || "").trim(),
    batch: String(approved.batch || DEFAULT_BATCH).trim(),
    year: approved.year ?? normalizeYear(approved.batch),
    rollNo: String(approved.rollNo || "").trim().toUpperCase(),
    roll_no: String(approved.rollNo || "").trim().toUpperCase(),
    mentorName: String(approved.mentorName || "").trim(),
    mentorEmail: normalizeEmail(approved.mentorEmail),
    mentorEmailNormalized: normalizeEmail(approved.mentorEmailNormalized || approved.mentorEmail),
    status: normalizeStatus(approved.status),
    accountStatus: normalizeStatus(approved.status),
    isDisabled: normalizeStatus(approved.status) !== "active",
    walletRp: 0,
    totalScans: Number(approved.totalScans ?? 0) || 0,
    totalItemsLogged: Number(approved.totalScans ?? 0) || 0,
    totalCo2Saved: 0,
    presenceStatus: "offline",
    lastSeen: "",
    lastActiveAt: "",
  };
}

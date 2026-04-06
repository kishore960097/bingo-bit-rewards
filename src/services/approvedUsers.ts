import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import type { ApprovedUserRecord, AppRole, Profile } from "../types/types";
import { buildApprovedUserProfile, normalizeEmail, normalizeRole, normalizeStatus, normalizeYear } from "./authHelpers";

export const APPROVED_ACCESS_MESSAGES = {
  profileMissing: "Account profile not configured. Contact administrator.",
  unauthorized: "This email is not authorized for access.",
  unauthorizedStudent: "This student email is not authorized for access.",
  unauthorizedFaculty: "This faculty email is not authorized for access.",
  studentWebOnly: "Student access is available only on mobile.",
} as const;

export async function fetchApprovedUserByEmail(email: string) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  const snap = await getDoc(doc(db, "approvedUsers", normalized));
  if (!snap.exists()) return null;
  const data = snap.data() || {};
  const role = normalizeRole(data.role);
  if (!role) return null;

  return {
    email: normalizeEmail(data.email || normalized),
    emailNormalized: normalizeEmail(data.emailNormalized || normalized),
    role,
    status: normalizeStatus(data.status),
    fullName: String(data.fullName || data.displayName || data.name || normalized).trim() || normalized,
    displayName: String(data.displayName || data.fullName || data.name || "").trim(),
    rollNo: String(data.rollNo || "").trim().toUpperCase(),
    department: String(data.department || data.dept || "").trim(),
    batch: String(data.batch || "").trim(),
    year: data.year ?? normalizeYear(data.batch),
    mentorName: String(data.mentorName || "").trim(),
    mentorEmail: normalizeEmail(data.mentorEmail),
    mentorEmailNormalized: normalizeEmail(data.mentorEmailNormalized || data.mentorEmail),
    rpBalance: 0,
    totalScans: Number(data.totalScans ?? 0) || 0,
    authUid: String(data.authUid || "").trim(),
    source: String(data.source || "import").trim(),
    pendingCredentialSetup: data.pendingCredentialSetup === true,
    passwordEnabled: data.passwordEnabled === true,
  } satisfies ApprovedUserRecord;
}

export function getUnauthorizedApprovalMessage(role?: AppRole | null) {
  if (role === "student") return APPROVED_ACCESS_MESSAGES.unauthorizedStudent;
  if (role === "faculty") return APPROVED_ACCESS_MESSAGES.unauthorizedFaculty;
  return APPROVED_ACCESS_MESSAGES.unauthorized;
}

export async function ensureApprovedUserLink(input: {
  uid: string;
  approved: ApprovedUserRecord;
  providerId?: string;
}) {
  if (!input.uid || !input.approved.emailNormalized) return;

  await setDoc(
    doc(db, "approvedUsers", input.approved.emailNormalized),
    {
      authUid: input.uid,
      email: input.approved.email,
      emailNormalized: input.approved.emailNormalized,
      role: input.approved.role,
      status: input.approved.status,
      lastAuthAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
      lastProviderId: String(input.providerId || "").trim(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function ensureAuthorizedUserDocuments(input: {
  uid: string;
  approved: ApprovedUserRecord;
  providerId?: string;
}) {
  const { approved, uid } = input;
  const now = serverTimestamp();
  const normalizedRole = approved.role;
  const normalizedStatus = normalizeStatus(approved.status);
  const batch = String(approved.batch || "").trim();
  const year = approved.year ?? (normalizeYear(batch) || 1);

  await ensureApprovedUserLink(input);

  await setDoc(
    doc(db, "users", uid),
    {
      id: uid,
      email: approved.email,
      emailNormalized: approved.emailNormalized,
      displayName: approved.fullName || approved.displayName || approved.email,
      role: normalizedRole,
      status: normalizedStatus,
      dept: approved.department || "",
      batch,
      year,
      rollNo: approved.rollNo || "",
      mentorName: approved.mentorName || "",
      mentorEmail: approved.mentorEmail || "",
      mentorEmailNormalized: approved.mentorEmailNormalized || normalizeEmail(approved.mentorEmail),
      updatedAt: now,
      lastAuthAt: now,
    },
    { merge: true }
  );

  if (normalizedRole === "student") {
    const monthKey = new Date().toISOString().slice(0, 7);
    await setDoc(
      doc(db, "students", uid),
      {
        id: uid,
        authUid: uid,
        fullName: approved.fullName,
        name: approved.fullName,
        email: approved.email,
        campusEmail: approved.email,
        rollNo: approved.rollNo || "",
        roll_no: approved.rollNo || "",
        rollNumber: approved.rollNo || "",
        studentCode: approved.rollNo || "",
        dept: approved.department || "",
        department: approved.department || "",
        batch,
        year,
        yearStr: typeof year === "number" ? `y${year}` : "",
        mentorName: approved.mentorName || "",
        mentorEmail: approved.mentorEmail || "",
        mentorEmailNormalized: approved.mentorEmailNormalized || normalizeEmail(approved.mentorEmail),
        role: "student",
        accountStatus: normalizedStatus,
        status: normalizedStatus,
        isDisabled: normalizedStatus !== "active",
        current_month: monthKey,
        totalScans: Number(approved.totalScans ?? 0) || 0,
        totalItemsLogged: Number(approved.totalScans ?? 0) || 0,
        scansToday: 0,
        streakDays: 0,
        impact_points: 0,
        impactPoints: 0,
        monthImpact: 0,
        total_impact_points: 0,
        totalImpactPoints: 0,
        monthly_rp_earned: 0,
        monthlyRpEarned: 0,
        daily_scan_count: 0,
        last_scan_date: "",
        bin_scan_counts: {},
        createdAt: now,
        updatedAt: now,
      },
      { merge: true }
    );
  }
}

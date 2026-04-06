// src/types/types.ts

export type Dept =
  | "CSE"
  | "IT"
  | "ECE"
  | "EEE"
  | "MECH"
  | "CIVIL"
  | "AI&DS"
  | "AI&ML"
  | "BT"
  | "CT"
  | "FD"
  | "FT"
  | "ISE"
  | "CSBS"
  | "CSD"
  | "EIE"
  | "BM"
  | "AG";

export type Year = 1 | 2 | 3 | 4;
export type AppRole = "admin" | "student" | "faculty";

export type ItemCategory =
  | "CHIPS"
  | "BISCUIT"
  | "CHOCOLATE"
  | "DRINK"
  | "SNACK"
  | "OTHER";

export type ItemMeta = {
  barcode: string;
  productName: string;
  brand?: string;
  category: ItemCategory;
  packSize?: string;
  mrp?: number;
  expiryDate?: string; // YYYY-MM-DD
  recycleTip?: string;
};

export type ScanReason =
  | "OK"
  | "DUPLICATE"
  | "DAILY_LIMIT"
  | "INVALID"
  | "NOT_ELIGIBLE";

export type ScanLog = {
  id: string;
  userId: string;
  barcode: string;
  source: "camera" | "manual" | string;
  createdAt: string;
  created_at?: string;
  valid?: boolean;
  reason?: string;
  awardedImpact?: number;
  item?: ItemMeta;
  scannedAt?: string;
  itemName?: string;
  product_name?: string;
  brand?: string;
  category?: string;
  packSize?: string;
  mrp?: string | number;
  expiryDate?: string;
  recycleTip?: string;
  scanSource?: string;
  notes?: string;
  points?: number;
  impact?: number;
  ipEarned?: number;
  rp_earned?: number;
  binId?: string;
  binName?: string;
  binLabel?: string;
  studentId?: string;
  date?: string;
  timestampMs?: number;
  co2Saved?: number;
  rpEarned?: number;
  code?: string;
  at?: number | string;
  scanTimestamp?: number | string;
};

export type User = {
  id: string;
  fullName: string;
  campusEmail: string;
  password: string;

  rollNumber: string;
  dept: Dept;
  year: Year;

  impactPoints: number;
  walletRP: number;
  streakDays: number;

  restricted: boolean;
  joinedAt: string; // YYYY-MM-DD
  photoUri?: string;
};

export type BulkPolicy = {
  dept?: Dept | "ALL";
  year?: Year | "ALL";
  addRP: number;
};

export interface Profile {
  id: string;
  email: string;
  emailNormalized?: string;
  name: string;
  displayName?: string;
  full_name?: string;
  role: AppRole | 'STUDENT' | 'ADMIN' | 'FACULTY';
  dept?: string;
  department?: string;
  batch?: string;
  year?: number | string;
  rollNo?: string;
  roll_no?: string;
  mentorName?: string;
  mentorEmail?: string;
  mentorEmailNormalized?: string;
  accountStatus?: string;
  status: string;
  isDisabled?: boolean;
  isOnline?: boolean;
  presenceState?: string;
  sessionVersion?: number;
  forcePasswordChange?: boolean;
  barcode?: string;
  color?: string;
  monthImpact?: number;
  rp?: number;
  walletRp?: number;
  bin_scan_counts?: Record<string, number>;
  presenceStatus?: string;
  totalScans?: number;
  totalItemsLogged?: number;
  totalCo2Saved?: number;
  lastSeen?: string;
  lastActiveAt?: string;
}

export interface UserProfileRecord {
  id: string;
  email: string;
  emailNormalized: string;
  displayName: string;
  rp?: number;
  role: AppRole;
  status: string;
  dept?: string;
  batch?: string;
  year?: number | string;
  rollNo?: string;
}

export interface StudentRecord extends Profile {
  department?: string;
  batch?: string;
  mentorName?: string;
  mentorEmail?: string;
  mentorEmailNormalized?: string;
  totalScans?: number;
  totalItemsLogged?: number;
  totalCo2Saved?: number;
  lastActiveAt?: string;
}

export interface FacultyStudentSummary {
  id: string;
  name: string;
  email: string;
  rollNo: string;
  department: string;
  batch?: string;
  year: number;
  mentorName: string;
  mentorEmail: string;
  currentRP: number;
  totalScans: number;
  status: string;
  isActive: boolean;
  presenceStatus: string;
  lastActiveAt: string;
  monthImpact: number;
}

export interface ApprovedUserRecord {
  email: string;
  emailNormalized: string;
  role: AppRole;
  status: string;
  fullName: string;
  displayName?: string;
  rollNo?: string;
  department?: string;
  batch?: string;
  year?: number | string;
  mentorName?: string;
  mentorEmail?: string;
  mentorEmailNormalized?: string;
  rpBalance?: number;
  totalScans?: number;
  authUid?: string;
  source?: string;
  pendingCredentialSetup?: boolean;
  passwordEnabled?: boolean;
}

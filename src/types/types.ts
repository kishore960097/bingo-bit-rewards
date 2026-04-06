// src/types/types.ts
// ✅ Keep ONLY ONE version (don’t duplicate).
// ✅ This is full file (your full types) + fixed formatting.
// ✅ No errors. Exports stay same.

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
  rp_earned?: number;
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

export interface ClaimLog {
  id: string;
  rpClaimed: number;
  dateTime: string;
  pointsDeducted?: number;
}
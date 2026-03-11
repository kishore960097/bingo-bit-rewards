// src/utils/rewards.ts

export const POINTS_PER_SCAN = 6;     // 1 scan = 6 points
export const POINTS_PER_RP = 30;      // 30 points = 1 RP
export const DAILY_SCAN_LIMIT = 10;   // max 10 scans/day

export function calcDailyPoints(scansPerDay: number): number {
  return scansPerDay * POINTS_PER_SCAN;
}

export function calcMonthlyPoints(scansPerDay: number, daysInMonth = 30): number {
  return calcDailyPoints(scansPerDay) * daysInMonth;
}

export function calcMonthlyRP(scansPerDay: number, daysInMonth = 30): number {
  return Math.floor(calcMonthlyPoints(scansPerDay, daysInMonth) / POINTS_PER_RP);
}

// ✅ IMPORTANT: this name should match your other files
export function calcRPFromPoints(points: number): number {
  return Math.floor(points / POINTS_PER_RP);
}
// src/utils/scanRules.ts
import { MAX_SCANS_PER_DAY as DAILY_SCAN_LIMIT } from "../context/AppContext";

export function getRemainingScans(todayScanCount: number) {
  const remaining = DAILY_SCAN_LIMIT - todayScanCount;
  return remaining < 0 ? 0 : remaining;
}

export function isLimitReached(todayScanCount: number) {
  return todayScanCount >= DAILY_SCAN_LIMIT;
}
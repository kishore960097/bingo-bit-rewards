// src/utils/scanRules.ts
import { DAILY_SCAN_LIMIT } from "./rewards";

export function getRemainingScans(todayScanCount: number) {
  const remaining = DAILY_SCAN_LIMIT - todayScanCount;
  return remaining < 0 ? 0 : remaining;
}

export function isLimitReached(todayScanCount: number) {
  return todayScanCount >= DAILY_SCAN_LIMIT;
}
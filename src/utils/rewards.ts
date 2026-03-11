// src/utils/rewards.ts
export const POINTS_PER_SCAN = 10;
export const POINTS_PER_RP = 30;
export const DAILY_SCAN_LIMIT = 6;

export function rpFromPoints(points: number): number {
  const p = Math.floor(Number(points) || 0);
  if (p < POINTS_PER_RP) return 0;
  return Math.floor(p / POINTS_PER_RP);
}

export function isValidClaimPoints(points: number): boolean {
  const p = Math.floor(Number(points) || 0);
  return p >= POINTS_PER_RP;
}
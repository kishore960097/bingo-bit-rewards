// src/utils/rewards.ts
export { POINTS_PER_SCAN, MAX_SCANS_PER_DAY as DAILY_SCAN_LIMIT } from '../context/AppContext';
export const POINTS_PER_RP = 3;

export function rpFromPoints(points: number): number {
  const p = Math.floor(Number(points) || 0);
  if (p < POINTS_PER_RP) return 0;
  return Math.floor(p / POINTS_PER_RP);
}

export function isValidClaimPoints(points: number): boolean {
  const p = Math.floor(Number(points) || 0);
  return p >= POINTS_PER_RP;
}
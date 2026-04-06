import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";

const CAMPUS_TIMEZONE_OFFSET_MINUTES = 330;

export type MaintenanceConfig = {
  maintenanceManualEnabled: boolean;
  maintenanceScheduleEnabled: boolean;
  maintenanceStartAtMs: number | null;
  maintenanceEndAtMs: number | null;
  maintenanceMessage: string;
  rpFreezeEnabled: boolean;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  updatedAtMs: number;
  updatedBy: string;
  updatedByEmail: string;
};

export type MaintenanceState = {
  active: boolean;
  source: "manual" | "scheduled" | "student-window" | null;
  reason: string;
  status: "active" | "inactive" | "scheduled" | "window-running" | "student-window";
  config: MaintenanceConfig;
};

const STUDENT_ACCESS_START_MINUTES = 8 * 60 + 40;
const STUDENT_ACCESS_END_MINUTES = 16 * 60 + 30;

function getCampusDateParts(value: Date | number = new Date()) {
  const shifted = getCampusShiftedDate(value);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    dayOfWeek: shifted.getUTCDay(),
    minutesOfDay: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

function getCampusBoundaryMs(year: number, month: number, day: number, minutesOfDay: number) {
  const hours = Math.floor(minutesOfDay / 60);
  const minutes = minutesOfDay % 60;
  return Date.UTC(year, month - 1, day, hours, minutes) - CAMPUS_TIMEZONE_OFFSET_MINUTES * 60 * 1000;
}

function getNextOpenDayParts(nowMs = Date.now()) {
  const shifted = getCampusShiftedDate(nowMs);
  for (let offset = 0; offset < 8; offset += 1) {
    const candidate = new Date(shifted.getTime() + offset * 24 * 60 * 60 * 1000);
    const dayOfWeek = candidate.getUTCDay();
    if (dayOfWeek !== 0) {
      return {
        year: candidate.getUTCFullYear(),
        month: candidate.getUTCMonth() + 1,
        day: candidate.getUTCDate(),
      };
    }
  }
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function getCampusShiftedDate(value: Date | number = new Date()) {
  const date = typeof value === "number" ? new Date(value) : value;
  return new Date(date.getTime() + CAMPUS_TIMEZONE_OFFSET_MINUTES * 60 * 1000);
}

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function parseTimeParts(value: string) {
  const match = String(value || "").trim().match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes) || hours > 23 || minutes > 59) return null;
  return { hours, minutes };
}

function getCampusTimestampMs(dateKey: string, timeKey: string) {
  const [year, month, day] = String(dateKey || "")
    .split("-")
    .map((part) => Number(part || 0));
  const time = parseTimeParts(timeKey);
  if (!year || !month || !day || !time) return null;
  return Date.UTC(year, month - 1, day, time.hours, time.minutes) - CAMPUS_TIMEZONE_OFFSET_MINUTES * 60 * 1000;
}

function getTimestampMs(value: any) {
  if (!value) return 0;
  if (typeof value?.toMillis === "function") return Number(value.toMillis()) || 0;
  if (typeof value?.toDate === "function") return value.toDate().getTime();
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function getCampusDateKeyFromMs(value: number) {
  const shifted = getCampusShiftedDate(value);
  return [
    shifted.getUTCFullYear(),
    pad2(shifted.getUTCMonth() + 1),
    pad2(shifted.getUTCDate()),
  ].join("-");
}

function getCampusTimeKeyFromMs(value: number) {
  const shifted = getCampusShiftedDate(value);
  return `${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`;
}

function getScheduleBoundaryMs(data: any, type: "start" | "end") {
  const nextField = type === "start" ? data?.maintenanceStartAt : data?.maintenanceEndAt;
  const nextMs = getTimestampMs(nextField);
  if (nextMs > 0) return nextMs;

  const legacyDate = String(data?.scheduleDate || "").trim();
  const legacyTime = String(type === "start" ? data?.startTime || "" : data?.endTime || "").trim();
  return getCampusTimestampMs(legacyDate, legacyTime);
}

export function parseMaintenanceConfig(data: any): MaintenanceConfig {
  const maintenanceStartAtMs = getScheduleBoundaryMs(data, "start");
  const maintenanceEndAtMs = getScheduleBoundaryMs(data, "end");

  const scheduleDate =
    String(data?.scheduleDate || "").trim() ||
    (maintenanceStartAtMs ? getCampusDateKeyFromMs(maintenanceStartAtMs) : "");
  const startTime =
    String(data?.startTime || "").trim() ||
    (maintenanceStartAtMs ? getCampusTimeKeyFromMs(maintenanceStartAtMs) : "");
  const endTime =
    String(data?.endTime || "").trim() ||
    (maintenanceEndAtMs ? getCampusTimeKeyFromMs(maintenanceEndAtMs) : "");

  return {
    maintenanceManualEnabled: data?.maintenanceManualEnabled === true || data?.enabled === true,
    maintenanceScheduleEnabled:
      data?.maintenanceScheduleEnabled === true ||
      (data?.maintenanceScheduleEnabled !== false && !!maintenanceStartAtMs && !!maintenanceEndAtMs),
    maintenanceStartAtMs: maintenanceStartAtMs || null,
    maintenanceEndAtMs: maintenanceEndAtMs || null,
    maintenanceMessage: String(data?.maintenanceMessage || data?.message || "").trim(),
    rpFreezeEnabled: data?.rpFreezeEnabled === true || data?.rpFreeze === true,
    scheduleDate,
    startTime,
    endTime,
    updatedAtMs: getTimestampMs(data?.updatedAt),
    updatedBy: String(data?.updatedBy || "").trim(),
    updatedByEmail: String(data?.updatedByEmail || "").trim().toLowerCase(),
  };
}

export function resolveMaintenanceState(data: any, nowMs = Date.now()): MaintenanceState {
  const config = parseMaintenanceConfig(data);
  if (config.maintenanceManualEnabled) {
    return {
      active: true,
      source: "manual",
      reason: config.maintenanceMessage || "System maintenance is active. Please try again later.",
      status: "active",
      config,
    };
  }

  const hasValidSchedule =
    config.maintenanceScheduleEnabled &&
    !!config.maintenanceStartAtMs &&
    !!config.maintenanceEndAtMs &&
    config.maintenanceEndAtMs > config.maintenanceStartAtMs;

  if (
    hasValidSchedule &&
    nowMs >= Number(config.maintenanceStartAtMs) &&
    nowMs < Number(config.maintenanceEndAtMs)
  ) {
    return {
      active: true,
      source: "scheduled",
      reason: config.maintenanceMessage || "Scheduled maintenance is active. Please try again later.",
      status: "window-running",
      config,
    };
  }

  if (hasValidSchedule && nowMs < Number(config.maintenanceStartAtMs)) {
    return {
      active: false,
      source: null,
      reason: "",
      status: "scheduled",
      config,
    };
  }

  return {
    active: false,
    source: null,
    reason: "",
    status: "inactive",
    config,
  };
}

export function getNextMaintenanceTransitionAtMs(configLike: any, nowMs = Date.now()) {
  const config = parseMaintenanceConfig(configLike);
  if (config.maintenanceManualEnabled) return null;
  if (
    !config.maintenanceScheduleEnabled ||
    !config.maintenanceStartAtMs ||
    !config.maintenanceEndAtMs ||
    config.maintenanceEndAtMs <= config.maintenanceStartAtMs
  ) {
    return null;
  }
  if (nowMs < config.maintenanceStartAtMs) return config.maintenanceStartAtMs;
  if (nowMs < config.maintenanceEndAtMs) return config.maintenanceEndAtMs;
  return null;
}

export function isStudentAccessWindowClosed(nowMs = Date.now()) {
  const { dayOfWeek, minutesOfDay } = getCampusDateParts(nowMs);
  if (dayOfWeek === 0) return true;
  return minutesOfDay < STUDENT_ACCESS_START_MINUTES || minutesOfDay >= STUDENT_ACCESS_END_MINUTES;
}

export function resolveStudentAppAccessState(baseState: MaintenanceState, nowMs = Date.now()): MaintenanceState {
  if (baseState.active) return baseState;

  const { dayOfWeek } = getCampusDateParts(nowMs);
  if (!isStudentAccessWindowClosed(nowMs)) {
    return baseState;
  }

  return {
    ...baseState,
    active: true,
    source: "student-window",
    status: "student-window",
    reason:
      dayOfWeek === 0
        ? "Student app access is closed on Sundays. Please use the app again on Monday after 08:40 AM."
        : "Student app access is available only from 08:40 AM to 04:30 PM. Please try again during the allowed time.",
  };
}

export function getNextStudentAccessTransitionAtMs(nowMs = Date.now()) {
  const parts = getCampusDateParts(nowMs);

  if (parts.dayOfWeek === 0) {
    const nextOpenDay = getNextOpenDayParts(nowMs + 24 * 60 * 60 * 1000);
    return getCampusBoundaryMs(nextOpenDay.year, nextOpenDay.month, nextOpenDay.day, STUDENT_ACCESS_START_MINUTES);
  }

  if (parts.minutesOfDay < STUDENT_ACCESS_START_MINUTES) {
    return getCampusBoundaryMs(parts.year, parts.month, parts.day, STUDENT_ACCESS_START_MINUTES);
  }

  if (parts.minutesOfDay < STUDENT_ACCESS_END_MINUTES) {
    return getCampusBoundaryMs(parts.year, parts.month, parts.day, STUDENT_ACCESS_END_MINUTES);
  }

  const nextOpenDay = getNextOpenDayParts(nowMs + 24 * 60 * 60 * 1000);
  return getCampusBoundaryMs(nextOpenDay.year, nextOpenDay.month, nextOpenDay.day, STUDENT_ACCESS_START_MINUTES);
}

export async function fetchMaintenanceState() {
  const systemSnap = await getDoc(doc(db, "system", "maintenance"));
  return resolveMaintenanceState(systemSnap.data() || {});
}

export function subscribeMaintenanceState(
  onValue: (state: MaintenanceState) => void,
  onError?: (error: unknown) => void
) {
  return onSnapshot(
    doc(db, "system", "maintenance"),
    (snap) => {
      onValue(resolveMaintenanceState(snap.data() || {}));
    },
    (error) => onError?.(error)
  );
}

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, View } from "react-native";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import * as XLSX from "xlsx";
import { useApp } from "../context/AppContext";
import AccessDeniedScreen from "../screens/AccessDeniedScreen";
import { auth, db } from "../services/firebase";
import { normalizeRole } from "../services/accessControl";
import { getScanImpactPoints, getScanRewardPoints, normalizeBinLabel } from "../services/activity";
import { parseFirebaseError } from "../services/firebaseErrors";
import { parseMaintenanceConfig, resolveMaintenanceState } from "../services/system";
import { AdminCSS } from "./AdminCSS";
import { getAdminHTML } from "./AdminTerminalHTML";
import { injectAdminScripts } from "./AdminTerminalScripts";

const ADMIN_EMAIL = "admin@bitsathy.ac.in";

type AdminStudent = {
  id: string;
  name: string;
  email: string;
  photoURL?: string;
  rp: number;
  dept: string;
  year: string;
  accountStatus: string;
  presenceStatus: string;
  isOnline: boolean;
  isDisabled?: boolean;
  last: string;
  color: string;
  barcode: string;
  rollNo: string;
  lastSeenMs: number;
  lastHeartbeatMs: number;
};

type AdminNotification = {
  id: string;
  icon: string;
  bg: string;
  title: string;
  desc: string;
  time: string;
  unread: boolean;
  type: string;
};

type AdminScan = {
  id: string;
  studentId: string;
  userId: string;
  binId: string;
  binName: string;
  barcodeId: string;
  rpEarned: number;
  ipEarned: number;
  sourceType: string;
  scannedAtLabel: string;
  scannedAtMs: number;
  date: string;
};

type AdminMaintenance = {
  maintenanceManualEnabled: boolean;
  maintenanceScheduleEnabled: boolean;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  maintenanceMessage: string;
  rpFreezeEnabled: boolean;
  statusLabel: string;
  active: boolean;
  updatedAtLabel: string;
  updatedAtMs: number;
};

type AdminAuthEvent = {
  id: string;
  userId: string;
  type: string;
  createdAtMs: number;
  createdAtLabel: string;
};

type AdminSyncStatus = {
  lastGlobalSyncLabel: string;
  lastGlobalSyncMs: number;
  count: number;
};

type AdminDataErrors = {
  students: string | null;
  scans: string | null;
  maintenance: string | null;
  notifications: string | null;
  authEvents: string | null;
  syncStatus: string | null;
  reload: string | null;
};

function buildAdminStudent(
  id: string,
  payload: {
    name: string;
    email: string;
    dept: string;
    year: string;
    rp?: number;
    accountStatus?: string;
    presenceStatus?: string;
    isOnline?: boolean;
    last?: string;
    color?: string;
    barcode?: string;
    rollNo?: string;
    photoURL?: string;
    isDisabled?: boolean;
    lastSeenMs?: number;
    lastHeartbeatMs?: number;
  }
): AdminStudent {
  const accountStatus = String(payload.accountStatus || "active").toLowerCase();
  return {
    id,
    name: payload.name,
    email: payload.email.toLowerCase(),
    photoURL: String(payload.photoURL || "").trim(),
    rp: Number(payload.rp || 0),
    dept: String(payload.dept || "cse").toLowerCase(),
    year: asYear(payload.year),
    accountStatus,
    presenceStatus: String(payload.presenceStatus || "offline").toLowerCase(),
    isOnline: payload.isOnline === true,
    isDisabled: payload.isDisabled === true || accountStatus === "inactive",
    last: payload.last || "recently",
    color: payload.color || "#0055cc",
    barcode: payload.barcode || `BC2026${id.slice(0, 4).toUpperCase()}`,
    rollNo: payload.rollNo || "",
    lastSeenMs: Number(payload.lastSeenMs || 0),
    lastHeartbeatMs: Number(payload.lastHeartbeatMs || 0),
  };
}

function mapStudentsSnapshot(snap: any) {
  const colors = ["#0055cc", "#28a745", "#e08000", "#d92b2b", "#7c3aed", "#0891b2"];
  return snap.docs
    .map((studentDoc: any, index: number) => {
      const user = studentDoc.data();
      const email = String(user.email || "").toLowerCase();
      const role = String(user.role || "student").toLowerCase();
      const accountStatus = getAdminAccountStatus(user);
      const isDisabled = user.isDisabled === true || accountStatus === "inactive";
      const lastSeenMs = Math.max(getTimestampMs(user.lastSeen), getTimestampMs(user.lastHeartbeatAt));
      const presence = getAdminPresence(lastSeenMs, isDisabled);
      return {
        id: studentDoc.id,
        name: user.fullName || user.full_name || user.name || user.email?.split("@")[0] || "Student",
        email,
        rp: 0,
        dept: String(user.dept || user.department || "cse").toLowerCase(),
        year: asYear(user.year || user.yearStr),
        accountStatus,
        presenceStatus: presence.presenceStatus,
        isOnline: presence.isOnline,
        isDisabled,
        last: formatTimestamp(user.lastSeen || user.updatedAt || user.createdAt),
        color: user.color || colors[index % colors.length],
        photoURL: String(user.photoURL || "").trim(),
        barcode:
          user.barcode ||
          user.barcodeId ||
          user.rollNo ||
          user.studentId ||
          `BC2026${studentDoc.id.slice(0, 4).toUpperCase()}`,
        rollNo: normalizeRollNo(String(user.rollNo || user.roll_number || user.studentId || "")),
        lastSeenMs,
        lastHeartbeatMs: getTimestampMs(user.lastHeartbeatAt),
        sortMs: Math.max(getTimestampMs(user.updatedAt), getTimestampMs(user.createdAt), lastSeenMs),
        role,
      };
    })
    .filter((student: any) => student.role !== "admin" && student.email !== "admin@bitsathy.ac.in")
    .sort((a: any, b: any) => b.sortMs - a.sortMs)
    .map(({ sortMs, role, ...student }: any) => student) as AdminStudent[];
}

function mapCollectionSnapshotToDirectory(snap: any) {
  return snap.docs.reduce((acc: Record<string, any>, item: any) => {
    acc[item.id] = item.data() || {};
    return acc;
  }, {});
}

function buildMergedAdminStudents(userDirectory: Record<string, any>, studentDirectory: Record<string, any>) {
  const colors = ["#0055cc", "#28a745", "#e08000", "#d92b2b", "#7c3aed", "#0891b2"];
  const ids = Array.from(new Set([...Object.keys(userDirectory), ...Object.keys(studentDirectory)]));

  return ids
    .map((id, index) => {
      const user = userDirectory[id] || {};
      const student = studentDirectory[id] || {};
      const role = normalizeRole(user.role || student.role) || "student";
      const email = String(user.email || student.email || student.campusEmail || "").toLowerCase();

      if (role !== "student" || email === "admin@bitsathy.ac.in") {
        return null;
      }

      const accountStatus = getAdminAccountStatus({
        ...student,
        ...user,
      });
      const isDisabled = user.isDisabled === true || student.isDisabled === true || accountStatus === "inactive";
      const lastSeenMs = Math.max(
        getTimestampMs(user.lastSeen),
        getTimestampMs(user.lastHeartbeatAt),
        getTimestampMs(user.lastActiveAt),
        getTimestampMs(student.lastSeen),
        getTimestampMs(student.lastHeartbeatAt),
        getTimestampMs(student.lastActiveAt)
      );
      const presenceHint = String(
        user.presenceStatus ||
          user.presenceState ||
          student.presenceStatus ||
          student.presenceState ||
          ""
      ).toLowerCase();
      const computedPresence = getAdminPresence(lastSeenMs, isDisabled);
      const presenceStatus = !isDisabled && presenceHint === "online" ? "online" : computedPresence.presenceStatus;
      const rp = Math.max(
        Number(
          user.rp ??
            user.walletRP ??
            user.walletRp ??
            user.reward_points ??
            user.rewardPoints ??
            0
        ) || 0,
        Number(
          student.rp ??
            student.walletRP ??
            student.walletRp ??
            student.reward_points ??
            student.rewardPoints ??
            0
        ) || 0
      );

      return buildAdminStudent(id, {
        name:
          user.displayName ||
          user.fullName ||
          user.full_name ||
          user.name ||
          student.fullName ||
          student.full_name ||
          student.name ||
          email.split("@")[0] ||
          "Student",
        email,
        dept: String(user.dept || user.department || student.dept || student.department || "cse").toLowerCase(),
        year: String(user.year || user.yearStr || student.year || student.yearStr || "1"),
        rp,
        accountStatus,
        presenceStatus,
        isOnline: presenceStatus === "online",
        last: formatTimestamp(user.lastSeen || student.lastSeen || user.updatedAt || student.updatedAt || user.createdAt || student.createdAt),
        color: user.color || student.color || colors[index % colors.length],
        photoURL: String(user.photoURL || student.photoURL || "").trim(),
        barcode:
          user.barcode ||
          student.barcode ||
          user.barcodeId ||
          student.barcodeId ||
          user.rollNo ||
          student.rollNo ||
          `BC2026${id.slice(0, 4).toUpperCase()}`,
        rollNo: normalizeRollNo(String(user.rollNo || student.rollNo || user.roll_number || student.roll_number || user.studentId || student.studentId || "")),
        isDisabled,
        lastSeenMs,
        lastHeartbeatMs: Math.max(getTimestampMs(user.lastHeartbeatAt), getTimestampMs(student.lastHeartbeatAt)),
      });
    })
    .filter(Boolean)
    .sort((a: any, b: any) => {
      const aSort = Math.max(Number(a?.lastSeenMs || 0), Number(a?.lastHeartbeatMs || 0));
      const bSort = Math.max(Number(b?.lastSeenMs || 0), Number(b?.lastHeartbeatMs || 0));
      return bSort - aSort;
    }) as AdminStudent[];
}

function mapScansSnapshot(snap: any) {
  return snap.docs
    .map((scanDoc: any) => {
      const scan = scanDoc.data();
      const scannedAtMs = Math.max(getTimestampMs(scan.scannedAt), getTimestampMs(scan.timestamp));
      return {
        id: scanDoc.id,
        studentId: String(scan.studentId || scan.userId || ""),
        userId: String(scan.userId || scan.studentId || ""),
        binId: String(scan.binId || ""),
        binName: normalizeBinLabel(String(scan.binLabel || scan.binName || scan.binId || "Unknown bin")),
        barcodeId: String(scan.barcodeId || scan.barcode || ""),
        rpEarned: getScanRewardPoints({
          id: scanDoc.id,
          barcode: String(scan.barcodeId || scan.barcode || ""),
          rp_earned: scan.rpEarned ?? scan.rp_earned,
          rpEarned: scan.rpEarned ?? scan.rp_earned,
        } as any),
        ipEarned: getScanImpactPoints({
          id: scanDoc.id,
          barcode: String(scan.barcodeId || scan.barcode || ""),
          impact: scan.impact,
          points: scan.points,
          ipEarned: scan.ipEarned ?? scan.impact,
        } as any),
        sourceType: String(scan.sourceType || scan.source || scan.scanSource || ""),
        scannedAtLabel: formatTimestamp(scan.scannedAt || scan.timestamp),
        scannedAtMs,
        date: String(scan.date || ""),
      };
    })
    .sort((a: AdminScan, b: AdminScan) => b.scannedAtMs - a.scannedAtMs) as AdminScan[];
}

function mapMaintenanceDocument(snap: any) {
  const data = snap.data() || {};
  const config = parseMaintenanceConfig(data);
  const state = resolveMaintenanceState(data);
  return {
    maintenanceManualEnabled: config.maintenanceManualEnabled,
    maintenanceScheduleEnabled: config.maintenanceScheduleEnabled,
    scheduleDate: config.scheduleDate,
    startTime: config.startTime,
    endTime: config.endTime,
    maintenanceMessage: config.maintenanceMessage,
    rpFreezeEnabled: config.rpFreezeEnabled,
    statusLabel:
      state.active
        ? state.source === "manual"
          ? "Active"
          : "Window Running"
        : state.status === "scheduled"
          ? "Scheduled"
          : "Inactive",
    active: state.active,
    updatedAtLabel: formatTimestamp(data.updatedAt || data.createdAt),
    updatedAtMs: Math.max(getTimestampMs(data.updatedAt), getTimestampMs(data.createdAt)),
  } as AdminMaintenance;
}

function mapNotificationsSnapshot(snap: any) {
  return snap.docs
    .map((notificationDoc: any) => {
      const notification = notificationDoc.data();
      return {
        id: notificationDoc.id,
        icon: notification.icon || "!",
        bg:
          notification.type === "warn"
            ? "rgba(224,128,0,0.12)"
            : notification.type === "success"
              ? "rgba(40,167,69,0.12)"
              : "rgba(0,85,204,0.1)",
        title: notification.title || "System Notification",
        desc: notification.desc || notification.message || notification.body || "",
        time: formatTimestamp(notification.createdAt),
        unread: notification.unread !== false,
        type: notification.type || "info",
        sortMs: Math.max(getTimestampMs(notification.updatedAt), getTimestampMs(notification.createdAt)),
      };
    })
    .sort((a: any, b: any) => Number(b.unread) - Number(a.unread) || b.sortMs - a.sortMs)
    .map(({ sortMs, ...notification }: any) => notification) as AdminNotification[];
}

function mapAuthEventsSnapshot(snap: any) {
  return snap.docs
    .map((eventDoc: any) => {
      const event = eventDoc.data();
      return {
        id: eventDoc.id,
        userId: String(event.userId || ""),
        type: String(event.type || ""),
        createdAtMs: Math.max(getTimestampMs(event.createdAt), getTimestampMs(event.createdAtIso)),
        createdAtLabel: formatTimestamp(event.createdAt || event.createdAtIso),
      };
    })
    .sort((a: AdminAuthEvent, b: AdminAuthEvent) => b.createdAtMs - a.createdAtMs) as AdminAuthEvent[];
}

function mapSyncDocument(snap: any) {
  const data = snap.data() || {};
  return {
    lastGlobalSyncLabel: formatTimestamp(data.lastGlobalSyncAt || data.lastGlobalSyncAtIso),
    lastGlobalSyncMs: Math.max(getTimestampMs(data.lastGlobalSyncAt), getTimestampMs(data.lastGlobalSyncAtIso)),
    count: Number(data.lastGlobalSyncCount || 0),
  } as AdminSyncStatus;
}

function buildAdminNotification(
  id: string,
  payload: {
    icon?: string;
    title: string;
    desc: string;
    type?: string;
    unread?: boolean;
    time?: string;
  }
): AdminNotification {
  const type = payload.type || "info";
  return {
    id,
    icon: payload.icon || "!",
    bg:
      type === "warn"
        ? "rgba(224,128,0,0.12)"
        : type === "success"
          ? "rgba(40,167,69,0.12)"
          : "rgba(0,85,204,0.1)",
    title: payload.title,
    desc: payload.desc,
    time: payload.time || "recently",
    unread: payload.unread !== false,
    type,
  };
}

function asYear(value: string | number | undefined) {
  if (typeof value === "number") return `y${value}`;
  if (!value) return "y1";
  const normalized = String(value).trim().toLowerCase();
  return normalized.startsWith("y") ? normalized : `y${normalized}`;
}

function normalizeRollNo(value: string | undefined) {
  const normalized = String(value || "").trim().toUpperCase();
  return normalized === "TEMP" ? "" : normalized;
}

function formatTimestamp(value: any) {
  if (!value) return "recently";
  if (typeof value?.toDate === "function") {
    return value.toDate().toLocaleString("en-IN");
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "recently" : parsed.toLocaleString("en-IN");
}

function getTimestampMs(value: any) {
  if (!value) return 0;
  if (typeof value?.toMillis === "function") return value.toMillis();
  if (typeof value?.toDate === "function") return value.toDate().getTime();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

const PRESENCE_WINDOW_MS = 60 * 1000;

function getAdminAccountStatus(user: any) {
  return String(user?.accountStatus || user?.status || "active").toLowerCase();
}

function getAdminPresence(lastSeenMs: number, isDisabled: boolean) {
  if (isDisabled) {
    return { isOnline: false, presenceStatus: "offline" };
  }
  const active = lastSeenMs > 0 && Date.now() - lastSeenMs <= PRESENCE_WINDOW_MS;
  return {
    isOnline: active,
    presenceStatus: active ? "online" : "offline",
  };
}

function getAdminActionError(error: any, fallbackMessage: string) {
  return parseFirebaseError(error, fallbackMessage);
}

function getFunctionsDisabledMessage(action: string) {
  return `${action} is unavailable on Firebase Spark because Cloud Functions are disabled.`;
}

function getStudentSearchValue() {
  if (typeof document === "undefined") return "";
  const input = document.getElementById("s-search") as HTMLInputElement | null;
  return input?.value || "";
}

async function createAdminNotification(
  data: {
    icon?: string;
    title: string;
    desc: string;
    type?: string;
  },
  onCreate?: (notification: AdminNotification) => void
) {
  try {
    const notificationRef = await addDoc(collection(db, "notifications"), {
      icon: data.icon || "!",
      title: data.title,
      desc: data.desc,
      type: data.type || "info",
      unread: true,
      createdAt: serverTimestamp(),
    });

    onCreate?.(
      buildAdminNotification(notificationRef.id, {
        icon: data.icon || "!",
        title: data.title,
        desc: data.desc,
        type: data.type || "info",
        unread: true,
      })
    );
  } catch (error) {
    console.error("Admin notification write failed", {
      title: data.title,
      type: data.type || "info",
      error,
    });
  }
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  downloadBlobFile(filename, blob);
}

function downloadBlobFile(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

type ExportFormat = "xlsx" | "csv" | "json";
type ExportCsvDataset = "students" | "scans";

const EXPORT_DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const EXPORT_DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

function getExportDateStamp() {
  const now = new Date();
  const padValue = (value: number) => String(value).padStart(2, "0");
  return [
    now.getFullYear(),
    padValue(now.getMonth() + 1),
    padValue(now.getDate()),
    "-",
    padValue(now.getHours()),
    padValue(now.getMinutes()),
    padValue(now.getSeconds()),
  ].join("");
}

function asTimestampMillis(value: any): number {
  if (!value) return 0;
  if (typeof value?.toMillis === "function") return Number(value.toMillis()) || 0;
  if (typeof value?.toDate === "function") return value.toDate().getTime();
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatExportDate(value: any) {
  const millis = asTimestampMillis(value);
  if (!millis) return "";
  return EXPORT_DATE_FORMATTER.format(new Date(millis));
}

function formatExportDateTime(value: any) {
  const millis = asTimestampMillis(value);
  if (!millis) return "";
  return EXPORT_DATE_TIME_FORMATTER.format(new Date(millis));
}

function asNumber(value: any) {
  const next = Number(value ?? 0);
  return Number.isFinite(next) ? next : 0;
}

function cleanText(value: any) {
  return String(value ?? "").trim();
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((entry) => stripUndefinedDeep(entry)).filter((entry) => entry !== undefined) as T;
  }
  if (value && typeof value === "object") {
    if (typeof (value as any).toDate === "function") {
      return formatExportDateTime(value) as T;
    }
    const next: Record<string, any> = {};
    Object.entries(value as Record<string, any>).forEach(([key, entry]) => {
      if (entry === undefined) return;
      next[key] = stripUndefinedDeep(entry);
    });
    return next as T;
  }
  return value;
}

function toCsvValue(value: any) {
  const raw = String(value ?? "");
  return `"${raw.replace(/"/g, '""')}"`;
}

function buildCsvContent(columns: Array<{ key: string; label: string }>, rows: Array<Record<string, any>>) {
  const lines = [
    columns.map((column) => toCsvValue(column.label)).join(","),
    ...rows.map((row) => columns.map((column) => toCsvValue(row[column.key])).join(",")),
  ];
  return "\uFEFF" + lines.join("\n");
}

function autoSizeSheet(sheet: XLSX.WorkSheet, columns: Array<{ key: string; label: string }>, rows: Array<Record<string, any>>) {
  sheet["!cols"] = columns.map((column) => {
    const widest = rows.reduce((max, row) => Math.max(max, String(row[column.key] ?? "").length), column.label.length);
    return { wch: Math.min(Math.max(widest + 2, 12), 40) };
  });
}

function buildWorksheet(columns: Array<{ key: string; label: string }>, rows: Array<Record<string, any>>) {
  const aoa = [
    columns.map((column) => column.label),
    ...rows.map((row) => columns.map((column) => row[column.key] ?? "")),
  ];
  const sheet = XLSX.utils.aoa_to_sheet(aoa);
  autoSizeSheet(sheet, columns, rows);
  return sheet;
}

function buildStudentsExport(students: Array<Record<string, any>>) {
  return students.map((student) =>
    stripUndefinedDeep({
      id: cleanText(student.id),
      fullName: cleanText(student.fullName || student.name),
      email: cleanText(student.email).toLowerCase(),
      rollNo: cleanText(student.rollNo),
      department: cleanText(student.dept || student.department),
      year: asNumber(student.year || String(student.yearStr || "").replace(/[^0-9]/g, "")),
      accountStatus: cleanText(student.accountStatus || student.status || "active"),
      presenceStatus: cleanText(student.presenceStatus || student.presenceState || (student.isOnline ? "online" : "offline")),
      rewardPoints: asNumber(student.walletRp ?? student.reward_points ?? student.walletRP),
      monthlyRewardPoints: asNumber(student.monthly_rp_earned ?? student.monthlyRpEarned),
      manualRewardAdjustment: asNumber(student.manual_rp_adjustment ?? student.manualRpAdjustment),
      impactPoints: asNumber(student.impact_points ?? student.impactPoints),
      totalScans: asNumber(student.totalScans),
      totalImpactPoints: asNumber(student.total_impact_points ?? student.totalImpactPoints),
      scansToday: asNumber(student.daily_scan_count ?? student.scansToday),
      sessionVersion: asNumber(student.sessionVersion || 0),
      barcode: cleanText(student.barcode),
      isDisabled: student.isDisabled === true ? "Yes" : "No",
      createdAt: formatExportDateTime(student.createdAt || student.createdAtIso),
      updatedAt: formatExportDateTime(student.updatedAt),
      lastSeenAt: formatExportDateTime(student.lastSeenAt || student.lastSeenMs),
      lastHeartbeatAt: formatExportDateTime(student.lastHeartbeatAt || student.lastHeartbeatMs),
      lastStatusChangedAt: formatExportDateTime(student.lastStatusChangedAt),
    })
  );
}

function buildScansExport(scans: Array<Record<string, any>>, studentMap: Map<string, Record<string, any>>) {
  return scans.map((scan) => {
    const student = studentMap.get(cleanText(scan.studentId || scan.userId)) || {};
    return stripUndefinedDeep({
      id: cleanText(scan.id),
      studentId: cleanText(scan.studentId || scan.userId),
      studentName: cleanText(student.fullName || student.name),
      studentEmail: cleanText(student.email).toLowerCase(),
      rollNo: cleanText(student.rollNo),
      bin: normalizeBinLabel(cleanText(scan.binLabel || scan.binName || scan.binId)),
      barcodeId: cleanText(scan.barcodeId || scan.barcode),
      scanDate: cleanText(scan.date) || formatExportDate(scan.scannedAt || scan.timestamp || scan.createdAt),
      scannedAt: formatExportDateTime(scan.scannedAt || scan.timestamp || scan.createdAt),
      rewardPointsEarned: asNumber(scan.rpEarned ?? scan.rp_earned),
      impactPointsEarned: asNumber(scan.ipEarned ?? scan.points),
      valid: "Yes",
      duplicate: "No",
      source: cleanText(scan.sourceType || scan.source || scan.scanSource),
    });
  });
}

function buildAuthEventsExport(authEvents: Array<Record<string, any>>) {
  return authEvents.map((event) =>
    stripUndefinedDeep({
      id: cleanText(event.id),
      userId: cleanText(event.userId),
      email: cleanText(event.email).toLowerCase(),
      fullName: cleanText(event.fullName || event.name),
      eventType: cleanText(event.type),
      triggeredBy: cleanText(event.triggeredBy),
      triggeredByEmail: cleanText(event.triggeredByEmail).toLowerCase(),
      createdAt: formatExportDateTime(event.createdAt || event.createdAtIso),
      updatedAt: formatExportDateTime(event.updatedAt),
    })
  );
}

function buildMaintenanceExport(maintenance: Record<string, any>) {
  const config = parseMaintenanceConfig(maintenance);
  return stripUndefinedDeep({
    manualMaintenanceEnabled: config.maintenanceManualEnabled ? "Yes" : "No",
    scheduledMaintenanceEnabled: config.maintenanceScheduleEnabled ? "Yes" : "No",
    scheduleDate: cleanText(config.scheduleDate),
    startTime: cleanText(config.startTime),
    endTime: cleanText(config.endTime),
    maintenanceMessage: cleanText(config.maintenanceMessage),
    rpFreezeEnabled: config.rpFreezeEnabled ? "Yes" : "No",
    updatedAt: formatExportDateTime(maintenance.updatedAt),
    updatedBy: cleanText(config.updatedBy),
    updatedByEmail: cleanText(config.updatedByEmail).toLowerCase(),
  });
}

const STUDENT_COLUMNS = [
  { key: "id", label: "Student ID" },
  { key: "fullName", label: "Full Name" },
  { key: "email", label: "Email" },
  { key: "rollNo", label: "Roll Number" },
  { key: "department", label: "Department" },
  { key: "year", label: "Year" },
  { key: "accountStatus", label: "Account Status" },
  { key: "presenceStatus", label: "Presence Status" },
  { key: "rewardPoints", label: "Reward Points" },
  { key: "monthlyRewardPoints", label: "Monthly Reward Points" },
  { key: "manualRewardAdjustment", label: "Manual Reward Adjustment" },
  { key: "totalScans", label: "Total Scans" },
  { key: "impactPoints", label: "Impact Points" },
  { key: "totalImpactPoints", label: "Total Impact Points" },
  { key: "scansToday", label: "Scans Today" },
  { key: "sessionVersion", label: "Session Version" },
  { key: "barcode", label: "Barcode" },
  { key: "isDisabled", label: "Disabled" },
  { key: "createdAt", label: "Created At" },
  { key: "updatedAt", label: "Updated At" },
  { key: "lastSeenAt", label: "Last Seen At" },
  { key: "lastHeartbeatAt", label: "Last Heartbeat At" },
  { key: "lastStatusChangedAt", label: "Last Status Changed At" },
];

const SCAN_COLUMNS = [
  { key: "id", label: "Scan ID" },
  { key: "studentId", label: "Student ID" },
  { key: "studentName", label: "Student Name" },
  { key: "studentEmail", label: "Student Email" },
  { key: "rollNo", label: "Roll Number" },
  { key: "bin", label: "Bin" },
  { key: "barcodeId", label: "Barcode ID" },
  { key: "scanDate", label: "Scan Date" },
  { key: "scannedAt", label: "Scanned At" },
  { key: "rewardPointsEarned", label: "Reward Points Earned" },
  { key: "impactPointsEarned", label: "Impact Points Earned" },
  { key: "valid", label: "Valid Scan" },
  { key: "duplicate", label: "Duplicate Scan" },
  { key: "source", label: "Source" },
];

const AUTH_EVENT_COLUMNS = [
  { key: "id", label: "Event ID" },
  { key: "userId", label: "User ID" },
  { key: "fullName", label: "Full Name" },
  { key: "email", label: "Email" },
  { key: "eventType", label: "Event Type" },
  { key: "triggeredBy", label: "Triggered By" },
  { key: "triggeredByEmail", label: "Triggered By Email" },
  { key: "createdAt", label: "Created At" },
  { key: "updatedAt", label: "Updated At" },
];

const MAINTENANCE_COLUMNS = [
  { key: "manualMaintenanceEnabled", label: "Manual Maintenance Enabled" },
  { key: "scheduledMaintenanceEnabled", label: "Scheduled Maintenance Enabled" },
  { key: "scheduleDate", label: "Schedule Date" },
  { key: "startTime", label: "Start Time" },
  { key: "endTime", label: "End Time" },
  { key: "maintenanceMessage", label: "Message" },
  { key: "rpFreezeEnabled", label: "RP Freeze" },
  { key: "updatedAt", label: "Updated At" },
  { key: "updatedBy", label: "Updated By" },
  { key: "updatedByEmail", label: "Updated By Email" },
];

export default function AdminTerminal() {
  const { signOut } = useApp();
  if (Platform.OS !== "web") {
    return (
      <AccessDeniedScreen
        title="Admin Access Is Web Only"
        message="Admin access is available only on web. Please use the BINGO BIT REWARDS web dashboard."
        actionLabel="SIGN OUT"
        onAction={signOut}
      />
    );
  }
  return <AdminWeb signOut={signOut} />;
}

function AdminWeb({ signOut }: { signOut: () => void }) {
  const [adminAuthReady, setAdminAuthReady] = useState(false);
  const [adminAuthUser, setAdminAuthUser] = useState<FirebaseUser | null>(auth.currentUser);
  const [adminAccessAllowed, setAdminAccessAllowed] = useState<boolean | null>(null);
  const [students, setStudents] = useState<AdminStudent[]>([]);
  const [studentsLoaded, setStudentsLoaded] = useState(false);
  const [studentCount, setStudentCount] = useState<number | null>(null);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [studentProfilesLoaded, setStudentProfilesLoaded] = useState(false);
  const [userDirectory, setUserDirectory] = useState<Record<string, any>>({});
  const [studentDirectory, setStudentDirectory] = useState<Record<string, any>>({});
  const [notifs, setNotifs] = useState<AdminNotification[]>([]);
  const [notifsLoaded, setNotifsLoaded] = useState(false);
  const [scans, setScans] = useState<AdminScan[]>([]);
  const [scansLoading, setScansLoading] = useState(true);
  const [authEvents, setAuthEvents] = useState<AdminAuthEvent[]>([]);
  const [authEventsLoaded, setAuthEventsLoaded] = useState(false);
  const [maintenance, setMaintenance] = useState<AdminMaintenance>({
    maintenanceManualEnabled: false,
    maintenanceScheduleEnabled: false,
    scheduleDate: "",
    startTime: "",
    endTime: "",
    maintenanceMessage: "",
    rpFreezeEnabled: false,
    statusLabel: "Inactive",
    active: false,
    updatedAtLabel: "not configured",
    updatedAtMs: 0,
  });
  const [syncStatus, setSyncStatus] = useState<AdminSyncStatus>({
    lastGlobalSyncLabel: "never",
    lastGlobalSyncMs: 0,
    count: 0,
  });
  const [syncStatusLoaded, setSyncStatusLoaded] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [lastReloadedAt, setLastReloadedAt] = useState(0);
  const [dataErrors, setDataErrors] = useState<AdminDataErrors>({
    students: null,
    scans: null,
    maintenance: null,
    notifications: null,
    authEvents: null,
    syncStatus: null,
    reload: null,
  });
  const initialized = useRef(false);
  const studentsRef = useRef<AdminStudent[]>([]);
  const reloadInFlightRef = useRef<Promise<void> | null>(null);
  const adminHtml = useMemo(() => getAdminHTML(), []);

  useEffect(() => {
    studentsRef.current = students;
  }, [students]);

  const derivedStudents = useMemo(() => students, [students]);

  useEffect(() => {
    studentsRef.current = derivedStudents;
  }, [derivedStudents]);

  useEffect(() => {
    const nextStudents = buildMergedAdminStudents(userDirectory, studentDirectory);
    setStudents(nextStudents);
    if (usersLoaded) {
      setStudentCount(nextStudents.length);
    } else {
      setStudentCount(null);
    }
    setStudentsLoaded(usersLoaded && studentProfilesLoaded);
  }, [studentDirectory, studentProfilesLoaded, userDirectory, usersLoaded]);

  useEffect(() => {
    if (studentCount !== null) {
      console.log("Student Count:", studentCount);
    }
  }, [studentCount]);

  const refreshAdminData = useCallback(async (reason: "initial" | "manual" | "post-action" = "manual") => {
    if (reloadInFlightRef.current) {
      return reloadInFlightRef.current;
    }

    const task = (async () => {
      setIsReloading(true);
      setDataErrors((current) => ({ ...current, reload: null }));

      const [
        usersResult,
        studentProfilesResult,
        scansResult,
        maintenanceResult,
        notificationsResult,
        authEventsResult,
        syncResult,
      ] = await Promise.allSettled([
        getDocs(collection(db, "users")),
        getDocs(collection(db, "students")),
        getDocs(collection(db, "scans")),
        getDoc(doc(db, "system", "maintenance")),
        getDocs(collection(db, "notifications")),
        getDocs(collection(db, "authEvents")),
        getDoc(doc(db, "system", "sync")),
      ]);

      let failureCount = 0;

      if (usersResult.status === "fulfilled") {
        setUserDirectory(mapCollectionSnapshotToDirectory(usersResult.value));
        setUsersLoaded(true);
        setDataErrors((current) => ({ ...current, students: null }));
      } else {
        failureCount += 1;
        const message = getAdminActionError(usersResult.reason, "Unable to reload students right now.");
        console.error("Admin manual reload users failed", usersResult.reason);
        setUsersLoaded(true);
        setDataErrors((current) => ({ ...current, students: message }));
      }

      if (studentProfilesResult.status === "fulfilled") {
        setStudentDirectory(mapCollectionSnapshotToDirectory(studentProfilesResult.value));
        setStudentProfilesLoaded(true);
      } else {
        console.error("Admin manual reload student profiles failed", studentProfilesResult.reason);
        setStudentProfilesLoaded(true);
      }

      if (scansResult.status === "fulfilled") {
        setScans(mapScansSnapshot(scansResult.value));
        setScansLoading(false);
        setDataErrors((current) => ({ ...current, scans: null }));
      } else {
        failureCount += 1;
        const message = getAdminActionError(scansResult.reason, "Unable to reload scan data right now.");
        console.error("Admin manual reload scans failed", scansResult.reason);
        setScansLoading(false);
        setDataErrors((current) => ({ ...current, scans: message }));
      }

      if (maintenanceResult.status === "fulfilled") {
        setMaintenance(mapMaintenanceDocument(maintenanceResult.value));
        setDataErrors((current) => ({ ...current, maintenance: null }));
      } else {
        failureCount += 1;
        const message = getAdminActionError(maintenanceResult.reason, "Unable to reload maintenance settings.");
        console.error("Admin manual reload maintenance failed", maintenanceResult.reason);
        setDataErrors((current) => ({ ...current, maintenance: message }));
      }

      if (notificationsResult.status === "fulfilled") {
        setNotifs(mapNotificationsSnapshot(notificationsResult.value));
        setNotifsLoaded(true);
        setDataErrors((current) => ({ ...current, notifications: null }));
      } else {
        failureCount += 1;
        const message = getAdminActionError(notificationsResult.reason, "Unable to reload notifications.");
        console.error("Admin manual reload notifications failed", notificationsResult.reason);
        setNotifsLoaded(true);
        setDataErrors((current) => ({ ...current, notifications: message }));
      }

      if (authEventsResult.status === "fulfilled") {
        setAuthEvents(mapAuthEventsSnapshot(authEventsResult.value));
        setAuthEventsLoaded(true);
        setDataErrors((current) => ({ ...current, authEvents: null }));
      } else {
        failureCount += 1;
        const message = getAdminActionError(authEventsResult.reason, "Unable to reload login activity.");
        console.error("Admin manual reload auth events failed", authEventsResult.reason);
        setAuthEventsLoaded(true);
        setDataErrors((current) => ({ ...current, authEvents: message }));
      }

      if (syncResult.status === "fulfilled") {
        setSyncStatus(mapSyncDocument(syncResult.value));
        setSyncStatusLoaded(true);
        setDataErrors((current) => ({ ...current, syncStatus: null }));
      } else {
        failureCount += 1;
        const message = getAdminActionError(syncResult.reason, "Unable to reload sync status.");
        console.error("Admin manual reload sync status failed", syncResult.reason);
        setSyncStatusLoaded(true);
        setDataErrors((current) => ({ ...current, syncStatus: message }));
      }

      setLastReloadedAt(Date.now());
      setDataErrors((current) => ({
        ...current,
        reload:
          failureCount > 0
            ? `Reload finished with ${failureCount} issue${failureCount === 1 ? "" : "s"}. Some cards may still show the last good data.`
            : null,
      }));

      if (reason !== "initial" && failureCount > 0) {
        throw new Error(
          failureCount === 1
            ? "Reload finished with 1 issue. Some cards kept the last good data."
            : `Reload finished with ${failureCount} issues. Some cards kept the last good data.`
        );
      }
    })().finally(() => {
      reloadInFlightRef.current = null;
      setIsReloading(false);
    });

    reloadInFlightRef.current = task;
    return task;
  }, []);

  useEffect(() => {
    if (!document.getElementById("admin-manrope-font")) {
      const link = document.createElement("link");
      link.id = "admin-manrope-font";
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600;700;800&display=swap";
      document.head.appendChild(link);
    }

    if (!document.getElementById("admin-terminal-css")) {
      const style = document.createElement("style");
      style.id = "admin-terminal-css";
      style.innerHTML = AdminCSS;
      document.head.appendChild(style);
    }

    return () => {
      document.getElementById("admin-terminal-css")?.remove();
    };
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "users"),
      (snap) => {
        const nextDirectory = mapCollectionSnapshotToDirectory(snap);
        const nextStudentCount = snap.docs.filter((userDoc: any) => normalizeRole(userDoc.data()?.role) === "student").length;
        setUserDirectory(nextDirectory);
        setUsersLoaded(true);
        setStudentCount(nextStudentCount);
        setDataErrors((current) => ({ ...current, students: null }));
      },
      (error) => {
        console.error("Admin users listener failed", error);
        (window as any).__adminLastError = getAdminActionError(error, "Unable to read students from Firestore.");
        setUsersLoaded(true);
        setDataErrors((current) => ({ ...current, students: getAdminActionError(error, "Unable to read students from Firestore.") }));
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "students"),
      (snap) => {
        setStudentDirectory(mapCollectionSnapshotToDirectory(snap));
        setStudentProfilesLoaded(true);
      },
      (error) => {
        console.error("Admin student profiles listener failed", error);
        setStudentProfilesLoaded(true);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "scans"),
      (snap) => {
        setScans(mapScansSnapshot(snap));
        setScansLoading(false);
        setDataErrors((current) => ({ ...current, scans: null }));
      },
      (error) => {
        console.error("Admin scans listener failed", error);
        (window as any).__adminLastError = getAdminActionError(error, "Unable to read scans from Firestore.");
        setScansLoading(false);
        setDataErrors((current) => ({ ...current, scans: getAdminActionError(error, "Unable to read scans from Firestore.") }));
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, "system", "maintenance"),
      (snap) => {
        setMaintenance(mapMaintenanceDocument(snap));
        setDataErrors((current) => ({ ...current, maintenance: null }));
      },
      (error) => {
        console.error("Admin maintenance listener failed", error);
        (window as any).__adminLastError = getAdminActionError(error, "Unable to read maintenance settings.");
        setDataErrors((current) => ({ ...current, maintenance: getAdminActionError(error, "Unable to read maintenance settings.") }));
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "notifications"),
      (snap) => {
        setNotifs(mapNotificationsSnapshot(snap));
        setNotifsLoaded(true);
        setDataErrors((current) => ({ ...current, notifications: null }));
      },
      (error) => {
        console.error("Admin notifications listener failed", error);
        (window as any).__adminLastError = getAdminActionError(error, "Unable to read notifications from Firestore.");
        setNotifsLoaded(true);
        setDataErrors((current) => ({ ...current, notifications: getAdminActionError(error, "Unable to read notifications from Firestore.") }));
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "authEvents"),
      (snap) => {
        setAuthEvents(mapAuthEventsSnapshot(snap));
        setAuthEventsLoaded(true);
        setDataErrors((current) => ({ ...current, authEvents: null }));
      },
      (error) => {
        console.error("Admin auth events listener failed", error);
        (window as any).__adminLastError = getAdminActionError(error, "Unable to read login activity.");
        setAuthEventsLoaded(true);
        setDataErrors((current) => ({ ...current, authEvents: getAdminActionError(error, "Unable to read login activity.") }));
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, "system", "sync"),
      (snap) => {
        setSyncStatus(mapSyncDocument(snap));
        setSyncStatusLoaded(true);
        setDataErrors((current) => ({ ...current, syncStatus: null }));
      },
      (error) => {
        console.error("Admin sync status listener failed", error);
        (window as any).__adminLastError = getAdminActionError(error, "Unable to read sync status.");
        setSyncStatusLoaded(true);
        setDataErrors((current) => ({ ...current, syncStatus: getAdminActionError(error, "Unable to read sync status.") }));
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    console.log("Auth object:", auth);
    console.log("Current user:", auth.currentUser);
    const unsub = onAuthStateChanged(auth, async (user) => {
      console.log("ADMIN AUTH STATE:", user?.uid);
      setAdminAuthUser(user);
      if (!user) {
        setAdminAccessAllowed(false);
        setAdminAuthReady(true);
        return;
      }
      try {
        console.log("LOGIN EMAIL:", user.email);
        if (String(user.email || "").trim().toLowerCase() === ADMIN_EMAIL) {
          setAdminAccessAllowed(true);
          setAdminAuthReady(true);
          return;
        }
        const adminRef = doc(db, "admins", user.uid);
        const adminSnap = await getDoc(adminRef);
        console.log("Admin check:", adminSnap.exists());
        setAdminAccessAllowed(adminSnap.exists());
      } catch (error) {
        console.error("Admin auth access check failed", error);
        setAdminAccessAllowed(false);
      } finally {
        setAdminAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    (window as any).__adminSignOut = signOut;
    (window as any).__adminApi = {
      async addStudent(payload: {
        name: string;
        email: string;
        dept: string;
        year: string;
        rp: number;
        password: string;
        rollNo?: string;
      }) {
        console.error("Admin addStudent disabled", { payload });
        throw new Error(getFunctionsDisabledMessage("Student creation"));
      },

      async saveStudent(
        id: string,
        payload: { name: string; email: string; dept: string; year: string; rollNo?: string; password?: string; rpDelta?: number; rpReason?: string }
      ) {
        const normalizedEmail = String(payload.email || "").trim().toLowerCase();
        const rpDelta = Number(payload.rpDelta || 0);
        try {
          await Promise.all([
            updateDoc(doc(db, "users", id), {
              email: normalizedEmail,
              displayName: String(payload.name || "").trim(),
              dept: String(payload.dept || "").trim(),
              year: String(payload.year || "").trim(),
              rollNo: String(payload.rollNo || "").trim().toUpperCase(),
              ...(rpDelta ? { rp: increment(rpDelta) } : {}),
              updatedAt: serverTimestamp(),
            }),
            updateDoc(doc(db, "students", id), {
              email: normalizedEmail,
              fullName: String(payload.name || "").trim(),
              dept: String(payload.dept || "").trim(),
              year: String(payload.year || "").trim(),
              rollNo: String(payload.rollNo || "").trim().toUpperCase(),
              ...(rpDelta ? { walletRP: increment(rpDelta), walletRp: increment(rpDelta), rp: increment(rpDelta) } : {}),
              updatedAt: serverTimestamp(),
            }),
          ]);

          if (payload.password) {
            console.warn("Admin password reset requested but unsupported in client-only mode", { id });
          }
        } catch (error: any) {
          console.error("Admin saveStudent failed", { id, payload, error });
          throw new Error(getAdminActionError(error, "Unable to save student changes."));
        }
      },

      async adjustStudentOverride(payload: { uid: string; amount: number; reason: string }) {
        try {
          await Promise.all([
            updateDoc(doc(db, "users", payload.uid), {
              rp: increment(payload.amount),
              updatedAt: serverTimestamp(),
            }),
            updateDoc(doc(db, "students", payload.uid), {
              walletRP: increment(payload.amount),
              walletRp: increment(payload.amount),
              rp: increment(payload.amount),
              updatedAt: serverTimestamp(),
            }),
            addDoc(collection(db, "notifications"), {
              title: "Wallet Updated",
              desc: payload.reason,
              message: payload.reason,
              type: payload.amount >= 0 ? "success" : "warn",
              unread: true,
              createdAt: serverTimestamp(),
            }),
          ]);
          return { ok: true };
        } catch (error: any) {
          console.error("Admin adjustStudentOverride failed", { payload, error });
          throw new Error(getAdminActionError(error, "Unable to apply RP override."));
        }
      },

      async setStudentStatus(id: string, nextStatus: string) {
        console.error("Admin setStudentStatus disabled", { id, nextStatus });
        throw new Error(getFunctionsDisabledMessage("Student status updates"));
      },

      async sendBroadcast(message: string) {
        try {
          const cleanedMessage = String(message || "").trim();
          if (!cleanedMessage) {
            throw new Error("Enter a valid broadcast message.");
          }
          await addDoc(collection(db, "notifications"), {
            title: "Admin Broadcast",
            desc: cleanedMessage,
            message: cleanedMessage,
            type: "info",
            unread: true,
            createdAt: serverTimestamp(),
          });
          return { ok: true };
        } catch (error: any) {
          console.error("Admin sendBroadcast failed", { message, error });
          throw new Error(getAdminActionError(error, "Unable to send broadcast."));
        }
      },

      async deleteBroadcast(notificationId: string) {
        try {
          const cleanedId = String(notificationId || "").trim();
          if (!cleanedId) {
            throw new Error("Notification id is required.");
          }
          await deleteDoc(doc(db, "notifications", cleanedId));
          return { ok: true };
        } catch (error: any) {
          console.error("Admin deleteBroadcast failed", { notificationId, error });
          throw new Error(getAdminActionError(error, "Unable to delete broadcast."));
        }
      },

      async applyPolicy(payload: {
        mode: "add" | "remove";
        dept: string;
        year: string;
        value: number;
      }) {
        const adminUid = auth.currentUser?.uid || "";
        const normalizedMode = payload?.mode === "remove" ? "remove" : "add";
        const rawValue = Number(payload?.value || 0);
        const rpDelta = normalizedMode === "remove" ? -Math.abs(rawValue) : Math.abs(rawValue);
        const selectedDept = String(payload?.dept || "all").trim().toLowerCase();
        const selectedYear = String(payload?.year || "all").trim().toLowerCase();

        if (!adminUid) {
          throw new Error("You must be signed in as an admin.");
        }
        if (!rawValue || Number.isNaN(rawValue)) {
          throw new Error("Enter a valid RP value.");
        }

        try {
          const [adminUserSnap, adminStudentSnap, usersSnap] = await Promise.all([
            getDoc(doc(db, "users", adminUid)),
            getDoc(doc(db, "students", adminUid)),
            getDocs(collection(db, "users")),
          ]);

          const adminUserRole = String(adminUserSnap.data()?.role || "").toLowerCase();
          const adminStudentRole = String(adminStudentSnap.data()?.role || "").toLowerCase();
          if (adminUserRole !== "admin" && adminStudentRole !== "admin") {
            console.error("Admin applyPolicy rejected: non-admin attempted update", {
              adminUid,
              adminUserRole,
              adminStudentRole,
              payload,
            });
            throw new Error("Only admins can apply RP policy.");
          }

          const matchedUsers = usersSnap.docs.filter((userDoc) => {
            const data = userDoc.data() || {};
            const role = String(data.role || "student").toLowerCase();
            const department = String(data.dept || data.department || "").trim().toLowerCase();
            const year = asYear(data.year || data.yearStr).toLowerCase();

            return (
              role !== "admin" &&
              (selectedDept === "all" || department === selectedDept) &&
              (selectedYear === "all" || year === selectedYear)
            );
          });

          if (!matchedUsers.length) {
            return { count: 0 };
          }

          await Promise.all(
            matchedUsers.map(async (userDoc) => {
              try {
                console.log("Admin applyPolicy updating user", {
                  targetUserId: userDoc.id,
                  rpDelta,
                });
                await updateDoc(doc(db, "users", userDoc.id), {
                  rp: increment(rpDelta),
                  updatedAt: serverTimestamp(),
                });
                const updatedUserSnap = await getDoc(doc(db, "users", userDoc.id));
                console.log("Admin applyPolicy updated RP", {
                  targetUserId: userDoc.id,
                  rp: Number(updatedUserSnap.data()?.rp ?? 0) || 0,
                });
              } catch (error) {
                console.error("Admin applyPolicy user update failed", {
                  adminUid,
                  targetUserId: userDoc.id,
                  rpDelta,
                  payload,
                  error,
                });
                throw error;
              }
            })
          );

          return { count: matchedUsers.length };
        } catch (error: any) {
          console.error("Admin applyPolicy failed", {
            adminUid,
            payload,
            code: error?.code || "",
            message: error?.message || String(error || ""),
            error,
          });
          throw new Error(getAdminActionError(error, "Unable to apply RP policy."));
        }
      },

      async runGlobalSync() {
        console.error("Admin runGlobalSync disabled");
        throw new Error(getFunctionsDisabledMessage("Global sync"));
      },

      async markAllRead() {
        try {
          const notificationsSnap = await getDocs(collection(db, "notifications"));
          const unreadDocs = notificationsSnap.docs.filter((notificationDoc) => notificationDoc.data().unread !== false);
          if (!unreadDocs.length) return { count: 0 };

          const batch = writeBatch(db);
          unreadDocs.forEach((notificationDoc) => {
            batch.update(notificationDoc.ref, {
              unread: false,
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
          setNotifs((current) => current.map((notification) => ({ ...notification, unread: false })));
          return { count: unreadDocs.length };
        } catch (error: any) {
          console.error("Admin markAllRead failed", { error });
          throw new Error(getAdminActionError(error, "Unable to mark notifications as read."));
        }
      },

      async saveSystemSettings(payload: {
        maintenanceManualEnabled: boolean;
        maintenanceScheduleEnabled: boolean;
        scheduleDate: string;
        startTime: string;
        endTime: string;
        maintenanceMessage: string;
        rpFreezeEnabled: boolean;
      }) {
        const adminUid = auth.currentUser?.uid || "";
        const adminEmail = auth.currentUser?.email || "";
        try {
          const nextMaintenanceDoc = {
            maintenanceManualEnabled: payload.maintenanceManualEnabled === true,
            maintenanceScheduleEnabled: payload.maintenanceScheduleEnabled === true,
            scheduleDate: String(payload.scheduleDate || "").trim(),
            startTime: String(payload.startTime || "").trim(),
            endTime: String(payload.endTime || "").trim(),
            maintenanceMessage: String(payload.maintenanceMessage || "").trim(),
            rpFreezeEnabled: payload.rpFreezeEnabled === true,
            updatedAt: serverTimestamp(),
            updatedBy: adminUid,
            updatedByEmail: adminEmail,
          };

          await setDoc(doc(db, "system", "maintenance"), nextMaintenanceDoc, { merge: true });

          const nextState = resolveMaintenanceState(nextMaintenanceDoc);
          setMaintenance({
            maintenanceManualEnabled: nextMaintenanceDoc.maintenanceManualEnabled,
            maintenanceScheduleEnabled: nextMaintenanceDoc.maintenanceScheduleEnabled,
            scheduleDate: nextMaintenanceDoc.scheduleDate,
            startTime: nextMaintenanceDoc.startTime,
            endTime: nextMaintenanceDoc.endTime,
            maintenanceMessage: nextMaintenanceDoc.maintenanceMessage,
            rpFreezeEnabled: nextMaintenanceDoc.rpFreezeEnabled,
            statusLabel:
              nextState.active
                ? nextState.source === "manual"
                  ? "Active"
                  : "Window Running"
                : nextState.status === "scheduled"
                  ? "Scheduled"
                  : "Inactive",
            active: nextState.active,
            updatedAtLabel: "just now",
            updatedAtMs: Date.now(),
          });
          return { ok: true };
        } catch (error: any) {
          console.error("Admin saveSystemSettings failed", { payload, error });
          throw new Error(getAdminActionError(error, "Unable to save maintenance settings."));
        }
      },

      async reloadDashboard() {
        try {
          await refreshAdminData("manual");
          return { ok: true, reloadedAt: Date.now() };
        } catch (error: any) {
          console.error("Admin reloadDashboard failed", error);
          throw new Error(getAdminActionError(error, "Reload failed. Please try again."));
        }
      },

      async exportData(options: { format: ExportFormat; csvDataset?: ExportCsvDataset; studentIds?: string[]; includeAllStudents?: boolean }) {
        try {
          const [usersSnap, studentsSnap, scansSnap, authEventsSnap, maintenanceSnap] = await Promise.all([
            getDocs(collection(db, "users")),
            getDocs(collection(db, "students")),
            getDocs(collection(db, "scans")),
            getDocs(collection(db, "authEvents")),
            getDoc(doc(db, "system", "maintenance")),
          ]);

          const format = options?.format || "xlsx";
          const csvDataset = options?.csvDataset === "scans" ? "scans" : "students";
          const dateStamp = getExportDateStamp();
          const selectedStudentIds = new Set((options?.studentIds || []).map((entry) => String(entry || "")));

          const userMap = new Map<string, Record<string, any>>();
          usersSnap.docs.forEach((userDoc) => {
            userMap.set(userDoc.id, { id: userDoc.id, ...userDoc.data() });
          });
          const studentDocs = studentsSnap.docs
            .map((studentDoc) => {
              const studentData = studentDoc.data() || {};
              return {
                ...(userMap.get(studentDoc.id) || {}),
                id: studentDoc.id,
                ...studentData,
                rp: Number((userMap.get(studentDoc.id) || {}).rp ?? studentData.rp ?? 0) || 0,
                walletRP: Number((userMap.get(studentDoc.id) || {}).rp ?? studentData.walletRP ?? 0) || 0,
              };
            })
            .filter((student: any) => String(student.role || "student").toLowerCase() !== "admin");
          const scanCountsByStudent = new Map<string, number>();
          scansSnap.docs.forEach((scanDoc) => {
            const scan = scanDoc.data() || {};
            const ownerId = String(scan.studentId || scan.userId || "");
            if (!ownerId) return;
            scanCountsByStudent.set(ownerId, Number(scanCountsByStudent.get(ownerId) || 0) + 1);
          });
          const studentMap = new Map<string, Record<string, any>>();
          studentDocs.forEach((student: any) => {
            studentMap.set(String(student.id || ""), {
              ...student,
              totalScans: Number(scanCountsByStudent.get(String(student.id || "")) || 0),
            });
          });

          const scopedStudents = Array.from(studentMap.values()).filter((student: any) => {
            if (options?.includeAllStudents) return true;
            if (!selectedStudentIds.size) return true;
            return selectedStudentIds.has(String(student.id || ""));
          });

          const studentsExport = buildStudentsExport(scopedStudents);
          const scansExport = buildScansExport(
            scansSnap.docs.map((scanDoc) => ({ id: scanDoc.id, ...scanDoc.data() })),
            studentMap
          );
          const authEventsExport = buildAuthEventsExport(
            authEventsSnap.docs.map((eventDoc) => ({ id: eventDoc.id, ...eventDoc.data() }))
          );
          const maintenanceExport = buildMaintenanceExport(maintenanceSnap.data() || {});

          if (format === "csv") {
            const isStudents = csvDataset === "students";
            const filename = isStudents
              ? `${options?.includeAllStudents ? "bingo-bit-all-students" : "bingo-bit-student-list"}-${dateStamp}.csv`
              : `bingo-bit-scans-${dateStamp}.csv`;
            const columns = isStudents ? STUDENT_COLUMNS : SCAN_COLUMNS;
            const rows = isStudents ? studentsExport : scansExport;
            const content = buildCsvContent(columns, rows);
            downloadTextFile(filename, content, "text/csv;charset=utf-8");
            return {
              format: "csv" as const,
              fileName: filename,
              count: rows.length,
              message: `${isStudents ? "Students" : "Scans"} CSV downloaded`,
            };
          }

          if (format === "json") {
            const payload = stripUndefinedDeep({
              exportedAt: new Date().toISOString(),
              students: studentsExport,
              scans: scansExport,
              authEvents: authEventsExport,
              maintenance: maintenanceExport,
            });
            const filename = `bingo-bit-backup-${dateStamp}.json`;
            downloadTextFile(filename, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
            return {
              format: "json" as const,
              fileName: filename,
              count: studentsExport.length + scansExport.length + authEventsExport.length,
              message: "JSON backup downloaded",
            };
          }

          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, buildWorksheet(STUDENT_COLUMNS, studentsExport), "Students");
          XLSX.utils.book_append_sheet(workbook, buildWorksheet(SCAN_COLUMNS, scansExport), "Scans");
          XLSX.utils.book_append_sheet(workbook, buildWorksheet(AUTH_EVENT_COLUMNS, authEventsExport), "Login Activity");
          XLSX.utils.book_append_sheet(workbook, buildWorksheet(MAINTENANCE_COLUMNS, [maintenanceExport]), "Maintenance");

          const filename = `${options?.includeAllStudents ? "bingo-bit-all-students" : "bingo-bit-student-list"}-${dateStamp}.xlsx`;
          const workbookBuffer = XLSX.write(workbook, {
            bookType: "xlsx",
            type: "array",
            compression: true,
          });
          downloadBlobFile(
            filename,
            new Blob([workbookBuffer], {
              type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            })
          );

          return {
            format: "xlsx" as const,
            fileName: filename,
            count: studentsExport.length + scansExport.length + authEventsExport.length,
            message: "Excel report downloaded",
          };
        } catch (error: any) {
          console.error("Admin exportData failed", { options, error });
          throw new Error(getAdminActionError(error, "Unable to export admin data."));
        }
      },
    };

  }, [refreshAdminData, signOut]);

  useEffect(() => {
    if (initialized.current || !adminAuthReady || !adminAuthUser || adminAccessAllowed !== true) return;
    initialized.current = true;
    injectAdminScripts();
    return () => {
      initialized.current = false;
      if (typeof (window as any).__adminCleanup === "function") {
        (window as any).__adminCleanup();
      }
    };
  }, [adminAccessAllowed, adminAuthReady, adminAuthUser]);

  useEffect(() => {
    (window as any).__adminStudents = derivedStudents;
    (window as any).__adminStudentsLoaded = studentsLoaded;
    if (typeof (window as any).__adminQueueStudentsRefresh === "function") {
      (window as any).__adminQueueStudentsRefresh();
    } else if (typeof (window as any).buildStudentsTable === "function") {
      (window as any).buildStudentsTable(getStudentSearchValue());
    }
    if (typeof (window as any).updateDarkBars === "function") {
      (window as any).updateDarkBars();
    }
    if (typeof (window as any).__adminQueueChartsRefresh === "function") {
      (window as any).__adminQueueChartsRefresh();
    } else if (typeof (window as any).refreshCharts === "function") {
      (window as any).refreshCharts();
    }
  }, [derivedStudents, studentsLoaded]);

  useEffect(() => {
    (window as any).__adminScans = scans;
    (window as any).__adminScansLoading = scansLoading;
    if (typeof (window as any).__adminQueueStudentModalRefresh === "function") {
      (window as any).__adminQueueStudentModalRefresh();
    } else if (typeof (window as any).refreshStudentModal === "function") {
      (window as any).refreshStudentModal();
    }
    if (typeof (window as any).__adminQueueChartsRefresh === "function") {
      (window as any).__adminQueueChartsRefresh();
    } else if (typeof (window as any).refreshCharts === "function") {
      (window as any).refreshCharts();
    }
  }, [scans, scansLoading]);

  useEffect(() => {
    (window as any).__adminMaintenance = maintenance;
    if (typeof (window as any).__adminQueueMaintenanceRefresh === "function") {
      (window as any).__adminQueueMaintenanceRefresh();
    } else if (typeof (window as any).refreshMaintenanceUi === "function") {
      (window as any).refreshMaintenanceUi();
    }
    if (typeof (window as any).buildAlerts === "function") {
      (window as any).buildAlerts();
    }
  }, [maintenance]);

  useEffect(() => {
    (window as any).__adminAuthEvents = authEvents;
    (window as any).__adminAuthEventsLoaded = authEventsLoaded;
    if (typeof (window as any).__adminQueueChartsRefresh === "function") {
      (window as any).__adminQueueChartsRefresh();
    } else if (typeof (window as any).refreshCharts === "function") {
      (window as any).refreshCharts();
    }
  }, [authEvents, authEventsLoaded]);

  useEffect(() => {
    (window as any).__adminSyncStatus = syncStatus;
    (window as any).__adminSyncStatusLoaded = syncStatusLoaded;
    if (typeof (window as any).__adminQueueSyncRefresh === "function") {
      (window as any).__adminQueueSyncRefresh();
    } else if (typeof (window as any).refreshSyncCard === "function") {
      (window as any).refreshSyncCard();
    }
    if (typeof (window as any).buildAlerts === "function") {
      (window as any).buildAlerts();
    }
  }, [syncStatus, syncStatusLoaded]);

  useEffect(() => {
    (window as any).__adminNotifs = notifs;
    (window as any).__adminNotifsLoaded = notifsLoaded;
    if (typeof (window as any).__adminQueueNotificationsRefresh === "function") {
      (window as any).__adminQueueNotificationsRefresh();
    } else if (typeof (window as any).buildNotifications === "function") {
      (window as any).buildNotifications();
    }
    if (typeof (window as any).buildAlerts === "function") {
      (window as any).buildAlerts();
    }
    const badge = document.getElementById("notif-badge");
    if (badge) {
      const unread = notifs.filter((notification) => notification.unread).length;
      badge.textContent = String(unread);
      badge.style.display = unread > 0 ? "" : "none";
    }
  }, [notifs, notifsLoaded]);

  useEffect(() => {
    (window as any).__adminIsReloading = isReloading;
    (window as any).__adminDataErrors = dataErrors;
    (window as any).__adminLastReloadedAt = lastReloadedAt;
    if (typeof (window as any).__adminQueueReloadRefresh === "function") {
      (window as any).__adminQueueReloadRefresh();
    } else if (typeof (window as any).syncReloadUi === "function") {
      (window as any).syncReloadUi();
    }
    if (typeof (window as any).__adminQueueChartsRefresh === "function") {
      (window as any).__adminQueueChartsRefresh();
    } else if (typeof (window as any).refreshCharts === "function") {
      (window as any).refreshCharts();
    }
    if (typeof (window as any).__adminQueueStudentsRefresh === "function") {
      (window as any).__adminQueueStudentsRefresh();
    } else if (typeof (window as any).buildStudentsTable === "function") {
      (window as any).buildStudentsTable(getStudentSearchValue());
    }
  }, [dataErrors, isReloading, lastReloadedAt]);

  if (!adminAuthReady) {
    return (
      <div style={{ width: "100%", height: "100vh", display: "grid", placeItems: "center", background: "#0b1020", color: "#fff", fontWeight: 800 }}>
        Loading...
      </div>
    );
  }

  if (!adminAuthUser) {
    return (
      <div style={{ width: "100%", height: "100vh", display: "grid", placeItems: "center", background: "#0b1020", color: "#fff", fontWeight: 800 }}>
        Not logged in
      </div>
    );
  }

  if (adminAccessAllowed === false) {
    return (
      <div style={{ width: "100%", height: "100vh", display: "grid", placeItems: "center", background: "#0b1020", color: "#fff", fontWeight: 800 }}>
        Access Denied
      </div>
    );
  }

  return (
    <div
      id="admin-root"
      dangerouslySetInnerHTML={{ __html: adminHtml }}
      style={{ width: "100%", height: "100vh", overflow: "hidden", display: "flex" }}
    />
  );
}

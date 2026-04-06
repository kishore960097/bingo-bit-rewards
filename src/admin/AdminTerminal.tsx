import React, { useEffect, useRef, useState } from "react";
import { Platform, View } from "react-native";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { useApp } from "../context/AppContext";
import { db, functions } from "../services/firebase";
import { AdminCSS } from "./AdminCSS";
import { getAdminHTML } from "./AdminTerminalHTML";
import { injectAdminScripts } from "./AdminTerminalScripts";

type AdminStudent = {
  id: string;
  name: string;
  email: string;
  rp: number;
  dept: string;
  year: string;
  status: string;
  last: string;
  color: string;
  barcode: string;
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

function buildAdminStudent(
  id: string,
  payload: {
    name: string;
    email: string;
    dept: string;
    year: string;
    rp?: number;
    status?: string;
    last?: string;
    color?: string;
    barcode?: string;
  }
): AdminStudent {
  return {
    id,
    name: payload.name,
    email: payload.email.toLowerCase(),
    rp: Number(payload.rp || 0),
    dept: String(payload.dept || "cse").toLowerCase(),
    year: asYear(payload.year),
    status: String(payload.status || "active").toLowerCase(),
    last: payload.last || "recently",
    color: payload.color || "#0055cc",
    barcode: payload.barcode || `BC2026${id.slice(0, 4).toUpperCase()}`,
  };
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

async function createAdminNotification(
  data: {
    icon?: string;
    title: string;
    desc: string;
    type?: string;
  },
  onCreate?: (notification: AdminNotification) => void
) {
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
}

export default function AdminTerminal() {
  const { signOut } = useApp();
  if (Platform.OS !== "web") {
    return <View style={{ flex: 1, backgroundColor: "#0B1220" }} />;
  }
  return <AdminWeb signOut={signOut} />;
}

function AdminWeb({ signOut }: { signOut: () => void }) {
  const [students, setStudents] = useState<AdminStudent[]>([]);
  const [notifs, setNotifs] = useState<AdminNotification[]>([]);
  const initialized = useRef(false);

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
    const q = query(collection(db, "students"), where("role", "==", "student"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const colors = ["#0055cc", "#28a745", "#e08000", "#d92b2b", "#7c3aed", "#0891b2"];
        const list = snap.docs
          .map((studentDoc, index) => {
            const user = studentDoc.data();
            return {
              id: studentDoc.id,
              name: user.fullName || user.full_name || user.name || user.email?.split("@")[0] || "Student",
              email: user.email || "",
              rp: Number(user.reward_points ?? user.walletRP ?? user.rp ?? 0),
              dept: String(user.dept || user.department || "cse").toLowerCase(),
              year: asYear(user.year || user.yearStr),
              status: String(user.status || "active").toLowerCase(),
              last: formatTimestamp(user.lastSeen || user.updatedAt || user.createdAt),
              color: user.color || colors[index % colors.length],
              barcode: user.barcode || `BC2026${studentDoc.id.slice(0, 4).toUpperCase()}`,
              sortMs: Math.max(
                getTimestampMs(user.updatedAt),
                getTimestampMs(user.createdAt),
                getTimestampMs(user.lastSeen)
              ),
            };
          })
          .sort((a, b) => b.sortMs - a.sortMs)
          .map(({ sortMs, ...student }) => student);
        setStudents(list);
      },
      (error) => {
        console.error("Admin students listener failed", error);
        (window as any).__adminLastError = error?.message || "Unable to read students from Firestore.";
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "notifications"),
      (snap) => {
        const list = snap.docs
          .map((notificationDoc) => {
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
          .sort((a, b) => Number(b.unread) - Number(a.unread) || b.sortMs - a.sortMs)
          .map(({ sortMs, ...notification }) => notification);
        setNotifs(list);
      },
      (error) => {
        console.error("Admin notifications listener failed", error);
        (window as any).__adminLastError = error?.message || "Unable to read notifications from Firestore.";
      }
    );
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
      }) {
        const studentRef = doc(collection(db, "students"));
        const nowBarcode = `BC${Date.now().toString().slice(-8)}`;
        const optimisticStudent = buildAdminStudent(studentRef.id, {
          name: payload.name,
          email: payload.email,
          dept: payload.dept,
          year: payload.year,
          rp: payload.rp,
          status: "active",
          last: "recently",
          color: "#0055cc",
          barcode: nowBarcode,
        });

        await setDoc(studentRef, {
          fullName: payload.name,
          email: payload.email.toLowerCase(),
          dept: payload.dept.toUpperCase(),
          year: Number(String(payload.year).replace(/[^0-9]/g, "")) || 1,
          reward_points: payload.rp,
          impact_points: 0,
          daily_scan_count: 0,
          current_month: new Date().toISOString().slice(0, 7),
          last_scan_date: new Date().toISOString().slice(0, 10),
          bin_scan_counts: {},
          walletRP: payload.rp,
          impactPoints: 0,
          scansToday: 0,
          streakDays: 0,
          role: "student",
          status: "active",
          barcode: nowBarcode,
          color: "#0055cc",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          source: "admin-dashboard",
        });
        setStudents((current) => [optimisticStudent, ...current.filter((student) => student.id !== studentRef.id)]);

        await createAdminNotification(
          {
            icon: "+",
            title: "Student added",
            desc: `${payload.name} was added from the admin dashboard.`,
            type: "success",
          },
          (notification) => {
            setNotifs((current) => [notification, ...current.filter((item) => item.id !== notification.id)]);
          }
        );
      },

      async saveStudent(
        id: string,
        payload: { name: string; email: string; dept: string; year: string; password?: string }
      ) {
        await updateDoc(doc(db, "students", id), {
          fullName: payload.name,
          email: payload.email.toLowerCase(),
          dept: payload.dept.toUpperCase(),
          year: Number(String(payload.year).replace(/[^0-9]/g, "")) || 1,
          updatedAt: serverTimestamp(),
        });
        setStudents((current) =>
          current.map((student) =>
            student.id === id
              ? {
                  ...student,
                  name: payload.name,
                  email: payload.email.toLowerCase(),
                  dept: payload.dept.toLowerCase(),
                  year: asYear(payload.year),
                  last: "recently",
                }
              : student
          )
        );

        if (payload.password) {
          const resetPassword = httpsCallable(functions, "resetStudentPassword");
          await resetPassword({
            uid: id,
            newPassword: payload.password,
          });

          await createAdminNotification(
            {
              icon: "*",
              title: "Student password reset",
              desc: `${payload.name} received a new admin-issued password.`,
              type: "warn",
            },
            (notification) => {
              setNotifs((current) => [notification, ...current.filter((item) => item.id !== notification.id)]);
            }
          );
        }
      },

      async sendBroadcast(message: string) {
        await createAdminNotification(
          {
            icon: "i",
            title: "Broadcast sent",
            desc: message,
            type: "info",
          },
          (notification) => {
            setNotifs((current) => [notification, ...current.filter((item) => item.id !== notification.id)]);
          }
        );
      },

      async applyPolicy(payload: {
        mode: "add" | "remove";
        dept: string;
        year: string;
        value: number;
      }) {
        const studentsSnap = await getDocs(query(collection(db, "students"), where("role", "==", "student")));
        const matching = studentsSnap.docs.filter((studentDoc) => {
          const student = studentDoc.data();
          const deptOk = payload.dept === "all" || String(student.dept || "").toLowerCase() === payload.dept;
          const yearOk = payload.year === "all" || asYear(student.year || student.yearStr) === payload.year;
          return deptOk && yearOk;
        });

        if (!matching.length) {
          throw new Error("No students matched the selected filters.");
        }

        const batch = writeBatch(db);
        matching.forEach((studentDoc) => {
          const student = studentDoc.data();
          const current = Number(student.reward_points ?? student.walletRP ?? 0);
          const nextValue =
            payload.mode === "add"
              ? current + payload.value
              : Math.max(0, current - payload.value);

          batch.update(studentDoc.ref, {
            reward_points: nextValue,
            walletRP: nextValue,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();

        const updatedStudentIds = new Set(matching.map((studentDoc) => studentDoc.id));
        setStudents((current) =>
          current.map((student) =>
            updatedStudentIds.has(student.id)
              ? {
                  ...student,
                  rp:
                    payload.mode === "add"
                      ? Number(student.rp || 0) + payload.value
                      : Math.max(0, Number(student.rp || 0) - payload.value),
                  last: "recently",
                }
              : student
          )
        );

        await createAdminNotification(
          {
            icon: "=",
            title: "Bulk RP policy applied",
            desc: `${payload.mode === "add" ? "+" : "-"}${payload.value} RP applied to ${matching.length} students.`,
            type: "success",
          },
          (notification) => {
            setNotifs((current) => [notification, ...current.filter((item) => item.id !== notification.id)]);
          }
        );

        return { count: matching.length };
      },

      async runGlobalSync() {
        const studentsSnap = await getDocs(query(collection(db, "students"), where("role", "==", "student")));
        await setDoc(
          doc(db, "system", "sync"),
          {
            lastGlobalSyncAt: serverTimestamp(),
            lastGlobalSyncCount: studentsSnap.size,
          },
          { merge: true }
        );

        await createAdminNotification(
          {
            icon: "o",
            title: "Global sync complete",
            desc: `${studentsSnap.size} student records were refreshed.`,
            type: "success",
          },
          (notification) => {
            setNotifs((current) => [notification, ...current.filter((item) => item.id !== notification.id)]);
          }
        );

        return { count: studentsSnap.size };
      },

      async markAllRead() {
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
      },
    };

    if (initialized.current) return;
    initialized.current = true;
    setTimeout(() => injectAdminScripts(), 100);
  }, [signOut]);

  useEffect(() => {
    (window as any).__adminStudents = students;
    if (typeof (window as any).buildStudentsTable === "function") {
      (window as any).buildStudentsTable("");
    }
    if (typeof (window as any).updateDarkBars === "function") {
      (window as any).updateDarkBars();
    }
  }, [students]);

  useEffect(() => {
    (window as any).__adminNotifs = notifs;
    if (typeof (window as any).buildNotifications === "function") {
      (window as any).buildNotifications();
    }
    const badge = document.getElementById("notif-badge");
    if (badge) {
      const unread = notifs.filter((notification) => notification.unread).length;
      badge.textContent = String(unread);
      badge.style.display = unread > 0 ? "" : "none";
    }
  }, [notifs]);

  return (
    <div
      id="admin-root"
      dangerouslySetInnerHTML={{ __html: getAdminHTML() }}
      style={{ width: "100%", height: "100vh", overflow: "hidden", display: "flex" }}
    />
  );
}

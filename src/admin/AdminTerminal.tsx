// src/admin/AdminTerminal.tsx
import React, { useState, useEffect, useRef } from "react";
import { View, Platform } from "react-native";
import { useApp } from "../context/AppContext";
import { AdminCSS } from "./AdminCSS";
import { getAdminHTML } from "./AdminTerminalHTML";
import { injectAdminScripts } from "./AdminTerminalScripts";
import { db } from "../services/firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
} from "firebase/firestore";

export default function AdminTerminal() {
  const { signOut } = useApp();
  if (Platform.OS !== "web") return <View style={{ flex: 1, backgroundColor: "#0B1220" }} />;
  return <AdminWeb signOut={signOut} />;
}

function AdminWeb({ signOut }: { signOut: () => void }) {
  const [students, setStudents] = useState<any[]>([]);
  const [notifs, setNotifs] = useState<any[]>([]);
  const initialized = useRef(false);

  // Inject CSS and Google Font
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

  // Firebase: listen to students
  useEffect(() => {
    const q = query(collection(db, "students"), where("role", "==", "student"));
    const unsub = onSnapshot(q, (snap) => {
      const COLORS = ["#0055cc","#28a745","#e08000","#d92b2b","#7c3aed","#0891b2"];
      const list: any[] = [];
      let idx = 0;
      snap.forEach((d) => {

        const u = d.data();
        list.push({
          id: d.id,
          name: u.fullName || u.full_name || u.name || u.email?.split("@")[0] || "Student",
          email: u.email || "",
          rp: u.walletRP || u.rp || 0,
          dept: u.dept || u.department || "cse",
          year: u.year ? "y" + u.year : (u.yearStr || "y1"),
          status: u.status || "active",
          last: u.lastSeen ? new Date(u.lastSeen).toLocaleDateString("en-IN") : "recently",
          color: COLORS[idx % COLORS.length],
          barcode: u.barcode || "BC2026" + d.id.slice(0, 4).toUpperCase(),
        });
        idx++;
      });
      setStudents(list);
    });
    return () => unsub();
  }, []);

  // Firebase: listen to notifications
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "notifications"), (snap) => {
      const list: any[] = [];
      snap.forEach((d) => {
        const n = d.data();
        list.push({
          id: d.id,
          icon: n.icon || "📢",
          bg: "rgba(0,85,204,0.1)",
          title: n.title || "System Notification",
          desc: n.desc || n.message || n.body || "",
          time: n.createdAt?.toDate?.()?.toLocaleString("en-IN") || "recently",
          unread: n.unread !== false,
          type: n.type || "info",
        });
      });
      setNotifs(list);
    });
    return () => unsub();
  }, []);

  // Initial script injection
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    (window as any).__adminSignOut = signOut;
    setTimeout(() => injectAdminScripts(), 100);
  }, []);

  // Sync Firebase students to window and refresh table
  useEffect(() => {
    (window as any).__adminStudents = students;
    if (typeof (window as any).buildStudentsTable === "function") {
      (window as any).buildStudentsTable("");
    }
    if (typeof (window as any).updateDarkBars === "function") {
      (window as any).updateDarkBars();
    }
  }, [students]);

  // Sync Firebase notifications to window and refresh list
  useEffect(() => {
    (window as any).__adminNotifs = notifs;
    if (typeof (window as any).buildNotifications === "function") {
      (window as any).buildNotifications();
    }
    const nb = document.getElementById("notif-badge");
    if (nb) {
      const unread = notifs.filter((n) => n.unread).length;
      nb.textContent = String(unread);
      nb.style.display = unread > 0 ? "" : "none";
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

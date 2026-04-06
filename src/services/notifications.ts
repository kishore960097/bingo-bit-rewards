import { auth, db } from "../services/firebase";
import { collection, doc, getCountFromServer, getDocs, orderBy, query, serverTimestamp, setDoc, limit, where } from "firebase/firestore";

export type InboxNotification = {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
};

function getNotificationReadDocId(uid: string, notificationId: string) {
  return `${uid}_${notificationId}`;
}

async function fetchReadMap(uid: string) {
  const readsSnap = await getDocs(query(collection(db, "notificationReads"), where("userId", "==", uid)));
  const readIds = new Set<string>();
  readsSnap.forEach((readDoc) => {
    const data = readDoc.data();
    if (data.notificationId) {
      readIds.add(String(data.notificationId));
    }
  });
  return readIds;
}

export async function fetchNotifications(): Promise<InboxNotification[]> {
  if (!auth.currentUser) return [];

  const uid = auth.currentUser.uid;
  const [notificationsSnap, readIds] = await Promise.all([
    getDocs(query(collection(db, "notifications"), orderBy("createdAt", "desc"), limit(20))),
    fetchReadMap(uid),
  ]);

  const notifications: InboxNotification[] = [];
  notificationsSnap.forEach((notificationDoc) => {
    const data = notificationDoc.data();
    notifications.push({
      id: notificationDoc.id,
      title: String(data.title || ""),
      message: String(data.desc || data.message || ""),
      type: String(data.type || "INSTRUCTION"),
      isRead: readIds.has(notificationDoc.id),
      createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    });
  });

  return notifications;
}

export async function markNotificationRead(notificationId: string) {
  if (!auth.currentUser) return;

  const uid = auth.currentUser.uid;
  const readRef = doc(db, "notificationReads", getNotificationReadDocId(uid, notificationId));
  await setDoc(readRef, {
    userId: uid,
    notificationId,
    readAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function markAllNotificationsRead(notificationIds: string[]) {
  if (!auth.currentUser || !notificationIds.length) return;
  await Promise.all(notificationIds.map((id) => markNotificationRead(id)));
}

export async function fetchUnreadCount(): Promise<number> {
  try {
    if (!auth.currentUser) return 0;

    const uid = auth.currentUser.uid;
    const [notificationsCountSnap, readsCountSnap] = await Promise.all([
      getCountFromServer(collection(db, "notifications")),
      getCountFromServer(query(collection(db, "notificationReads"), where("userId", "==", uid))),
    ]);

    return Math.max(0, notificationsCountSnap.data().count - readsCountSnap.data().count);
  } catch {
    return 0;
  }
}

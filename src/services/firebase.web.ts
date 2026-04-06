import {
  getAuth,
  initializeAuth,
  browserLocalPersistence,
  Auth,
} from "firebase/auth";
import { app, db, storage, firebaseBootStatus, runFirebasePreflightCheck } from "./firebase.shared";

let internalAuth: Auth | null = null;
if (!app) {
  console.log("Firebase init error:", "Firebase app not configured");
} else {
  try {
    internalAuth = initializeAuth(app, { persistence: browserLocalPersistence });
  } catch (error: any) {
    const code = String(error?.code || "").toLowerCase();
    const message = String(error?.message || "").toLowerCase();
    const alreadyInitialized =
      code.includes("already-exists") ||
      code.includes("auth/already-initialized") ||
      message.includes("already been initialized");

    if (!alreadyInitialized) {
      console.log("Firebase init error:", error);
    }

    try {
      internalAuth = getAuth(app);
    } catch {
      internalAuth = null;
    }
  }
}

const auth = internalAuth as Auth;

export { app, auth, db, storage, firebaseBootStatus, runFirebasePreflightCheck };

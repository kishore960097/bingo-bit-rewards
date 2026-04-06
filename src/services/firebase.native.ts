import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FirebaseAuth from "@firebase/auth";
import { app, db, storage, firebaseBootStatus, runFirebasePreflightCheck } from "./firebase.shared";

const { getAuth, initializeAuth } = FirebaseAuth;
const getReactNativePersistence = (
  FirebaseAuth as typeof FirebaseAuth & {
    getReactNativePersistence: (storage: typeof AsyncStorage) => FirebaseAuth.Persistence;
  }
).getReactNativePersistence;

function initializeNativeAuth(): FirebaseAuth.Auth | null {
  if (!app) {
    console.log("Firebase init error:", "Firebase app not configured");
    return null;
  }
  try {
    return initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (error: any) {
    const code = String(error?.code || "").toLowerCase();
    const message = String(error?.message || "").toLowerCase();
    const alreadyInitialized =
      code.includes("already-exists") ||
      code.includes("auth/already-initialized") ||
      message.includes("already been initialized");

    if (alreadyInitialized) {
      return getAuth(app);
    }

    console.log("Firebase init error:", error);
    try {
      return getAuth(app);
    } catch {
      return null;
    }
  }
}

const internalAuth = initializeNativeAuth();
const auth = internalAuth as FirebaseAuth.Auth;

export { app, auth, db, storage, firebaseBootStatus, runFirebasePreflightCheck };

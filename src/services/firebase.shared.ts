import Constants from "expo-constants";
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { doc, getDoc, getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

const requiredVars = [
  "EXPO_PUBLIC_FIREBASE_API_KEY",
  "EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "EXPO_PUBLIC_FIREBASE_PROJECT_ID",
  "EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "EXPO_PUBLIC_FIREBASE_APP_ID",
] as const;

type FirebaseBootStatus = {
  isConfigured: boolean;
  warnings: string[];
  configError: string | null;
};

const extra = Constants.expoConfig?.extra ?? {};
const getConfigValue = (key: (typeof requiredVars)[number] | "EXPO_PUBLIC_FIREBASE_DATABASE_URL") =>
  String(extra[key] || "").trim();

const missingVars = requiredVars.filter((key) => !getConfigValue(key));
const configWarnings: string[] = [];
const firebaseConfig = {
  apiKey: getConfigValue("EXPO_PUBLIC_FIREBASE_API_KEY"),
  authDomain: getConfigValue("EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN"),
  projectId: getConfigValue("EXPO_PUBLIC_FIREBASE_PROJECT_ID"),
  storageBucket: getConfigValue("EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET"),
  messagingSenderId: getConfigValue("EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"),
  appId: getConfigValue("EXPO_PUBLIC_FIREBASE_APP_ID"),
  databaseURL: getConfigValue("EXPO_PUBLIC_FIREBASE_DATABASE_URL") || undefined,
};

console.log("Firebase config:", {
  projectId: firebaseConfig.projectId || "(missing)",
  authDomain: firebaseConfig.authDomain || "(missing)",
  hasApiKey: Boolean(firebaseConfig.apiKey),
  hasAppId: Boolean(firebaseConfig.appId),
});

if (getConfigValue("EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN") && !getConfigValue("EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN").includes(".")) {
  configWarnings.push("`EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` looks invalid.");
}
if (getConfigValue("EXPO_PUBLIC_FIREBASE_PROJECT_ID") && /\s/.test(getConfigValue("EXPO_PUBLIC_FIREBASE_PROJECT_ID"))) {
  configWarnings.push("`EXPO_PUBLIC_FIREBASE_PROJECT_ID` must not contain spaces.");
}

if (missingVars.length) {
  configWarnings.push(
    `[Firebase] Missing required environment variable(s): ${missingVars.join(", ")}.`
  );
}
const configError =
  missingVars.length > 0
    ? `Firebase not configured. Missing: ${missingVars.join(", ")}`
    : null;

let internalApp: FirebaseApp | null = null;
let internalDb: Firestore | null = null;
let internalStorage: FirebaseStorage | null = null;
if (configError) {
  console.log("Firebase config missing");
} else {
  try {
    internalApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    internalDb = getFirestore(internalApp);
    internalStorage = getStorage(internalApp);
  } catch (error) {
    console.log("Startup crash:", error);
    configWarnings.push("[Firebase] App initialization failed.");
  }
}

const app = internalApp as FirebaseApp;
const db = internalDb as Firestore;
const storage = internalStorage as FirebaseStorage;

const firebaseBootStatus: FirebaseBootStatus = {
  isConfigured: Boolean(internalApp && internalDb) && !configError,
  warnings: configWarnings,
  configError,
};

async function runFirebasePreflightCheck() {
  const warnings = [...firebaseBootStatus.warnings];
  if (!firebaseBootStatus.isConfigured || !internalDb) {
    if (firebaseBootStatus.configError) {
      warnings.push(firebaseBootStatus.configError);
    }
    return {
      ok: false,
      warnings,
    };
  }
  try {
    await getDoc(doc(db, "system", "maintenance"));
  } catch (error: any) {
    const code = String(error?.code || "").toLowerCase();
    if (!code.includes("permission-denied") && !code.includes("unavailable")) {
      warnings.push("Firestore preflight check could not read the maintenance document.");
    }
  }
  return {
    ok: firebaseBootStatus.isConfigured,
    warnings,
  };
}

export {
  app,
  db,
  storage,
  firebaseConfig,
  firebaseBootStatus,
  runFirebasePreflightCheck,
};

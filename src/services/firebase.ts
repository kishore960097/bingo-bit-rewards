import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
// @ts-ignore
import { getAuth, initializeAuth, inMemoryPersistence, Auth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { Platform } from "react-native";

// Validate required environment variables up front — fail loudly, not silently.
const requiredVars = [
  "EXPO_PUBLIC_FIREBASE_API_KEY",
  "EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "EXPO_PUBLIC_FIREBASE_PROJECT_ID",
  "EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "EXPO_PUBLIC_FIREBASE_APP_ID",
] as const;

for (const key of requiredVars) {
  if (!process.env[key]) {
    throw new Error(
      `[Firebase] Missing required environment variable: ${key}.\n` +
        "Ensure your .env file exists and contains all EXPO_PUBLIC_FIREBASE_* keys.\n" +
        "Restart Metro after adding or changing .env values."
    );
  }
}

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY as string,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN as string,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID as string,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET as string,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID as string,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID as string,
};

// Singleton — safe across hot-reloads
let app: FirebaseApp;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

// Use in-memory persistence so every app launch / page refresh starts unauthenticated.
// Users must always explicitly sign in — no auto-login.
let auth: Auth;
try {
  auth = initializeAuth(app, { persistence: inMemoryPersistence });
} catch {
  // Already initialized (e.g. hot-reload) — grab the existing instance
  auth = getAuth(app);
}

import { getFunctions } from "firebase/functions";
const functions = getFunctions(app);

const db = getFirestore(app);

export { app, auth, db, functions };

import { signOut } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth } from "./firebase";
import { clearStoredIdentity } from "./identity";
import { clearLogs } from "./logs";
import { clearDeviceBinding } from "./deviceLock";

const EXTRA_RESET_KEYS = [
  "bb.logs.v1",
  "bb.authUser.v1",
  "bb.identity.v1",
];

export async function clearLocalTestState() {
  await signOut(auth).catch(() => undefined);
  await Promise.all([
    clearStoredIdentity().catch(() => undefined),
    clearLogs().catch(() => undefined),
    clearDeviceBinding().catch(() => undefined),
    AsyncStorage.multiRemove(EXTRA_RESET_KEYS).catch(() => undefined),
  ]);
}

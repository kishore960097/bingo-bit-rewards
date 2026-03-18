import { Platform } from "react-native";

// Keys for storage
const DEVICE_ID_KEY = "bingo_bit_device_id";
const BOUND_EMAIL_KEY = "bingo_bit_bound_email";

// ─── Platform-safe storage helpers ───────────────────────────────────────────
async function secureGet(key: string): Promise<string | null> {
    if (Platform.OS === "web") {
        return localStorage.getItem(key);
    }
    const SecureStore = await import("expo-secure-store");
    return SecureStore.getItemAsync(key);
}

async function secureSet(key: string, value: string): Promise<void> {
    if (Platform.OS === "web") {
        localStorage.setItem(key, value);
        return;
    }
    const SecureStore = await import("expo-secure-store");
    return SecureStore.setItemAsync(key, value);
}

async function secureDel(key: string): Promise<void> {
    if (Platform.OS === "web") {
        localStorage.removeItem(key);
        return;
    }
    const SecureStore = await import("expo-secure-store");
    return SecureStore.deleteItemAsync(key);
}

// ─── Web-safe UUID generation ─────────────────────────────────────────────────
function generateUUID(): string {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    // Fallback for environments without crypto.randomUUID
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
    });
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function getDeviceId(): Promise<string> {
    let deviceId = await secureGet(DEVICE_ID_KEY);
    if (!deviceId) {
        deviceId = generateUUID();
        await secureSet(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
}

export async function getBoundEmail(): Promise<string | null> {
    return secureGet(BOUND_EMAIL_KEY);
}

export async function bindDeviceToEmail(email: string): Promise<void> {
    const current = await getBoundEmail();
    if (!current) {
        await secureSet(BOUND_EMAIL_KEY, email.toLowerCase().trim());
    }
}

export async function clearDeviceBinding(): Promise<void> {
    await secureDel(BOUND_EMAIL_KEY);
}

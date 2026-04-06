// src/services/logs.ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const LOGS_KEY = "bb.logs.v1";

export type LogEntry = {
    id: string;
    userId: string;
    barcode: string;
    itemName: string;
    brand: string;
    category: string;
    packSize: string;
    mrp: string;
    manufactureDate: string;
    expiryDate: string;
    recycleTip: string;
    scanSource: "camera" | "manual";
    scanTimestamp: number;
    notes: string;
};

function dateKey(d: Date) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export async function getAllLogs(): Promise<LogEntry[]> {
    const raw = await AsyncStorage.getItem(LOGS_KEY);
    if (!raw) return [];
    try {
        return JSON.parse(raw) as LogEntry[];
    } catch {
        return [];
    }
}

export async function saveLogs(logs: LogEntry[]): Promise<void> {
    await AsyncStorage.setItem(LOGS_KEY, JSON.stringify(logs));
}

export async function clearLogs(): Promise<void> {
    await AsyncStorage.removeItem(LOGS_KEY);
}

export async function addLog(entry: LogEntry): Promise<void> {
    const logs = await getAllLogs();
    logs.unshift(entry);
    await saveLogs(logs.slice(0, 1000));
}

export function getLogsByDate(logs: LogEntry[], date: Date): LogEntry[] {
    const k = dateKey(date);
    return logs.filter((l) => dateKey(new Date(l.scanTimestamp)) === k);
}

// src/lib/apiClient.ts
// Shared HTTP client for the Bingo Bit backend (Express + JWT).
// All frontend modules should use this instead of calling fetch directly.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/api';

export const TOKEN_KEY = 'bb.jwt.v1';

/** Load JWT from AsyncStorage */
export async function getStoredToken(): Promise<string | null> {
    try {
        return await AsyncStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
}

/** Save JWT to AsyncStorage */
export async function storeToken(token: string): Promise<void> {
    await AsyncStorage.setItem(TOKEN_KEY, token);
}

/** Clear JWT from AsyncStorage */
export async function clearToken(): Promise<void> {
    await AsyncStorage.removeItem(TOKEN_KEY);
}

interface ApiResult<T> {
    data: T | null;
    error: string | null;
    status: number;
}

/**
 * Generic fetch wrapper for the backend API.
 * Automatically reads JWT from AsyncStorage and attaches it as Bearer token.
 * Returns { data, error, status } — never throws.
 */
export async function api<T = any>(
    path: string,
    options: RequestInit = {},
    overrideToken?: string | null,
): Promise<ApiResult<T>> {
    try {
        const token = overrideToken !== undefined
            ? overrideToken
            : await getStoredToken();

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.headers as Record<string, string> | undefined || {}),
        };

        const response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            headers,
        });

        // Handle empty/non-JSON responses (e.g. 204 No Content)
        let data: any = null;
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
            data = await response.json();
        }

        if (!response.ok) {
            const errMsg = data?.error || data?.message || `HTTP ${response.status}`;
            return { data: null, error: errMsg, status: response.status };
        }

        return { data, error: null, status: response.status };
    } catch (err: any) {
        // Network error, timeout, backend offline
        const connected = err?.message?.includes('Network request failed')
            || err?.message?.includes('Failed to fetch')
            || err?.message?.includes('fetch');
        const friendlyMsg = connected
            ? 'Cannot reach server. Ensure the backend is running and the API URL is correct.'
            : err?.message || 'Unexpected error';
        return { data: null, error: friendlyMsg, status: 0 };
    }
}

/** Convenience wrappers */
export const apiGet = <T>(path: string, token?: string | null) =>
    api<T>(path, { method: 'GET' }, token);

export const apiPost = <T>(path: string, body: object, token?: string | null) =>
    api<T>(path, { method: 'POST', body: JSON.stringify(body) }, token);

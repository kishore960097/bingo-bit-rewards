// src/hooks/useUnreadNotifications.ts
// Polls the backend every 30 seconds to keep the badge count live.
import { useEffect, useRef, useState } from 'react';
import { fetchUnreadCount } from '../api/notifications';

/**
 * Returns the current unread notification count.
 * Automatically refreshes every `intervalMs` milliseconds (default 30s).
 */
export function useUnreadCount(intervalMs = 30_000) {
    const [count, setCount] = useState(0);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const refresh = async () => {
        try {
            const n = await fetchUnreadCount();
            setCount(n);
        } catch {
            // silently ignore — user might not be logged in yet
        }
    };

    useEffect(() => {
        refresh();
        intervalRef.current = setInterval(refresh, intervalMs);
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [intervalMs]);

    return { count, refresh };
}

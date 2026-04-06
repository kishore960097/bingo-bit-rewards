import { useEffect, useRef, useState } from 'react';
import { fetchUnreadCount } from '../services/notifications';

export function useUnreadCount(intervalMs = 30_000) {
  const [count, setCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  const refresh = async () => {
    try {
      const nextCount = await fetchUnreadCount();
      if (mountedRef.current) {
        setCount(nextCount);
      }
    } catch (error) {
      console.warn('Unread notification refresh failed', error);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    refresh();
    intervalRef.current = setInterval(refresh, intervalMs);
    return () => {
      mountedRef.current = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [intervalMs]);

  return { count, refresh };
}

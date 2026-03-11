// Notifications — no backend server. Returns empty sets gracefully.
import { supabase } from '../lib/supabase';

export interface AppNotification {
    id: string;
    type: 'UPDATE' | 'INSTRUCTION' | 'ALERT' | 'EVENT';
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
}

export const fetchInbox = async (): Promise<AppNotification[]> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

    if (error && !error.message.includes('relation "public.notifications" does not exist')) {
        console.error('fetchInbox error:', error.message);
    }

    return (data || []).map((n: any) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        isRead: n.read ?? false,
        createdAt: n.created_at,
    }));
};

export const fetchNotifications = async () => [];

/** Returns the number of unread notifications for the currently authenticated user.
 *  Silently returns 0 if the user is not logged in, or if the notifications table
 *  does not yet exist in Supabase (graceful degradation). */
export const fetchUnreadCount = async (): Promise<number> => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return 0;

        const { count, error } = await supabase
            .from('notifications')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('read', false);

        if (error) {
            // Table may not exist yet — degrade gracefully
            if (error.message.includes('relation "public.notifications" does not exist')) return 0;
            console.warn('fetchUnreadCount error:', error.message);
            return 0;
        }

        return count ?? 0;
    } catch {
        return 0;
    }
};
export const markRead = async (id: string) => {
    await supabase.from('notifications').update({ read: true }).eq('id', id);
};
export const markAllRead = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
        await supabase.from('notifications').update({ read: true }).eq('user_id', user.id);
    }
};
export const sendAdminNotification = async (_payload: any) => ({ ok: true });
export const fetchAdminNotifications = async () => [];

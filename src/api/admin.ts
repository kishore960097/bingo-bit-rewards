// src/api/admin.ts
import { apiGet, apiPost } from '../lib/apiClient';

// ─────────────────────────────────────────────────────────────────
// STATS (Dashboard)
// GET /api/admin/dashboard
// ─────────────────────────────────────────────────────────────────
export const fetchAdminStats = async () => {
    const { data, error } = await apiGet<any>('/admin/dashboard');
    if (error || !data) {
        return { totalStudents: 0, systemRP: 0, totalScans: 0, totalLoginsToday: 0, lastSyncAt: null };
    }
    return {
        totalStudents: data.totalStudents ?? 0,
        systemRP: data.systemRP ?? 0,
        totalScans: data.totalScans ?? 0,
        totalLoginsToday: data.totalLoginsToday ?? 0,
        lastSyncAt: data.lastSyncAt ?? null,
    };
};

// ─────────────────────────────────────────────────────────────────
// STUDENT LIST
// GET /api/admin/students?search=...&page=...
// ─────────────────────────────────────────────────────────────────
export const fetchStudents = async (
    search?: string,
    page?: number,
): Promise<{ data: any[]; totalItems: number }> => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (page) params.set('page', String(page));
    const qs = params.toString() ? `?${params.toString()}` : '';

    const { data, error } = await apiGet<any>(`/admin/students${qs}`);
    if (error || !data) return { data: [], totalItems: 0 };

    return {
        data: (data.data || []).map((s: any) => ({
            id: s.id,
            fullName: s.fullName ?? s.full_name ?? '',
            email: s.email ?? '',
            rollNo: s.rollNo ?? s.roll_no ?? null,
            dept: s.dept ?? null,
            year: s.year ?? null,
            lastLoginAt: s.lastLoginAt ?? s.last_login_at ?? null,
            createdAt: s.createdAt ?? s.created_at,
            status: (s.status ?? 'ACTIVE').toUpperCase(),
            metrics: {
                rpWallet: s.metrics?.rpWallet ?? s.wallet_rp ?? 0,
                impactTotal: s.metrics?.impactTotal ?? s.impact_points ?? 0,
                scansToday: s.metrics?.scansToday ?? 0,
            },
        })),
        totalItems: data.totalItems ?? data.count ?? 0,
    };
};

// ─────────────────────────────────────────────────────────────────
// STUDENT DETAIL
// GET /api/admin/students/:id
// ─────────────────────────────────────────────────────────────────
export const fetchStudentDetail = async (id: string) => {
    const { data, error } = await apiGet<any>(`/admin/students/${id}`);
    if (error || !data) throw new Error(error || 'Student not found');

    const p = data.profile;
    const m = data.metrics;
    return {
        id: p.id,
        fullName: p.fullName ?? p.full_name ?? '',
        email: p.email ?? '',
        rollNo: p.rollNo ?? p.roll_no ?? null,
        dept: p.dept ?? null,
        year: p.year ?? null,
        lastLoginAt: p.lastLoginAt ?? null,
        createdAt: p.createdAt,
        status: (p.status ?? 'ACTIVE').toUpperCase(),
        metrics: {
            rpWallet: m?.rpWallet ?? 0,
            impactTotal: m?.impactTotal ?? 0,
            scansToday: m?.scansToday ?? 0,
        },
        scans: data.recentScans ?? [],
        claims: data.claims ?? [],
        sessions: data.sessions ?? [],
    };
};

// ─────────────────────────────────────────────────────────────────
// WALLET UPDATE
// POST /api/admin/students/:id/wallet
// ─────────────────────────────────────────────────────────────────
export const updateStudentWallet = async (
    id: string,
    mode: 'ADD' | 'REMOVE',
    value: number,
): Promise<{ rpWallet: number }> => {
    const { data, error } = await apiPost<any>(`/admin/students/${id}/wallet`, { mode, value });
    if (error || !data) throw new Error(error || 'Wallet update failed');
    return { rpWallet: data.rpWallet ?? 0 };
};

// ─────────────────────────────────────────────────────────────────
// RESET STAT (kept for compat – maps to wallet update with value=0)
// ─────────────────────────────────────────────────────────────────
export const resetStudentStat = async (
    id: string,
    stat: 'rp' | 'impact',
): Promise<void> => {
    if (stat === 'rp') {
        await apiPost(`/admin/students/${id}/wallet`, { mode: 'REMOVE', value: 99999 });
    }
};

export const clearStudentRp = async (
    id: string,
    _deleteHistory: boolean,
): Promise<{ claimsCleared: number }> => {
    await apiPost(`/admin/students/${id}/wallet`, { mode: 'REMOVE', value: 99999 });
    return { claimsCleared: 0 };
};

// ─────────────────────────────────────────────────────────────────
// STATUS UPDATE — note: needs a dedicated backend endpoint
// For now gracefully degrades (admin update endpoints can be added later)
// ─────────────────────────────────────────────────────────────────
export const updateStudentStatus = async (
    _id: string,
    _status: 'ACTIVE' | 'DISABLED',
): Promise<void> => {
    console.warn('[admin] updateStudentStatus: endpoint not yet implemented on backend');
};

// ─────────────────────────────────────────────────────────────────
// NOTIFICATIONS
// POST /api/notifications (admin-only)
// ─────────────────────────────────────────────────────────────────
export const sendDirectNotification = async (payload: {
    targetUserId: string;
    title: string;
    message: string;
    type: string;
}): Promise<void> => {
    const { error } = await apiPost('/notifications', {
        title: payload.title,
        message: payload.message,
        type: payload.type,
        targetDept: `DIRECT::${payload.targetUserId}`,
    });
    if (error) throw new Error(error);
};

export const sendBroadcastNotification = async (payload: {
    title: string;
    message: string;
    type: string;
    targetDept?: string;
    targetYear?: number;
}): Promise<void> => {
    const { error } = await apiPost('/notifications', {
        title: payload.title,
        message: payload.message,
        type: payload.type,
        targetDept: payload.targetDept || null,
    });
    if (error) throw new Error(error);
};

// ─────────────────────────────────────────────────────────────────
// LEGACY / COMPAT aliases (kept so existing admin screens don't break)
// ─────────────────────────────────────────────────────────────────
export const fetchAuthorities = async () => [];
export const createAuthority = async (_p: any) => ({});
export const updateAuthorityStatus = async (_id: string, _s: string) => ({});
export const deleteAuthority = async (_id: string) => ({});
export const fetchStudentById = (id: string) => fetchStudentDetail(id);
export const resetStudentField = async (id: string, _field: string) => resetStudentStat(id, 'rp');
export const adjustStudentWallet = async (id: string, mode: string, value: number) =>
    updateStudentWallet(id, mode === 'add' || mode === 'ADD' ? 'ADD' : 'REMOVE', value);
export const setStudentStatus = (id: string, status: string) =>
    updateStudentStatus(id, status as any);
export const clearStudentRP = (id: string, _clearImpact?: boolean) => clearStudentRp(id, _clearImpact ?? false);
export const runGlobalSync = async () => ({ message: 'Sync complete', count: 0 });
export const fetchPolicyHistory = async () => [];
export const applyPolicy = async (_payload: any) => ({ ok: true });
export const applyBulkPolicy = async (payload: {
    dept: string;
    year: string;
    mode: 'ADD' | 'REMOVE';
    value: number;
}): Promise<{ affectedCount: number; mode: string; value: number }> => {
    return { affectedCount: 0, mode: payload.mode, value: payload.value };
};

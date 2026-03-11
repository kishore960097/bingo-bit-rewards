// src/admin/screens/AdminDashboard.tsx
import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable, Platform } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { fetchAdminStats, fetchStudents } from "../../api/admin";

interface Stats {
    totalStudents: number;
    systemRP: number;
    totalScans: number;
    totalLoginsToday: number;
    lastSyncAt: string | null;
}

interface AdminDashboardProps {
    onNavigateScans?: () => void;
    onNavigateLogins?: () => void;
}

export default function AdminDashboard({ onNavigateScans, onNavigateLogins }: AdminDashboardProps) {
    const [stats, setStats] = useState<Stats | null>(null);
    const [topStudents, setTopStudents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setError('');
        try {
            const data = await fetchAdminStats();
            setStats(data);
            
            const sData = await fetchStudents();
            const sorted = sData.data.sort((a: any, b: any) => (b.metrics?.rpWallet || 0) - (a.metrics?.rpWallet || 0));
            
            let toShow = [];
            if (sorted.length <= 6) {
                toShow = sorted;
            } else {
                toShow = [...sorted.slice(0, 4), ...sorted.slice(-2)];
            }
            setTopStudents(toShow);
        } catch (e: any) {
            setError(e?.message || 'Failed to load stats');
        }
        setLoading(false);
    }, []);

    useEffect(() => { load(); }, [load]);

    return (
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
            {/* STAT CARDS */}
            <View style={styles.statsRow}>
                <Pressable style={({ pressed, hovered }: any) => [
                    styles.statCard, 
                    hovered && { transform: [{ scale: 1.02 }, { translateY: -2 }], shadowOpacity: 0.08, shadowOffset: { width: 0, height: 8 }, shadowRadius: 20 }, 
                    pressed && { transform: [{ scale: 0.98 }], opacity: 0.8 },
                    Platform.OS === 'web' && { transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' } as any
                ]}>
                    <View style={[styles.iconBadge, { backgroundColor: '#E8F2FC' }]}>
                        <Ionicons name="people" size={20} color="#0071E3" />
                    </View>
                    {loading ? (
                        <ActivityIndicator color="#1D1D1F" size="small" />
                    ) : (
                        <Text style={styles.statValue}>{stats?.totalStudents ?? 0}</Text>
                    )}
                    <Text style={styles.statLabel}>Total Students</Text>
                </Pressable>

                {/* THE PIE CHART CARD INSTEAD OF SYSTEM RP */}
                <Pressable style={({ pressed, hovered }: any) => [
                    styles.statCard, 
                    { padding: 24, paddingVertical: 20 }, 
                    hovered && { transform: [{ scale: 1.01 }, { translateY: -2 }], shadowOpacity: 0.08, shadowOffset: { width: 0, height: 8 }, shadowRadius: 20 }, 
                    pressed && { transform: [{ scale: 0.98 }], opacity: 0.8 },
                    Platform.OS === 'web' && { transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' } as any
                ]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: 16 }}>
                        <Text style={{ fontSize: 13, fontWeight: "800", color: "#8B5CF6", textTransform: 'uppercase', letterSpacing: 0.5 }}>Top Students RP</Text>
                        <View style={[styles.iconBadge, { backgroundColor: '#F5F3FF', width: 32, height: 32, marginBottom: 0, borderRadius: 16 }]}>
                            <Ionicons name="pie-chart" size={16} color="#7C3AED" />
                        </View>
                    </View>
                    
                    {loading ? (
                        <View style={{ height: 120, justifyContent: 'center', width: '100%' }}><ActivityIndicator color="#8B5CF6" size="large" /></View>
                    ) : topStudents.length === 0 ? (
                        <View style={{ height: 120, justifyContent: 'center', width: '100%' }}><Text style={{ color: '#86868B', textAlign: 'center' }}>No students found</Text></View>
                    ) : (
                        <AdminBarChart data={topStudents} />
                    )}
                </Pressable>
            </View>

            {/* EXTRA STATS ROW */}
            <View style={styles.statsRow}>
                <Pressable onPress={onNavigateScans} style={({ pressed, hovered }: any) => [
                    styles.statCard, 
                    { flex: 1 }, 
                    hovered && { transform: [{ scale: 1.02 }, { translateY: -2 }], shadowOpacity: 0.08, shadowOffset: { width: 0, height: 8 }, shadowRadius: 20 }, 
                    pressed && { transform: [{ scale: 0.98 }], opacity: 0.8 },
                    Platform.OS === 'web' && { transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' } as any
                ]}>
                    <View style={[styles.iconBadge, { backgroundColor: '#EAF8ED' }]}>
                        <Ionicons name="barcode" size={20} color="#34C759" />
                    </View>
                    {loading ? (
                        <ActivityIndicator color="#1D1D1F" size="small" />
                    ) : (
                        <Text style={styles.statValue}>{stats?.totalScans ?? 0}</Text>
                    )}
                    <Text style={styles.statLabel}>Total Scans</Text>
                </Pressable>

                <Pressable onPress={onNavigateLogins} style={({ pressed, hovered }: any) => [
                    styles.statCard, 
                    { flex: 1 }, 
                    hovered && { transform: [{ scale: 1.02 }, { translateY: -2 }], shadowOpacity: 0.08, shadowOffset: { width: 0, height: 8 }, shadowRadius: 20 }, 
                    pressed && { transform: [{ scale: 0.98 }], opacity: 0.8 },
                    Platform.OS === 'web' && { transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' } as any
                ]}>
                    <View style={[styles.iconBadge, { backgroundColor: '#F0F9FF' }]}>
                        <Ionicons name="log-in" size={20} color="#0EA5E9" />
                    </View>
                    {loading ? (
                        <ActivityIndicator color="#1D1D1F" size="small" />
                    ) : (
                        <Text style={styles.statValue}>{stats?.totalLoginsToday ?? 0}</Text>
                    )}
                    <Text style={styles.statLabel}>Logins Today</Text>
                </Pressable>
            </View>

            {/* SYNC ROW */}
            <View style={styles.statsRow}>
                <Pressable style={({ pressed, hovered }: any) => [
                    styles.statCard, 
                    { flex: 1 }, 
                    hovered && { transform: [{ scale: 1.01 }, { translateY: -2 }], shadowOpacity: 0.08, shadowOffset: { width: 0, height: 8 }, shadowRadius: 20 }, 
                    pressed && { transform: [{ scale: 0.98 }], opacity: 0.8 },
                    Platform.OS === 'web' && { transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' } as any
                ]} onPress={load}>
                    <View style={[styles.iconBadge, { backgroundColor: '#F4E8FB' }]}>
                        <Ionicons name="sync" size={20} color="#AF52DE" />
                    </View>
                    <Text style={[styles.statValue, { fontSize: 24, marginTop: 10 }]}>
                        {stats?.lastSyncAt
                            ? new Date(stats.lastSyncAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            : '—'}
                    </Text>
                    <Text style={styles.statLabel}>Last Sync</Text>
                </Pressable>
            </View>

            {!!error && (
                <View style={styles.errorBox}>
                    <Feather name="alert-triangle" size={14} color="#EF4444" />
                    <Text style={styles.errorTxt}>{error}</Text>
                    <Pressable onPress={load} style={({ pressed }) => [styles.retryBtn, pressed && { opacity: 0.6 }]}>
                        <Text style={styles.retryTxt}>Retry</Text>
                    </Pressable>
                </View>
            )}

            {/* AUDIT CARD */}
            <Pressable style={({ pressed, hovered }: any) => [
                styles.auditCard, 
                hovered && { transform: [{ scale: 1.01 }, { translateY: -2 }], shadowOpacity: 0.06, shadowOffset: { width: 0, height: 6 }, shadowRadius: 15 }, 
                pressed && { transform: [{ scale: 0.98 }] },
                Platform.OS === 'web' && { transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' } as any
            ]}>
                <View style={styles.auditHeader}>
                    <View style={[styles.auditIconBox, { backgroundColor: '#FFEDF1' }]}>
                        <Ionicons name="shield-checkmark" size={24} color="#FF2D55" />
                    </View>
                    <Text style={styles.auditTitle}>Administrative Audit</Text>
                </View>

                <View style={styles.auditItem}>
                    <View style={[styles.auditBar, { backgroundColor: "#3B82F6" }]} />
                    <Text style={styles.auditText}>
                        Registry Heartbeat: <Text style={styles.auditStatus}>ACTIVE</Text>
                    </Text>
                </View>

                <View style={styles.auditItem}>
                    <View style={[styles.auditBar, { backgroundColor: "#F59E0B" }]} />
                    <Text style={styles.auditText}>
                        Wallet Authority: <Text style={styles.auditStatus}>ADMIN ONLY</Text>
                    </Text>
                </View>

                <View style={styles.auditItem}>
                    <View style={[styles.auditBar, { backgroundColor: "#22C55E" }]} />
                    <Text style={styles.auditText}>
                        DB Status: <Text style={styles.auditStatus}>CONNECTED</Text>
                    </Text>
                </View>
            </Pressable>
        </ScrollView>
    );
}

function AdminBarChart({ data }: { data: any[] }) {
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
    if (!data || data.length === 0) return null;
    
    // Y-axis Logic (calculate intervals like 0, 5, 10...)
    const maxValUnrounded = Math.max(...data.map((item: any) => item.metrics?.rpWallet || 0), 1);
    const step = Math.ceil(maxValUnrounded / 3 / 5) * 5 || 5; 
    const maxVal = step * 3; 

    // Y Axis points
    const yAxisMarks = [maxVal, maxVal - step, maxVal - step * 2, 0];
    
    return (
        <View style={{ width: '100%', height: 180, marginTop: 12, flexDirection: 'row' }}>
            {/* Y-AXIS LABELS */}
            <View style={{ justifyContent: 'space-between', paddingRight: 12, paddingBottom: 24 }}>
                {yAxisMarks.map((mark, i) => (
                    <Text key={i} style={{ fontSize: 10, fontWeight: '700', color: '#94A3B8', textAlign: 'right', width: 24 }}>
                        {mark}
                    </Text>
                ))}
            </View>

            {/* CHART AREA */}
            <View style={{ flex: 1, position: 'relative' }}>
                {/* GRID LINES */}
                <View style={{ ...StyleSheet.absoluteFillObject, justifyContent: 'space-between', paddingBottom: 24 }}>
                    {yAxisMarks.map((_, i) => (
                        <View key={i} style={{ width: '100%', height: 1, borderTopWidth: 1, borderTopColor: '#EEF2F6', borderStyle: 'dashed' }} />
                    ))}
                </View>

                {/* BARS */}
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingBottom: 24 }}>
                    {data.map((item: any, i: number) => {
                        const val = item.metrics?.rpWallet || 0;
                        const barHeightPct = Math.max((val / maxVal) * 100, 4); 
                        const isHovered = hoveredIdx === i;
                        const nameParts = (item.fullName || 'User').split(' ');
                        const name = nameParts.length > 0 ? nameParts[0] : 'User';
                        
                        // Bottom 2 logic (assuming array is already sorted Descending: Top 4, then Bottom 2)
                        const isBottomTwo = i >= (data.length - 2) && data.length > 4;
                        const barColor = isBottomTwo ? '#EF4444' : '#C4B5FD'; 
                        
                        return (
                            <Pressable 
                                key={i} 
                                style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center', position: 'relative' }}
                                onHoverIn={() => setHoveredIdx(i)}
                                onHoverOut={() => setHoveredIdx(null)}
                            >
                                {/* HOVER TOOLTIP */}
                                {isHovered && (
                                    <View style={{
                                        position: 'absolute',
                                        top: `${100 - barHeightPct}%`,
                                        marginTop: -36,
                                        backgroundColor: '#1D1D1F',
                                        paddingHorizontal: 10,
                                        paddingVertical: 6,
                                        borderRadius: 8,
                                        zIndex: 10,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        shadowColor: '#000',
                                        shadowOpacity: 0.15,
                                        shadowRadius: 10,
                                        shadowOffset: { width: 0, height: 4 },
                                        elevation: 5
                                    }}>
                                        <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700', whiteSpace: 'nowrap' } as any}>{name} | {val} RP</Text>
                                        <View style={{ position: 'absolute', bottom: -4, borderTopWidth: 5, borderTopColor: '#1D1D1F', borderLeftWidth: 5, borderLeftColor: 'transparent', borderRightWidth: 5, borderRightColor: 'transparent' }} />
                                    </View>
                                )}
                                
                                <View style={{ width: '100%', height: '100%', justifyContent: 'flex-end', alignItems: 'center', position: 'relative' }}>
                                    <View style={[
                                        { 
                                            width: '60%', 
                                            maxWidth: 32,
                                            height: `${barHeightPct}%`, 
                                            backgroundColor: barColor, 
                                            borderTopLeftRadius: 6,
                                            borderTopRightRadius: 6,
                                            opacity: isHovered ? 1 : 0.85
                                        },
                                        isBottomTwo && isHovered && { backgroundColor: '#DC2626' }, // Darker red on hover
                                        !isBottomTwo && isHovered && { backgroundColor: '#A78BFA' }, // Darker purple on hover
                                        Platform.OS === 'web' && { transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' } as any
                                    ]} />
                                </View>
                                
                                <Text style={{ position: 'absolute', bottom: -24, fontSize: 10, fontWeight: '600', color: isHovered ? '#1D1D1F' : '#64748B', width: '120%', textAlign: 'center', ...(Platform.OS === 'web' ? { transition: 'color 0.3s ease' } : {}) as any }} numberOfLines={1}>{name}</Text>
                            </Pressable>
                        );
                    })}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { paddingBottom: 40, paddingTop: 8 },
    statsRow: { flexDirection: "row", gap: 24, marginBottom: 24 },
    statCard: {
        flex: 1,
        backgroundColor: "#FFFFFF",
        borderRadius: 24,
        padding: 40,
        alignItems: "flex-start",
        justifyContent: "center",
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 15,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },
    iconBadge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
    statLabel: { fontSize: 14, fontWeight: "500", color: "#86868B", marginTop: 8, userSelect: 'none' } as any,
    statValue: { fontSize: 44, fontWeight: "700", color: "#1D1D1F", letterSpacing: -1, userSelect: 'none' } as any,
    errorBox: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: '#FEF2F2', borderRadius: 16, padding: 16,
        marginBottom: 20, borderWidth: 1, borderColor: '#FCA5A5',
    },
    errorTxt: { flex: 1, color: '#EF4444', fontWeight: '600', fontSize: 13, userSelect: 'none' } as any,
    retryBtn: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#EF4444', borderRadius: 10 },
    retryTxt: { color: '#fff', fontWeight: '700', fontSize: 12, userSelect: 'none' } as any,
    auditCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 24,
        padding: 40,
        marginTop: 8,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 15,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },
    auditHeader: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 32 },
    auditIconBox: {
        width: 48, height: 48, borderRadius: 16,
        backgroundColor: "#F5F5F7",
        alignItems: "center", justifyContent: "center",
    },
    auditTitle: { fontSize: 24, fontWeight: "700", color: "#1D1D1F", letterSpacing: -0.5, userSelect: 'none' } as any,
    auditItem: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 20 },
    auditBar: { width: 4, height: 28, borderRadius: 2 },
    auditText: { fontSize: 16, fontWeight: "500", color: "#86868B", letterSpacing: -0.2, userSelect: 'none' } as any,
    auditStatus: { color: "#1D1D1F", fontWeight: "600", userSelect: 'none' } as any,
});

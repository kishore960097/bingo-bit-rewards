import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, Pressable, ScrollView,
    ActivityIndicator, Alert, TextInput, Platform
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { applyBulkPolicy, fetchPolicyHistory, runGlobalSync } from '../../api/admin';
import { shadow } from '../../utils/shadow';
import { runAdminAction } from '../../utils/adminActions';

const DEPT_LIST = ['ALL', 'CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AI&DS', 'AI&ML', 'BT', 'CT', 'FD', 'FT', 'ISE', 'CSBS', 'CSD', 'EIE', 'BM', 'AG'];
const YEAR_LIST = ['ALL', '1', '2', '3', '4'];
const MODES = ['ADD', 'REMOVE'] as const;

function fmt12h(iso: string): string {
    const d = new Date(iso);
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${d.getMonth() + 1}/${d.getDate()} ${h}:${m} ${ap}`;
}

export default function GlobalSync() {
    const [dept, setDept] = useState('ALL');
    const [year, setYear] = useState('ALL');
    const [mode, setMode] = useState<'ADD' | 'REMOVE'>('ADD');
    const [value, setValue] = useState('');
    const [lastResult, setLastResult] = useState<{ affectedCount: number; mode: string; value: number } | null>(null);
    const [history, setHistory] = useState<any[]>([]);
    const [histLoading, setHistLoading] = useState(true);

    const loadHistory = async () => {
        try {
            const h = await fetchPolicyHistory();
            setHistory(h);
        } catch { }
        setHistLoading(false);
    };

    useEffect(() => { loadHistory(); }, []);

    const handleApply = () => {
        const rp = parseInt(value, 10);
        if (isNaN(rp) || rp <= 0) {
            Alert.alert('Invalid', 'Enter a positive RP value.');
            return;
        }
        Alert.alert(
            'Confirm Bulk Policy',
            `${mode} ${rp} RP for ${dept === 'ALL' ? 'all depts' : dept}, ${year === 'ALL' ? 'all years' : `year ${year}`}. Each student receives a notification.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Apply', style: 'destructive', onPress: () => runAdminAction({
                        action: () => applyBulkPolicy({ dept, year, mode, value: rp }),
                        onSuccess: async (res: any) => {
                            setLastResult(res);
                            setValue('');
                            await loadHistory();
                            Alert.alert('Policy Applied', `${mode} ${rp} RP → ${res.affectedCount} students updated.`);
                        },
                    })
                }
            ]
        );
    };

    const handleSync = () => {
        runAdminAction({
            action: () => runGlobalSync(),
            successMsg: 'Global registry sync finished.',
        });
    };

    return (
        <ScrollView showsVerticalScrollIndicator={false} style={s.flex} contentContainerStyle={s.scroll}>
            <View style={s.darkCard}>
                <View style={s.cardHeader}>
                    <Feather name="zap" size={20} color="#22C55E" />
                    <View style={{ marginLeft: 10 }}>
                        <Text style={s.cardTitle}>BULK WALLET SYNC</Text>
                        <Text style={s.cardSub}>CAMPUS POLICY NODE</Text>
                    </View>
                </View>

                <Text style={s.label}>MODE</Text>
                <View style={s.modeRow}>
                    {MODES.map(m => {
                        const col = '#1D1D1F';
                        const on = mode === m;
                        return (
                            <Pressable key={m} style={({ pressed, hovered }: any) => [s.modeBtn, on && { backgroundColor: col, borderColor: col }, (pressed || hovered) && { opacity: 0.6 }]} onPress={() => setMode(m)}>
                                <Feather name={m === 'ADD' ? 'plus' : 'minus'} size={14} color={on ? '#fff' : '#6B7280'} />
                                <Text style={[s.modeTxt, on && { color: '#fff' }]}>{m}</Text>
                            </Pressable>
                        );
                    })}
                </View>

                <Text style={s.label}>DEPARTMENT</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[s.deptScroll, Platform.OS === 'web' && { overflow: 'auto', scrollbarWidth: 'none', msOverflowStyle: 'none' } as any]} contentContainerStyle={s.deptContent}>
                    {DEPT_LIST.map(d => (
                        <Pressable key={d} style={({ pressed, hovered }: any) => [s.chip, dept === d && s.chipOn, (pressed || hovered) && { opacity: 0.8 }, dept === d && s.chipActive, dept !== d && s.chipInactive]} onPress={() => setDept(d)}>
                            <Text style={[s.chipTxt, dept === d && s.chipTxtOn]} numberOfLines={1}>{d}</Text>
                        </Pressable>
                    ))}
                </ScrollView>

                <Text style={s.label}>YEAR</Text>
                <View style={s.yearRow}>
                    {YEAR_LIST.map(y => (
                        <Pressable key={y} style={({ pressed, hovered }: any) => [s.chip, year === y && s.chipOn, (pressed || hovered) && { opacity: 0.6 }]} onPress={() => setYear(y)}>
                            <Text style={[s.chipTxt, year === y && s.chipTxtOn]} numberOfLines={1}>{y === 'ALL' ? 'All' : `Y${y}`}</Text>
                        </Pressable>
                    ))}
                </View>

                <Text style={s.label}>RP VALUE</Text>
                <TextInput
                    style={[s.input, { outlineStyle: 'none' } as any]}
                    placeholder="e.g. 100"
                    placeholderTextColor="#4B5563"
                    keyboardType="numeric"
                    value={value}
                    onChangeText={(v: string) => { setValue(v); setLastResult(null); }}
                />

                <Pressable style={({ pressed, hovered }: any) => [s.applyBtn, (pressed || hovered) && { opacity: 0.6 }]} onPress={handleApply}>
                    <Feather name="zap" size={16} color="#FFFFFF" />
                    <Text style={s.applyTxt}>APPLY POLICY</Text>
                </Pressable>

                {lastResult ? (
                    <View style={s.resultBox}>
                        <Feather name="check-circle" size={18} color="#22C55E" />
                        <Text style={s.resultTxt}>{lastResult.mode} {lastResult.value} RP → {lastResult.affectedCount} students updated</Text>
                    </View>
                ) : null}
            </View>

            <View style={s.card}>
                <Text style={s.cardTitleDark}>POLICY HISTORY</Text>
                {histLoading ? (
                    <ActivityIndicator color="#1D1D1F" />
                ) : history.length === 0 ? (
                    <Text style={s.emptyTxt}>No policies applied yet</Text>
                ) : (
                    history.slice(0, 10).map((h: any) => (
                        <View key={h.id} style={s.histRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={s.histMode}>{h.mode} {h.value} RP</Text>
                                <Text style={s.histSub}>{h.dept ?? 'ALL DEPTS'} · {h.year ? `Year ${h.year}` : 'ALL YEARS'} · {h.affectedCount} students</Text>
                            </View>
                            <Text style={s.histDate}>{fmt12h(h.createdAt)}</Text>
                        </View>
                    ))
                )}
            </View>

            <Pressable style={({ pressed, hovered }: any) => [s.syncBtn, (pressed || hovered) && { opacity: 0.6 }]} onPress={handleSync}>
                <Feather name="refresh-cw" size={16} color="#fff" />
                <Text style={s.syncTxt}>RUN GLOBAL SYNC</Text>
            </Pressable>
        </ScrollView>
    );
}

const s = StyleSheet.create({
    flex: { flex: 1, backgroundColor: 'transparent' },
    scroll: { paddingBottom: 40, paddingTop: 4 },
    darkCard: {
        backgroundColor: '#FFFFFF', borderRadius: 24, padding: 40, marginTop: 4,
        shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 2,
    },
    card: {
        backgroundColor: '#FFFFFF', borderRadius: 24, padding: 40, marginTop: 16,
        shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 2,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 28 },
    cardTitle: { color: '#1D1D1F', fontWeight: '700', fontSize: 24, letterSpacing: -0.5, userSelect: 'none' } as any,
    cardTitleDark: { color: '#1D1D1F', fontWeight: '700', fontSize: 24, letterSpacing: -0.5, marginBottom: 20, userSelect: 'none' } as any,
    cardSub: { color: '#86868B', fontWeight: '600', fontSize: 13, marginTop: 4, userSelect: 'none' } as any,
    label: { color: '#86868B', fontWeight: '600', fontSize: 13, marginBottom: 10, marginTop: 24, userSelect: 'none' } as any,
    modeRow: { flexDirection: 'row', gap: 10 },
    modeBtn: { flex: 1, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F5F7', flexDirection: 'row', gap: 6 },
    modeTxt: { color: '#86868B', fontWeight: '600', fontSize: 14, userSelect: 'none' } as any,
    deptScroll: { maxHeight: 44 },
    deptContent: { alignItems: 'center', gap: 10, paddingRight: 4 },
    yearRow: { flexDirection: 'row', gap: 10 },
    chip: { height: 38, borderRadius: 19, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F5F7', borderWidth: 1, borderColor: 'transparent' },
    chipOn: { backgroundColor: '#1D1D1F' },
    chipActive: { borderColor: '#1D1D1F', shadowColor: '#1D1D1F', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
    chipInactive: { backgroundColor: '#F9FAFB', borderColor: '#E5E7EB' },
    chipTxt: { color: '#86868B', fontWeight: '600', fontSize: 13, userSelect: 'none' } as any,
    chipTxtOn: { color: '#FFFFFF', fontWeight: '800' },
    input: { backgroundColor: '#F5F5F7', borderRadius: 16, padding: 16, color: '#1D1D1F', fontWeight: '500', fontSize: 16, marginBottom: 24 },
    applyBtn: { height: 56, borderRadius: 16, backgroundColor: '#1D1D1F', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    applyTxt: { color: '#FFFFFF', fontWeight: '600', fontSize: 15, letterSpacing: 0.5, userSelect: 'none' } as any,
    resultBox: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 24, backgroundColor: '#EAF8ED', borderRadius: 16, padding: 16 },
    resultTxt: { color: '#34C759', fontWeight: '600', fontSize: 14, flex: 1, userSelect: 'none' } as any,
    histRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F5F5F7' },
    histMode: { fontWeight: '700', color: '#1D1D1F', fontSize: 15, userSelect: 'none' } as any,
    histSub: { color: '#86868B', fontSize: 13, fontWeight: '500', marginTop: 3, userSelect: 'none' } as any,
    histDate: { color: '#86868B', fontSize: 12, fontWeight: '600', userSelect: 'none' } as any,
    emptyTxt: { color: '#86868B', fontWeight: '600', textAlign: 'center', paddingVertical: 20, userSelect: 'none' } as any,
    syncBtn: { height: 56, borderRadius: 16, backgroundColor: '#1D1D1F', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 24 },
    syncTxt: { color: '#FFFFFF', fontWeight: '600', fontSize: 15, letterSpacing: 0.5, userSelect: 'none' } as any,
});

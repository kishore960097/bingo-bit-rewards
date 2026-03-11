import React, { useCallback, useEffect, useState, useRef } from 'react';
import {
    View, Text, StyleSheet, FlatList, Pressable,
    TextInput, ActivityIndicator, RefreshControl, Modal, ScrollView, Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
    fetchStudents, fetchStudentDetail, resetStudentStat,
    updateStudentWallet, sendDirectNotification,
    updateStudentStatus, clearStudentRp,
} from '../../api/admin';
import { shadow } from '../../utils/shadow';
import { runAdminAction } from '../../utils/adminActions';

interface StudentRow {
    id: string;
    fullName: string;
    email: string;
    rollNo: string | null;
    dept: string | null;
    year: number | null;
    lastLoginAt: string | null;
    createdAt: string;
    status: string;
    metrics: { rpWallet: number; impactTotal: number; scansToday: number } | null;
}

const MSG_TYPES = ['UPDATE', 'INSTRUCTION', 'ALERT', 'EVENT'] as const;
const WALLET_MODES = ['ADD', 'REMOVE'] as const;

function fmt12h(iso: string | null | undefined): string {
    if (!iso) return 'Never';
    const d = new Date(iso);
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const dy = String(d.getDate()).padStart(2, '0');
    const yr = d.getFullYear();
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${mo}/${dy}/${yr} ${h}:${m} ${ap}`;
}

const AVATAR_COLORS = [
    { bg: '#F5F5F7', text: '#1D1D1F' },
    { bg: '#FAFAFA', text: '#4B5563' },
    { bg: '#F1F5F9', text: '#334155' },
    { bg: '#F8FAFC', text: '#0F172A' },
    { bg: '#F3F4F6', text: '#1F2937' },
];

function getAvatarColor(name: string) {
    if (!name) return AVATAR_COLORS[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function StudentRegistry() {
    const [students, setStudents] = useState<StudentRow[]>([]);
    const [search, setSearch] = useState('');
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selected, setSelected] = useState<any>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [walletMode, setWalletMode] = useState<'ADD' | 'REMOVE'>('ADD');
    const [walletValue, setWalletValue] = useState('');
    const [msgTitle, setMsgTitle] = useState('');
    const [msgBody, setMsgBody] = useState('');
    const [msgType, setMsgType] = useState<typeof MSG_TYPES[number]>('UPDATE');
    
    // NEW FILTER STATE
    const [filterDate, setFilterDate] = useState('');

    const load = useCallback(async (s?: string) => {
        const q = s ?? search;
        try {
            const res = await fetchStudents(q, 1);
            setStudents(res.data);
            setTotal(res.totalItems);
        } catch (e: any) {
            console.error('[StudentRegistry]', e.message);
        }
        setLoading(false);
        setRefreshing(false);
    }, [search]);

    useEffect(() => { load(); }, []);

    const handleSearch = (text: string) => {
        setSearch(text);
        setLoading(true);
        fetchStudents(text, 1)
            .then(r => { setStudents(r.data); setTotal(r.totalItems); })
            .catch(() => { })
            .finally(() => setLoading(false));
    };

    const openDetail = async (id: string) => {
        setDetailLoading(true);
        setWalletMode('ADD');
        setWalletValue('');
        setMsgTitle('');
        setMsgBody('');
        setMsgType('UPDATE');
        setFilterDate(''); // Reset filter on new open
        try {
            const d = await fetchStudentDetail(id);
            setSelected(d);
        } catch { }
        setDetailLoading(false);
    };

    const refreshSelected = async () => {
        if (!selected) return;
        try {
            const d = await fetchStudentDetail(selected.id);
            setSelected(d);
        } catch { }
        load();
    };

    const handleWallet = () => {
        if (!selected) return;
        const v = parseInt(walletValue, 10);
        if (isNaN(v) || v <= 0) { Alert.alert('Invalid', 'Enter a positive number.'); return; }
        Alert.alert('Confirm', `${walletMode} ${v} RP for ${selected.fullName}?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Apply', onPress: () => runAdminAction({
                    action: () => updateStudentWallet(selected.id, walletMode, v),
                    onSuccess: async (res: any) => {
                        setWalletValue('');
                        await refreshSelected();
                        Alert.alert('Done', `New RP balance: ${res.rpWallet}`);
                    },
                })
            }
        ]);
    };

    const handleSendMessage = () => {
        if (!selected || !msgTitle.trim() || !msgBody.trim()) {
            Alert.alert('Missing', 'Fill in title and message.');
            return;
        }
        runAdminAction({
            action: () => sendDirectNotification({ targetUserId: selected.id, title: msgTitle.trim(), message: msgBody.trim(), type: msgType }),
            onSuccess: async () => {
                setMsgTitle('');
                setMsgBody('');
                Alert.alert('Sent', `Message delivered to ${selected.fullName}.`);
            },
        });
    };

    const handleResetRp = () => {
        if (!selected) return;
        Alert.alert('Reset RP', 'Set RP wallet to 0?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Reset', style: 'destructive', onPress: () => runAdminAction({
                    action: () => resetStudentStat(selected.id, 'rp'),
                    onSuccess: async () => { await refreshSelected(); Alert.alert('Done', 'RP wallet reset to 0.'); },
                })
            }
        ]);
    };

    const handleResetImpact = () => {
        if (!selected) return;
        Alert.alert('Reset Impact', 'Set Impact Points to 0?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Reset', style: 'destructive', onPress: () => runAdminAction({
                    action: () => resetStudentStat(selected.id, 'impact'),
                    onSuccess: async () => { await refreshSelected(); Alert.alert('Done', 'Impact Points reset to 0.'); },
                })
            }
        ]);
    };

    const handleClearRp = () => {
        if (!selected) return;
        Alert.alert('Clear RP + Claims', 'Set RP to 0 and delete all claim records?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Clear', style: 'destructive', onPress: () => runAdminAction({
                    action: () => clearStudentRp(selected.id, false),
                    onSuccess: async (r: any) => { await refreshSelected(); Alert.alert('Done', `RP cleared. ${r.claimsCleared} claims deleted.`); },
                })
            }
        ]);
    };

    const handleStatus = (newStatus: 'ACTIVE' | 'DISABLED') => {
        if (!selected) return;
        const label = newStatus === 'ACTIVE' ? 'Activate' : 'Disable Account';
        const msg = newStatus === 'DISABLED'
            ? 'This will immediately invalidate all sessions and block login.'
            : 'Allow this student to log in again.';
        Alert.alert(label, msg, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: label, style: newStatus === 'DISABLED' ? 'destructive' : 'default',
                onPress: () => runAdminAction({
                    action: () => updateStudentStatus(selected.id, newStatus),
                    onSuccess: async () => {
                        await refreshSelected();
                        Alert.alert('Done', `Account ${newStatus === 'ACTIVE' ? 'activated' : 'disabled'}.`);
                    },
                })
            }
        ]);
    };

    return (
        <View style={s.flex}>
            <View style={s.searchWrap}>
                <Feather name="search" size={16} color="#94A3B8" />
                <TextInput
                    style={[s.searchInput, { outlineStyle: 'none' } as any]}
                    placeholder="Search students..."
                    placeholderTextColor="#94A3B8"
                    value={search}
                    onChangeText={handleSearch}
                />
                {search.length > 0 && (
                    <Pressable onPress={() => handleSearch('')} hitSlop={8} style={({ pressed, hovered }: any) => [(pressed || hovered) && { opacity: 0.6 }]}>
                        <Feather name="x" size={16} color="#94A3B8" />
                    </Pressable>
                )}
            </View>

            <Text style={s.countTxt}>{total} students · sorted by RP</Text>

            {loading ? (
                <ActivityIndicator style={{ marginTop: 40 }} color="#22C55E" />
            ) : (
                <FlatList
                    data={students}
                    showsVerticalScrollIndicator={false}
                    keyExtractor={(it: StudentRow) => it.id}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor="#22C55E" />
                    }
                    ListEmptyComponent={
                        <View style={s.empty}>
                            <Feather name="users" size={40} color="#CBD5E1" />
                            <Text style={s.emptyTxt}>No students found</Text>
                        </View>
                    }
                    renderItem={({ item }: { item: StudentRow }) => {
                        const disabled = item.status === 'DISABLED';
                        const theme = disabled ? { bg: '#FEE2E2', text: '#DC2626' } : getAvatarColor(item.fullName);
                        return (
                            <Pressable style={({ pressed, hovered }: any) => [
                                s.row,
                                disabled && { opacity: 0.55 },
                                hovered && { transform: [{ scale: 1.01 }], shadowOpacity: 0.08, shadowRadius: 20 },
                                pressed && { transform: [{ scale: 0.98 }], opacity: 0.8 }
                            ]} onPress={() => openDetail(item.id)}>
                                <View style={[s.avatar, { backgroundColor: theme.bg }]}>
                                    <Text style={[s.avatarTxt, { color: theme.text }]}>
                                        {(item.fullName || '?').slice(0, 2).toUpperCase()}
                                    </Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <View style={s.rowHead}>
                                        <Text style={s.name} numberOfLines={1}>{item.fullName}</Text>
                                        <Text style={s.lastLogin}>• {item.lastLoginAt ? new Date(item.lastLoginAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Never'}</Text>
                                    </View>
                                    <Text style={s.sub}>{item.dept ?? '—'} · {item.year ? `Y${item.year}` : '—'}</Text>
                                    {item.rollNo ? <Text style={s.roll}>#{item.rollNo}</Text> : null}
                                    {disabled ? <Text style={s.disabledBadge}>DISABLED</Text> : null}
                                </View>
                                <View style={{ alignItems: 'flex-end', marginRight: 10 }}>
                                    <Text style={s.rp}>{item.metrics?.rpWallet ?? 0} RP</Text>
                                    <Text style={s.ip}>{item.metrics?.impactTotal ?? 0} IP</Text>
                                </View>
                                <Feather name="chevron-right" size={16} color="#CBD5E1" />
                            </Pressable>
                        );
                    }}
                />
            )}

            {detailLoading && (
                <View style={s.overlay}><ActivityIndicator color="#22C55E" size="large" /></View>
            )}

            <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSelected(null)}>
                {selected && (
                    <View style={s.flex}>
                        <View style={s.mHead}>
                            <Pressable onPress={() => setSelected(null)} hitSlop={8} style={({ pressed, hovered }: any) => [s.closeBtn, (pressed || hovered) && { opacity: 0.6 }]}>
                                <Feather name="x" size={18} color="#0B1220" />
                            </Pressable>
                            <Text style={s.mTitle}>Student Detail</Text>
                        </View>
                        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.mScroll} keyboardShouldPersistTaps="handled">
                            <View style={s.profileCard}>
                                <View style={[s.bigAvatar, { backgroundColor: (selected.status === 'DISABLED' ? '#FEE2E2' : getAvatarColor(selected.fullName).bg) }]}>
                                    <Text style={[s.bigAvatarTxt, { color: (selected.status === 'DISABLED' ? '#DC2626' : getAvatarColor(selected.fullName).text) }]}>
                                        {String(selected.fullName || '?').slice(0, 2).toUpperCase()}
                                    </Text>
                                </View>
                                <Text style={s.profileName}>{selected.fullName}</Text>
                                <Text style={s.profileEmail}>{selected.email}</Text>
                                <View style={[s.statusBadge, { backgroundColor: selected.status === 'ACTIVE' ? '#DCFCE7' : '#FEE2E2' }]}>
                                    <Text style={[s.statusTxt, { color: selected.status === 'ACTIVE' ? '#16A34A' : '#DC2626' }]}>{selected.status ?? 'ACTIVE'}</Text>
                                </View>
                                <View style={s.tagRow}>
                                    {selected.dept ? <View style={s.tag}><Text style={s.tagTxt}>{selected.dept}</Text></View> : null}
                                    {selected.year ? <View style={s.tag}><Text style={s.tagTxt}>Year {selected.year}</Text></View> : null}
                                    {selected.rollNo ? <View style={s.tag}><Text style={s.tagTxt}>#{selected.rollNo}</Text></View> : null}
                                </View>
                                <Text style={s.timeTxt}>Joined: {fmt12h(selected.createdAt)}</Text>
                                <Text style={s.timeTxt}>Last login: {fmt12h(selected.lastLoginAt)}</Text>
                            </View>

                            <View style={s.statsRow}>
                                {[['RP WALLET', selected.metrics?.rpWallet ?? 0], ['IMPACT', selected.metrics?.impactTotal ?? 0], ['SCANS', selected.scans?.length ?? 0]].map(([label, val]) => (
                                    <View key={label as string} style={s.statCard}>
                                        <Text style={s.statLabel}>{label}</Text>
                                        <Text style={s.statVal}>{val}</Text>
                                    </View>
                                ))}
                            </View>

                            {/* RECENT SESSIONS */}
                            <Text style={s.sec}>LOGIN SESSIONS (LATEST 10)</Text>
                            <View style={s.sessionBox}>
                                {(selected.sessions || []).length === 0 ? (
                                    <Text style={s.emptySessions}>No recent session records</Text>
                                ) : (
                                    selected.sessions.map((ses: any, i: number) => (
                                        <View key={ses.id || i} style={s.sessionRow}>
                                            <Feather name="log-in" size={14} color="#94A3B8" />
                                            <Text style={s.sessionDate}>{fmt12h(ses.sessionStart)}</Text>
                                            <View style={{ flex: 1 }} />
                                            <Text style={s.sessionStatus}>SUCCESS</Text>
                                        </View>
                                    ))
                                )}
                            </View>

                            <Text style={s.sec}>WALLET CONTROL</Text>
                            <View style={s.walletCard}>
                                <View style={s.modeRow}>
                                    {WALLET_MODES.map(m => {
                                        const col = '#1D1D1F';
                                        const on = walletMode === m;
                                        return (
                                            <Pressable key={m} onPress={() => setWalletMode(m)} style={({ pressed, hovered }: any) => [s.modeBtn, on && { backgroundColor: col, borderColor: col }, (pressed || hovered) && { opacity: 0.6 }]}>
                                                <Feather name={m === 'ADD' ? 'plus' : 'minus'} size={14} color={on ? '#fff' : '#64748B'} />
                                                <Text style={[s.modeTxt, on && { color: '#fff' }]}>{m}</Text>
                                            </Pressable>
                                        );
                                    })}
                                </View>
                                <TextInput
                                    style={[s.walletInput, { outlineStyle: 'none' } as any]}
                                    placeholder="RP value"
                                    placeholderTextColor="#94A3B8"
                                    keyboardType="numeric"
                                    value={walletValue}
                                    onChangeText={setWalletValue}
                                />
                                <Pressable onPress={handleWallet} style={({ pressed, hovered }: any) => [s.applyBtn, (pressed || hovered) && { opacity: 0.6 }]}>
                                    <Text style={s.applyTxt}>APPLY WALLET CHANGE</Text>
                                </Pressable>
                            </View>

                            <Text style={s.sec}>SEND DIRECT MESSAGE</Text>
                            <View style={s.msgCard}>
                                <View style={s.msgTypeRow}>
                                    {MSG_TYPES.map(t => (
                                        <Pressable key={t} onPress={() => setMsgType(t)} style={({ pressed, hovered }: any) => [s.msgTypeBtn, msgType === t && s.msgTypeBtnOn, (pressed || hovered) && { opacity: 0.6 }]}>
                                            <Text style={[s.msgTypeTxt, msgType === t && { color: '#fff' }]}>{t}</Text>
                                        </Pressable>
                                    ))}
                                </View>
                                <TextInput style={[s.msgInput, { outlineStyle: 'none' } as any]} placeholder="Title" placeholderTextColor="#94A3B8" value={msgTitle} onChangeText={setMsgTitle} />
                                <TextInput style={[s.msgInput, { height: 72, textAlignVertical: 'top', marginTop: 8, outlineStyle: 'none' } as any]} placeholder="Message body…" placeholderTextColor="#94A3B8" value={msgBody} onChangeText={setMsgBody} multiline />
                                <Pressable onPress={handleSendMessage} style={({ pressed, hovered }: any) => [s.sendBtn, (pressed || hovered) && { opacity: 0.6 }]}>
                                    <Feather name="send" size={14} color="#FFFFFF" />
                                    <Text style={s.sendTxt}>SEND TO STUDENT</Text>
                                </Pressable>
                            </View>

                            <Text style={s.sec}>ADMIN ACTIONS</Text>

                            <Pressable onPress={handleResetRp} style={({ pressed, hovered }: any) => [s.actionBtn, { backgroundColor: '#F5F5F7' }, (pressed || hovered) && { opacity: 0.6 }]}>
                                <Feather name="refresh-cw" size={16} color="#1D1D1F" />
                                <Text style={[s.actionTxt, { color: '#1D1D1F' }]}>Reset RP Wallet → 0</Text>
                            </Pressable>

                            <Pressable onPress={handleResetImpact} style={({ pressed, hovered }: any) => [s.actionBtn, { backgroundColor: '#F5F5F7' }, (pressed || hovered) && { opacity: 0.6 }]}>
                                <Feather name="trash-2" size={16} color="#1D1D1F" />
                                <Text style={[s.actionTxt, { color: '#1D1D1F' }]}>Reset Impact Points → 0</Text>
                            </Pressable>

                            <Pressable onPress={handleClearRp} style={({ pressed, hovered }: any) => [s.actionBtn, { backgroundColor: '#F5F5F7' }, (pressed || hovered) && { opacity: 0.6 }]}>
                                <Feather name="delete" size={16} color="#1D1D1F" />
                                <Text style={[s.actionTxt, { color: '#1D1D1F' }]}>Clear RP + Claims History</Text>
                            </Pressable>

                            <Text style={s.sec}>ACCOUNT STATUS</Text>
                            <View style={s.statusRow}>
                                {(['ACTIVE', 'DISABLED'] as const).map(st => {
                                    const on = selected.status === st;
                                    const col = '#1D1D1F';
                                    return (
                                        <Pressable
                                            key={st}
                                            onPress={() => handleStatus(st)}
                                            style={({ pressed, hovered }: any) => [s.statusBtn, on && { backgroundColor: col, borderColor: col }, (pressed || hovered) && { opacity: 0.6 }]}
                                        >
                                            <Text style={[s.statusBtnTxt, on && { color: '#fff' }]}>{st}</Text>
                                        </Pressable>
                                    );
                                })}
                            </View>

                            {selected.scans?.length > 0 && (
                                <>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 8 }}>
                                        <Text style={[s.sec, { marginTop: 0 }]}>RECENT SCANS</Text>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: '#EEF2F6' }}>
                                            <Feather name="calendar" size={12} color="#94A3B8" />
                                            {/* @ts-ignore */}
                                            <input 
                                                type="date" 
                                                value={filterDate}
                                                onChange={(e) => setFilterDate(e.target.value)}
                                                style={{ border: 'none', background: 'transparent', outline: 'none', color: '#475569', fontSize: 12, marginLeft: 6, fontWeight: '600' }}
                                            />
                                            {filterDate ? (
                                                <Pressable onPress={() => setFilterDate('')} style={{ marginLeft: 6, padding: 2 }}>
                                                    <Feather name="x" size={12} color="#94A3B8" />
                                                </Pressable>
                                            ) : null}
                                        </View>
                                    </View>
                                    
                                    {selected.scans
                                        .filter((sc: any) => !filterDate || sc.scannedAt?.startsWith(filterDate))
                                        .slice(0, 10).map((sc: any) => (
                                        <View key={sc.id} style={s.scanRow}>
                                            <View style={{ flex: 1 }}>
                                                <Text style={s.scanCode} numberOfLines={1}>{sc.barcode}</Text>
                                                <Text style={s.scanMeta}>{sc.source} · {sc.points} pts</Text>
                                            </View>
                                            <Text style={s.scanDate}>{fmt12h(sc.scannedAt)}</Text>
                                        </View>
                                    ))}
                                    {selected.scans.filter((sc: any) => !filterDate || sc.scannedAt?.startsWith(filterDate)).length === 0 && (
                                        <Text style={{ textAlign: 'center', color: '#94A3B8', fontSize: 12, marginTop: 16 }}>No scans found for this date.</Text>
                                    )}
                                </>
                            )}

                            {selected.claims?.length > 0 && (
                                <>
                                    <Text style={s.sec}>RP CLAIM HISTORY</Text>
                                    {selected.claims.slice(0, 5).map((c: any) => (
                                        <View key={c.id} style={s.scanRow}>
                                            <Text style={s.scanCode}>{c.rpClaimed} RP claimed</Text>
                                            <Text style={s.scanDate}>{fmt12h(c.createdAt)}</Text>
                                        </View>
                                    ))}
                                </>
                            )}

                            {selected.sessions?.length > 0 && (
                                <>
                                    <Text style={s.sec}>LOGIN SESSIONS</Text>
                                    {selected.sessions.slice(0, 5).map((sess: any) => (
                                        <View key={sess.id} style={s.scanRow}>
                                            <Text style={s.scanCode}>Entry: {fmt12h(sess.sessionStart)}</Text>
                                            {sess.sessionEnd ? <Text style={s.scanDate}>{fmt12h(sess.sessionEnd)}</Text> : null}
                                        </View>
                                    ))}
                                </>
                            )}
                        </ScrollView>
                    </View>
                )}
            </Modal>
        </View>
    );
}

const s = StyleSheet.create({
    flex: { flex: 1, backgroundColor: 'transparent' },
    searchWrap: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#FFFFFF', borderRadius: 24, marginHorizontal: 0, marginTop: 4, marginBottom: 24,
        paddingHorizontal: 20, height: 56,
        shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 15, shadowOffset: { width: 0, height: 4 }, elevation: 2,
    },
    searchInput: { flex: 1, fontSize: 16, fontWeight: '400', letterSpacing: 0.5, color: '#1D1D1F', marginLeft: 16 },
    countTxt: { marginHorizontal: 0, marginBottom: 16, color: '#86868B', fontWeight: '600', fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', userSelect: 'none' } as any,
    empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
    emptyTxt: { color: '#86868B', fontWeight: '600', fontSize: 15, userSelect: 'none' } as any,
    row: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
        marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: 24,
        shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 15, shadowOffset: { width: 0, height: 4 }, elevation: 2,
    },
    rowHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    avatar: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#F5F5F7', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    avatarTxt: { fontWeight: '700', color: '#1D1D1F', fontSize: 15, userSelect: 'none' } as any,
    name: { fontSize: 16, fontWeight: '900', color: '#0B1220' },
    lastLogin: { fontSize: 11, fontWeight: '700', color: '#94A3B8' },
    sub: { fontSize: 13, fontWeight: '800', color: '#94A3B8', marginTop: 2 },
    roll: { color: '#86868B', fontSize: 11, fontWeight: '600', marginTop: 2, userSelect: 'none' } as any,
    disabledBadge: { color: '#EF4444', fontSize: 11, fontWeight: '700', marginTop: 4, userSelect: 'none' } as any,
    rp: { fontWeight: '700', color: '#1D1D1F', fontSize: 14, userSelect: 'none' } as any,
    ip: { fontWeight: '600', color: '#86868B', fontSize: 12, userSelect: 'none' } as any,
    overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center' },
    mHead: { flexDirection: 'row', alignItems: 'center', padding: 18, paddingTop: 24, gap: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    closeBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#EFF3F8', alignItems: 'center', justifyContent: 'center' },
    mTitle: { fontSize: 18, fontWeight: '900', color: '#0B1220', userSelect: 'none' } as any,
    mScroll: { padding: 18, paddingBottom: 80 },
    profileCard: { alignItems: 'center', marginBottom: 20 },
    bigAvatar: { width: 72, height: 72, borderRadius: 26, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    bigAvatarTxt: { fontWeight: '900', color: '#16A34A', fontSize: 26, userSelect: 'none' } as any,
    profileName: { fontSize: 22, fontWeight: '900', color: '#0B1220', userSelect: 'none' } as any,
    profileEmail: { color: '#64748B', fontWeight: '600', marginTop: 4, userSelect: 'none' } as any,
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, justifyContent: 'center' },
    tag: { backgroundColor: '#F1F5F9', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
    tagTxt: { fontWeight: '900', color: '#475569', fontSize: 12, userSelect: 'none' } as any,
    timeTxt: { color: '#94A3B8', fontSize: 11, fontWeight: '600', marginTop: 4, userSelect: 'none' } as any,
    statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
    statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 18, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#EEF2F6' },
    statLabel: { fontSize: 10, fontWeight: '900', color: '#94A3B8', letterSpacing: 1 },
    statVal: { fontSize: 18, fontWeight: '900', color: '#0B1220', marginTop: 4 },

    sessionBox: { backgroundColor: '#fff', borderRadius: 24, padding: 12, marginTop: 8, borderWidth: 1, borderColor: '#F1F5F9' },
    sessionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
    sessionDate: { marginLeft: 10, fontSize: 13, fontWeight: '800', color: '#0B1220' },
    sessionStatus: { fontSize: 11, fontWeight: '900', color: '#22C55E' },
    emptySessions: { textAlign: 'center', padding: 20, color: '#94A3B8', fontWeight: '800' },

    sec: { marginTop: 24, color: '#94A3B8', fontWeight: '900', fontSize: 11, letterSpacing: 2, marginLeft: 4 },
    walletCard: { backgroundColor: '#fff', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#EEF2F6', marginBottom: 16 },
    modeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
    modeBtn: { flex: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#EEF2F6', backgroundColor: '#F7FAFF', flexDirection: 'row', gap: 6 },
    modeTxt: { fontWeight: '900', color: '#64748B', fontSize: 12 },
    walletInput: { backgroundColor: '#F7FAFF', borderRadius: 12, padding: 12, fontSize: 15, fontWeight: '700', color: '#0B1220', borderWidth: 1, borderColor: '#EEF2F6' },
    applyBtn: { marginTop: 10, height: 46, borderRadius: 14, backgroundColor: '#1D1D1F', alignItems: 'center', justifyContent: 'center' },
    applyTxt: { color: '#FFFFFF', fontWeight: '900', letterSpacing: 1, fontSize: 13 },
    msgCard: { backgroundColor: '#fff', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#EEF2F6', marginBottom: 16 },
    msgTypeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
    msgTypeBtn: { height: 30, borderRadius: 20, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#EEF2F6' },
    msgTypeBtnOn: { backgroundColor: '#1D1D1F', borderColor: '#1D1D1F' },
    msgTypeTxt: { fontWeight: '900', color: '#64748B', fontSize: 11 },
    msgInput: { backgroundColor: '#F7FAFF', borderRadius: 12, padding: 12, fontSize: 14, fontWeight: '600', color: '#0B1220', borderWidth: 1, borderColor: '#EEF2F6' },
    sendBtn: { marginTop: 10, height: 46, borderRadius: 14, backgroundColor: '#1D1D1F', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    sendTxt: { color: '#FFFFFF', fontWeight: '900', letterSpacing: 1, fontSize: 13, lineHeight: 20 },
    actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, borderRadius: 16, paddingHorizontal: 16, marginBottom: 10 },
    actionTxt: { fontWeight: '900', fontSize: 14, userSelect: 'none' } as any,
    scanRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    scanCode: { flex: 1, fontWeight: '700', color: '#0B1220', fontSize: 12, userSelect: 'none' } as any,
    scanMeta: { color: '#94A3B8', fontSize: 10, fontWeight: '600', userSelect: 'none' } as any,
    scanDate: { color: '#94A3B8', fontSize: 10, fontWeight: '600', marginLeft: 8, userSelect: 'none' } as any,
    statusBadge: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5, marginTop: 8 },
    statusTxt: { fontWeight: '900', fontSize: 12, userSelect: 'none' } as any,
    statusRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
    statusBtn: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#EEF2F6', backgroundColor: '#F7FAFF' },
    statusBtnTxt: { fontWeight: '900', color: '#64748B', fontSize: 12 },
});

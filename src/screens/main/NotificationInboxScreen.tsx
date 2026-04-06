import React, { useCallback, useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, FlatList, Pressable,
    ActivityIndicator, RefreshControl, Platform, Modal, ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { shadow } from '../../utils/shadow';
import { db, auth } from '../../services/firebase';
import { collection, query, where, getDocs, orderBy, limit, doc, updateDoc } from 'firebase/firestore';

export interface AppNotification {
    id: string;
    title: string;
    message: string;
    type: 'UPDATE' | 'INSTRUCTION' | 'ALERT' | 'EVENT' | string;
    isRead: boolean;
    createdAt: string;
}

const TYPE_COLOR: Record<string, string> = {
    UPDATE: '#22C55E',
    INSTRUCTION: '#3B82F6',
    ALERT: '#EF4444',
    EVENT: '#F59E0B',
};

const TYPE_ICON: Record<string, React.ComponentProps<typeof Feather>['name']> = {
    UPDATE: 'refresh-cw',
    INSTRUCTION: 'info',
    ALERT: 'alert-triangle',
    EVENT: 'calendar',
};

function timeAgo(iso: string): string {
    const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
}

export default function NotificationInboxScreen() {
    const nav = useNavigation<any>();
    const [notifs, setNotifs] = useState<AppNotification[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selected, setSelected] = useState<AppNotification | null>(null);

    const load = useCallback(async () => {
        try {
            // General global notifications in the generic system
            const notifsQ = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(20));
            const snap = await getDocs(notifsQ);
            const data: AppNotification[] = [];
            snap.forEach(d => {
                const docData = d.data();
                data.push({
                    id: d.id,
                    title: docData.title || '',
                    message: docData.desc || docData.message || '',
                    type: docData.type || 'INSTRUCTION',
                    isRead: docData.unread === false,
                    createdAt: docData.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
                });
            });
            setNotifs(data);
        } catch { }
        setLoading(false);
        setRefreshing(false);
    }, []);

    useFocusEffect(
        useCallback(() => {
            load();
        }, [load])
    );

    const handleMarkAllRead = async () => {
        setNotifs(prev => prev.map(n => ({ ...n, isRead: true })));
    };

    const openNotif = async (n: AppNotification) => {
        setSelected(n);
        if (!n.isRead) {
            setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, isRead: true } : x));
        }
    };

    const unreadCount = notifs.filter(n => !n.isRead).length;

    if (loading) {
        return (
            <View style={[s.flex, s.center]}>
                <ActivityIndicator size="large" color="#22C55E" />
            </View>
        );
    }

    return (
        <View style={s.flex}>
            {/* Header */}
            <View style={s.header}>
                <Pressable style={s.backBtn} onPress={() => nav.goBack()}>
                    <Feather name="arrow-left" size={20} color="#0B1220" />
                </Pressable>
                <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={s.headerTitle}>NOTIFICATIONS</Text>
                    {unreadCount > 0 && (
                        <Text style={s.headerSub}>{unreadCount} unread</Text>
                    )}
                </View>
                {unreadCount > 0 && (
                    <Pressable onPress={handleMarkAllRead} style={s.markAllBtn}>
                        <Text style={s.markAllTxt}>Mark all read</Text>
                    </Pressable>
                )}
            </View>

            {notifs.length === 0 ? (
                <View style={[s.flex, s.center]}>
                    <Feather name="bell" size={48} color="#CBD5E1" />
                    <Text style={s.emptyTxt}>No notifications yet</Text>
                </View>
            ) : (
                <FlatList
                    data={notifs}
                    keyExtractor={n => n.id}
                    contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor="#22C55E" />}
                    renderItem={({ item }) => {
                        const color = TYPE_COLOR[item.type] || '#22C55E';
                        const icon = TYPE_ICON[item.type] || 'bell';
                        return (
                            <Pressable
                                style={[s.card, !item.isRead && s.cardUnread]}
                                onPress={() => openNotif(item)}
                            >
                                {/* Left color bar */}
                                <View style={[s.colorBar, { backgroundColor: color }]} />
                                {/* Icon */}
                                <View style={[s.iconWrap, { backgroundColor: `${color}18` }]}>
                                    <Feather name={icon} size={18} color={color} />
                                </View>
                                {/* Content */}
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <View style={s.row}>
                                        <Text style={s.notifTitle} numberOfLines={1}>{item.title}</Text>
                                        {!item.isRead && <View style={s.unreadDot} />}
                                    </View>
                                    <Text style={s.notifMsg} numberOfLines={2}>{item.message}</Text>
                                    <Text style={s.notifTime}>{timeAgo(item.createdAt)}</Text>
                                </View>
                            </Pressable>
                        );
                    }}
                />
            )}

            {/* Detail Modal */}
            <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSelected(null)}>
                {selected && (
                    <View style={s.modalWrap}>
                        <View style={s.modalHeader}>
                            <Pressable onPress={() => setSelected(null)} style={s.backBtn}>
                                <Feather name="x" size={20} color="#0B1220" />
                            </Pressable>
                            <View style={[s.typePill, { backgroundColor: `${TYPE_COLOR[selected.type] || '#22C55E'}18` }]}>
                                <Text style={[s.typeTxt, { color: TYPE_COLOR[selected.type] || '#22C55E' }]}>{selected.type}</Text>
                            </View>
                        </View>
                        <ScrollView contentContainerStyle={s.modalContent}>
                            <Text style={s.modalTitle}>{selected.title}</Text>
                            <Text style={s.modalTime}>{new Date(selected.createdAt).toLocaleString()}</Text>
                            <Text style={s.modalBody}>{selected.message}</Text>
                        </ScrollView>
                    </View>
                )}
            </Modal>
        </View>
    );
}

const s = StyleSheet.create({
    flex: { flex: 1, backgroundColor: '#F7FAFF' },
    center: { alignItems: 'center', justifyContent: 'center' },
    row: { flexDirection: 'row', alignItems: 'center' },
    header: {
        flexDirection: 'row', alignItems: 'center',
        paddingTop: Platform.OS === 'android' ? 48 : 56,
        paddingBottom: 16, paddingHorizontal: 18,
        backgroundColor: '#F7FAFF',
    },
    backBtn: {
        width: 44, height: 44, borderRadius: 16,
        backgroundColor: '#EFF3F8',
        alignItems: 'center', justifyContent: 'center',
        ...shadow({ opacity: 0.04, radius: 8, offsetY: 4 }),
    },
    headerTitle: { fontSize: 18, fontWeight: '900', color: '#0B1220', letterSpacing: 1, userSelect: 'none' } as any,
    headerSub: { fontSize: 11, fontWeight: '700', color: '#22C55E', letterSpacing: 2, marginTop: 2, userSelect: 'none' } as any,
    markAllBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: 'rgba(34,197,94,0.10)' },
    markAllTxt: { fontSize: 12, fontWeight: '900', color: '#16A34A', letterSpacing: 1, userSelect: 'none' } as any,
    emptyTxt: { marginTop: 16, color: '#94A3B8', fontWeight: '700', fontSize: 15, userSelect: 'none' } as any,
    card: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#fff', borderRadius: 20, marginBottom: 10,
        overflow: 'hidden', borderWidth: 1, borderColor: '#EEF2F6',
        ...shadow({ opacity: 0.04, radius: 10, offsetY: 4 }),
    },
    cardUnread: { borderColor: '#DCFCE7', backgroundColor: '#F0FDF4' },
    colorBar: { width: 4, alignSelf: 'stretch' },
    iconWrap: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
    notifTitle: { flex: 1, fontWeight: '900', color: '#0B1220', fontSize: 14, userSelect: 'none' } as any,
    notifMsg: { color: '#64748B', fontSize: 12, fontWeight: '600', marginTop: 2, userSelect: 'none' } as any,
    notifTime: { color: '#94A3B8', fontSize: 11, fontWeight: '700', marginTop: 4, userSelect: 'none' } as any,
    unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22C55E', marginLeft: 6 },
    // Detail modal
    modalWrap: { flex: 1, backgroundColor: '#F7FAFF' },
    modalHeader: { flexDirection: 'row', alignItems: 'center', padding: 18, paddingTop: 24, gap: 12 },
    typePill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    typeTxt: { fontWeight: '900', fontSize: 11, letterSpacing: 2, userSelect: 'none' } as any,
    modalContent: { padding: 22 },
    modalTitle: { fontSize: 26, fontWeight: '900', color: '#0B1220', lineHeight: 34, userSelect: 'none' } as any,
    modalTime: { marginTop: 8, fontSize: 12, color: '#94A3B8', fontWeight: '700', userSelect: 'none' } as any,
    modalBody: { marginTop: 20, fontSize: 15, color: '#334155', fontWeight: '600', lineHeight: 24, userSelect: 'none' } as any,
});

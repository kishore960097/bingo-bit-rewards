import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, FlatList, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { fetchStudents } from "../../api/admin";

interface LoginsTodayScreenProps {
    onBack: () => void;
}

export default function LoginsTodayScreen({ onBack }: LoginsTodayScreenProps) {
    const [logins, setLogins] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadLogins = async () => {
        setLoading(true);
        try {
            // Fetch students data
            const r = await fetchStudents('', 1);
            const allSt = r.data || [];
            
            // Filter only today's logins
            const today = new Date().toISOString().split('T')[0];
            const filtered = allSt.filter(st => st.lastLoginAt && st.lastLoginAt.startsWith(today));
            
            // Sort by latest login
            filtered.sort((a,b) => new Date(b.lastLoginAt).getTime() - new Date(a.lastLoginAt).getTime());
            
            setLogins(filtered);
        } catch (e) {
            console.error(e);
        }
        setLoading(false);
    };

    useEffect(() => { loadLogins(); }, []);

    const fmtTime = (iso: string) => {
        if (!iso) return 'Unknown';
        const d = new Date(iso);
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <View style={s.container}>
            <View style={s.header}>
                <Pressable onPress={onBack} style={({ pressed, hovered }: any) => [s.backBtn, (pressed || hovered) && { opacity: 0.6 }]}>
                    <Feather name="arrow-left" size={20} color="#1D1D1F" />
                    <Text style={s.backTxt}>Back</Text>
                </Pressable>
                <Text style={s.title}>Today's Logins</Text>
            </View>

            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator color="#0EA5E9" size="large" />
                    <Text style={{ marginTop: 12, color: '#86868B', fontWeight: '500' }}>Loading today's logins...</Text>
                </View>
            ) : logins.length === 0 ? (
                <View style={s.empty}>
                    <Feather name="user-x" size={40} color="#CBD5E1" />
                    <Text style={s.emptyTxt}>No students logged in today</Text>
                </View>
            ) : (
                <View style={s.table}>
                    <View style={s.tHead}>
                        <Text style={[s.th, { flex: 2 }]}>NAME</Text>
                        <Text style={[s.th, { flex: 2 }]}>EMAIL</Text>
                        <Text style={[s.th, { flex: 1, textAlign: 'right' }]}>TIME</Text>
                    </View>
                    <FlatList
                        data={logins}
                        keyExtractor={it => it.id}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 20 }}
                        renderItem={({ item, index }) => (
                            <View style={[s.tRow, index % 2 === 1 && { backgroundColor: '#F9FAFB' }]}>
                                <Text style={[s.td, s.tdName, { flex: 2 }]} numberOfLines={1}>{item.fullName}</Text>
                                <Text style={[s.td, s.tdEmail, { flex: 2 }]} numberOfLines={1}>{item.email}</Text>
                                <Text style={[s.td, s.tdTime, { flex: 1, textAlign: 'right' }]}>{fmtTime(item.lastLoginAt)}</Text>
                            </View>
                        )}
                    />
                </View>
            )}
        </View>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, paddingBottom: 40, paddingTop: 8 },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 24, gap: 16 },
    backBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E5E5EA', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, gap: 6 },
    backTxt: { fontWeight: '700', color: '#1D1D1F', fontSize: 13, userSelect: 'none' } as any,
    title: { fontSize: 24, fontWeight: '700', color: '#1D1D1F', letterSpacing: -0.5, userSelect: 'none' } as any,
    empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
    emptyTxt: { color: '#86868B', fontWeight: '600', fontSize: 15, userSelect: 'none' } as any,
    
    table: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 24, overflow: 'hidden', shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 15, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
    tHead: { flexDirection: 'row', paddingHorizontal: 24, paddingVertical: 16, backgroundColor: '#F8FAFC', borderBottomWidth: 1, borderBottomColor: '#EEF2F6' },
    th: { fontSize: 11, fontWeight: '800', color: '#94A3B8', letterSpacing: 1, userSelect: 'none' } as any,
    tRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    td: { fontSize: 14, userSelect: 'none' } as any,
    tdName: { fontWeight: '700', color: '#1D1D1F' },
    tdEmail: { fontWeight: '500', color: '#64748B', fontSize: 13 },
    tdTime: { color: '#0EA5E9', fontWeight: '800', fontSize: 13 },
});

import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, FlatList, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { fetchStudents, fetchStudentDetail } from "../../api/admin";

interface ScanHistoryScreenProps {
    onBack: () => void;
}

export default function ScanHistoryScreen({ onBack }: ScanHistoryScreenProps) {
    const [scans, setScans] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadScans = async () => {
        setLoading(true);
        try {
            // Fetch students (limit 50 from the API)
            const r = await fetchStudents('', 1);
            const allSt = r.data || [];
            
            const collected = [];
            // Fetch details to get scans
            const promises = allSt.map(st => fetchStudentDetail(st.id).catch(() => null));
            const details = await Promise.all(promises);
            
            for (let i = 0; i < allSt.length; i++) {
                const s = allSt[i];
                const d = details[i];
                if (d && d.scans && d.scans.length > 0) {
                    for (const sc of d.scans) {
                        collected.push({
                            ...sc,
                            studentName: s.fullName
                        });
                    }
                }
            }
            
            collected.sort((a,b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime());
            setScans(collected);
        } catch (e) {
            console.error(e);
        }
        setLoading(false);
    };

    useEffect(() => { loadScans(); }, []);

    const fmtDate = (iso: string) => {
        if (!iso) return 'Unknown';
        const d = new Date(iso);
        return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <View style={s.container}>
            <View style={s.header}>
                <Pressable onPress={onBack} style={({ pressed, hovered }: any) => [s.backBtn, (pressed || hovered) && { opacity: 0.6 }]}>
                    <Feather name="arrow-left" size={20} color="#1D1D1F" />
                    <Text style={s.backTxt}>Back</Text>
                </Pressable>
                <Text style={s.title}>Scan History</Text>
            </View>

            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator color="#34C759" size="large" />
                    <Text style={{ marginTop: 12, color: '#86868B', fontWeight: '500' }}>Aggregating scan data...</Text>
                </View>
            ) : scans.length === 0 ? (
                <View style={s.empty}>
                    <Feather name="inbox" size={40} color="#CBD5E1" />
                    <Text style={s.emptyTxt}>No scans recorded</Text>
                </View>
            ) : (
                <View style={s.table}>
                    <View style={s.tHead}>
                        <Text style={[s.th, { flex: 2 }]}>STUDENT</Text>
                        <Text style={[s.th, { flex: 2 }]}>BARCODE / SOURCE</Text>
                        <Text style={[s.th, { flex: 1, textAlign: 'center' }]}>POINTS</Text>
                        <Text style={[s.th, { flex: 1.5, textAlign: 'right' }]}>DATE & TIME</Text>
                    </View>
                    <FlatList
                        data={scans}
                        keyExtractor={it => it.id}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 20 }}
                        renderItem={({ item, index }) => (
                            <View style={[s.tRow, index % 2 === 1 && { backgroundColor: '#F9FAFB' }]}>
                                <Text style={[s.td, s.tdName, { flex: 2 }]} numberOfLines={1}>{item.studentName}</Text>
                                <View style={{ flex: 2 }}>
                                    <Text style={[s.td, s.tdCode]} numberOfLines={1}>{item.barcode}</Text>
                                    <Text style={s.tdSource}>{item.source}</Text>
                                </View>
                                <Text style={[s.td, s.tdPoints, { flex: 1, textAlign: 'center' }]}>+{item.points}</Text>
                                <Text style={[s.td, s.tdDate, { flex: 1.5, textAlign: 'right' }]}>{fmtDate(item.scannedAt)}</Text>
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
    tdCode: { fontWeight: '600', color: '#334155', fontSize: 13 },
    tdSource: { fontSize: 11, fontWeight: '700', color: '#94A3B8', marginTop: 2 },
    tdPoints: { fontWeight: '800', color: '#34C759' },
    tdDate: { color: '#64748B', fontWeight: '500', fontSize: 13 },
});

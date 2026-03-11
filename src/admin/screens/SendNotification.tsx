import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { sendBroadcastNotification } from '../../api/admin';
import { shadow } from '../../utils/shadow';
import { runAdminAction } from '../../utils/adminActions';

const TYPES = ['UPDATE', 'INSTRUCTION', 'ALERT', 'EVENT'] as const;
const DEPT_LIST = ['ALL', 'CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AI&DS', 'AI&ML', 'BT', 'CT', 'FD', 'FT', 'ISE', 'CSBS', 'CSD', 'EIE', 'BM', 'AG'];
const YEAR_LIST = ['ALL', '1', '2', '3', '4'];
const TYPE_COLOR: Record<string, string> = { UPDATE: '#1D1D1F', INSTRUCTION: '#1D1D1F', ALERT: '#1D1D1F', EVENT: '#1D1D1F' };

export default function SendNotification() {
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [type, setType] = useState<typeof TYPES[number]>('UPDATE');
    const [dept, setDept] = useState('ALL');
    const [year, setYear] = useState('ALL');
    const [lastSent, setLastSent] = useState<string | null>(null);

    const handleSend = () => {
        if (!title.trim() || !message.trim()) { Alert.alert('Missing', 'Enter title and message.'); return; }
        const t = title.trim();
        runAdminAction({
            action: () => sendBroadcastNotification({
                title: t,
                message: message.trim(),
                type,
                targetDept: dept !== 'ALL' ? dept : undefined,
                targetYear: year !== 'ALL' ? Number(year) : undefined,
            }),
            onSuccess: async () => {
                setLastSent(t);
                setTitle('');
                setMessage('');
                setDept('ALL');
                setYear('ALL');
                Alert.alert('Delivered', 'Notification sent to all matching students.');
            },
        });
    };

    return (
        <ScrollView showsVerticalScrollIndicator={false} style={s.flex} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
            <View style={s.card}>
                <Text style={s.cardTitle}>SEND NOTIFICATION</Text>

                <Text style={s.label}>TYPE</Text>
                <View style={s.chipRow}>
                    {TYPES.map(t => (
                        <Pressable key={t} style={({ pressed, hovered }: any) => [s.chip, type === t && { backgroundColor: TYPE_COLOR[t], borderColor: TYPE_COLOR[t] }, (pressed || hovered) && { opacity: 0.6 }]} onPress={() => setType(t)}>
                            <Text style={[s.chipTxt, type === t && { color: '#fff' }]} numberOfLines={1}>{t}</Text>
                        </Pressable>
                    ))}
                </View>

                <Text style={s.label}>TITLE</Text>
                <TextInput style={[s.input, { outlineStyle: 'none' } as any]} placeholder="Notification title" placeholderTextColor="#94A3B8" value={title} onChangeText={setTitle} />

                <Text style={s.label}>MESSAGE</Text>
                <TextInput style={[s.input, s.textarea, { outlineStyle: 'none' } as any]} placeholder="Write your message…" placeholderTextColor="#94A3B8" value={message} onChangeText={setMessage} multiline />

                <Text style={s.label}>TARGET DEPARTMENT</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterScroll} contentContainerStyle={s.filterContent}>
                    {DEPT_LIST.map(d => (
                        <Pressable key={d} style={({ pressed, hovered }: any) => [s.chip, dept === d && s.chipOn, (pressed || hovered) && { opacity: 0.6 }]} onPress={() => setDept(d)}>
                            <Text style={[s.chipTxt, dept === d && s.chipTxtOn]} numberOfLines={1}>{d}</Text>
                        </Pressable>
                    ))}
                </ScrollView>

                <Text style={s.label}>TARGET YEAR</Text>
                <View style={s.yearRow}>
                    {YEAR_LIST.map(y => (
                        <Pressable key={y} style={({ pressed, hovered }: any) => [s.chip, year === y && s.chipOn, (pressed || hovered) && { opacity: 0.6 }]} onPress={() => setYear(y)}>
                            <Text style={[s.chipTxt, year === y && s.chipTxtOn]} numberOfLines={1}>{y === 'ALL' ? 'All' : `Y${y}`}</Text>
                        </Pressable>
                    ))}
                </View>

                <View style={s.targetBox}>
                    <Feather name="target" size={14} color="#22C55E" />
                    <Text style={s.targetTxt}>{dept === 'ALL' ? 'ALL departments' : dept}{year !== 'ALL' ? `, Year ${year}` : ', all years'}</Text>
                </View>

                <Pressable style={({ pressed, hovered }: any) => [s.sendBtn, (pressed || hovered) && { opacity: 0.6 }]} onPress={handleSend}>
                    <Feather name="send" size={16} color="#FFFFFF" />
                    <Text style={s.sendTxt}>SEND NOTIFICATION</Text>
                </Pressable>

                {lastSent ? (
                    <View style={s.successBox}>
                        <Feather name="check-circle" size={16} color="#22C55E" />
                        <Text style={s.successTxt}>Sent: "{lastSent}"</Text>
                    </View>
                ) : null}
            </View>
        </ScrollView>
    );
}

const s = StyleSheet.create({
    flex: { flex: 1, backgroundColor: 'transparent' },
    scroll: { paddingBottom: 40, paddingTop: 4 },
    card: {
        backgroundColor: '#FFFFFF', borderRadius: 24, padding: 40, marginTop: 4,
        shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 2,
    },
    cardTitle: { fontWeight: '700', color: '#1D1D1F', fontSize: 24, letterSpacing: -0.5, marginBottom: 28, userSelect: 'none' } as any,
    label: { color: '#86868B', fontWeight: '600', fontSize: 13, marginBottom: 10, marginTop: 24, userSelect: 'none' } as any,
    input: { backgroundColor: '#F5F5F7', borderRadius: 16, padding: 16, fontSize: 16, fontWeight: '500', color: '#1D1D1F', marginBottom: 4 },
    textarea: { height: 120, textAlignVertical: 'top' },
    chipRow: { flexDirection: 'row', gap: 10 },
    chip: { height: 38, borderRadius: 19, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F5F7' },
    chipOn: { backgroundColor: '#1D1D1F' },
    chipTxt: { fontWeight: '600', color: '#86868B', fontSize: 14, userSelect: 'none' } as any,
    chipTxtOn: { color: '#FFFFFF' },
    filterScroll: { maxHeight: 44 },
    filterContent: { alignItems: 'center', gap: 10, paddingRight: 4 },
    yearRow: { flexDirection: 'row', gap: 10 },
    targetBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#EAF8ED', borderRadius: 16, padding: 16, marginTop: 24, marginBottom: 24 },
    targetTxt: { color: '#34C759', fontWeight: '600', fontSize: 14, flex: 1, userSelect: 'none' } as any,
    sendBtn: { height: 56, borderRadius: 16, backgroundColor: '#1D1D1F', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    sendTxt: { color: '#FFFFFF', fontWeight: '600', fontSize: 15, letterSpacing: 0.5, userSelect: 'none' } as any,
    successBox: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20, backgroundColor: '#EAF8ED', borderRadius: 16, padding: 16 },
    successTxt: { color: '#34C759', fontWeight: '600', fontSize: 14, flex: 1, userSelect: 'none' } as any,
});

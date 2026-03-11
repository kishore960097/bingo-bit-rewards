import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, FlatList, ActivityIndicator, TextInput } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { supabase } from "../../lib/supabase";

export default function StudentListScreen() {
    const nav = useNavigation<any>();
    const [students, setStudents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    const fetchStudents = async () => {
        setLoading(true);
        try {
            let query = supabase
                .from("profiles")
                .select("id, full_name, email, rp")
                .order("full_name", { ascending: true });

            if (search.trim()) {
                query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
            }

            const { data, error } = await query;
            if (!error) setStudents(data || []);
        } catch (e) {
            console.log("Fetch students err", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => fetchStudents(), 300);
        return () => clearTimeout(timer);
    }, [search]);

    return (
        <View style={s.wrap}>
            <Pressable onPress={() => nav.goBack()} style={s.back}>
                <Text style={{ fontWeight: "900" }}>←</Text>
            </Pressable>

            <Text style={s.head}>STUDENT DIRECTORY</Text>

            <TextInput
                style={s.search}
                placeholder="Search names, emails..."
                value={search}
                onChangeText={setSearch}
            />

            {loading ? (
                <ActivityIndicator style={{ marginTop: 50 }} />
            ) : students.length === 0 ? (
                <View style={{ alignItems: "center", marginTop: 60 }}>
                    <Text style={{ color: "#9AA6B2", fontWeight: "700" }}>No students found.</Text>
                </View>
            ) : (
                <FlatList
                    data={students}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ gap: 12, paddingBottom: 40 }}
                    renderItem={({ item }) => (
                        <Pressable style={s.card} onPress={() => nav.navigate("StudentDetail", { studentId: item.id })}>
                            <Text style={s.name}>{item.full_name || "Unknown"}</Text>
                            <Text style={s.email}>{item.email}</Text>
                            <View style={s.metricsRow}>
                                <Text style={s.metric}>Impact: {item.rp || 0}</Text>
                                <Text style={s.metric}>Wallet: {Math.floor((item.rp || 0) / 30)} RP</Text>
                            </View>
                        </Pressable>
                    )}
                />
            )}
        </View>
    );
}

const s = StyleSheet.create({
    wrap: { flex: 1, backgroundColor: "#F7FAFF", padding: 18, paddingTop: 50 },
    back: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#EFF3F8", alignItems: "center", justifyContent: "center", marginBottom: 10 },
    head: { textAlign: "center", marginTop: -40, fontWeight: "900", letterSpacing: 3, color: "#FF8A00", marginBottom: 20 },
    search: { backgroundColor: "#fff", padding: 14, borderRadius: 14, borderWidth: 1, borderColor: "#EEF2F6", fontWeight: "700", marginBottom: 16 },
    card: { backgroundColor: "#fff", padding: 16, borderRadius: 16, borderWidth: 1, borderColor: "#EEF2F6" },
    name: { fontWeight: "900", fontSize: 16 },
    email: { color: "#6B7681", fontWeight: "700", marginTop: 4 },
    metricsRow: { flexDirection: "row", gap: 14, marginTop: 10 },
    metric: { fontWeight: "800", color: "#FF8A00", fontSize: 12 },
});

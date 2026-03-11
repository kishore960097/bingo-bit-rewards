import React, { useState, useEffect } from "react";
import {
    View, Text, StyleSheet, ScrollView, Pressable,
    Modal, TextInput, TouchableOpacity, Alert, ActivityIndicator
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../../lib/supabase";

type Authority = {
    id: string;
    full_name: string;
    email: string;
    role: "ADMIN" | "AUTHORITY";
    status: "ACTIVE" | "DISABLED";
};

export default function AuthorityList() {
    const [authorities, setAuthorities] = useState<Authority[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);

    const [newName, setNewName] = useState("");
    const [newEmail, setNewEmail] = useState("");
    const [newRole, setNewRole] = useState<"ADMIN" | "AUTHORITY">("AUTHORITY");

    useEffect(() => {
        loadAuthorities();
    }, []);

    const loadAuthorities = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from("authorities")
                .select("*")
                .order("full_name", { ascending: true });

            if (error) {
                // Table may not exist yet — show empty state gracefully
                console.warn("authorities table:", error.message);
                setAuthorities([]);
            } else {
                setAuthorities(data || []);
            }
        } catch (e: any) {
            console.error(e);
            setAuthorities([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async () => {
        if (!newName || !newEmail) return;

        try {
            const { data, error } = await supabase
                .from("authorities")
                .insert({
                    full_name: newName,
                    email: newEmail.toLowerCase().trim(),
                    role: newRole,
                    status: "ACTIVE",
                })
                .select()
                .single();

            if (error) throw error;

            setAuthorities([data, ...authorities]);
            setNewName("");
            setNewEmail("");
            setModalVisible(false);
        } catch (e: any) {
            console.error(e);
            Alert.alert("Error", e.message || "Failed to add authority");
        }
    };

    const toggleStatus = async (id: string, currentStatus: string) => {
        const newStatus = currentStatus === "ACTIVE" ? "DISABLED" : "ACTIVE";
        try {
            const { error } = await supabase
                .from("authorities")
                .update({ status: newStatus })
                .eq("id", id);

            if (error) throw error;

            setAuthorities(authorities.map(a =>
                a.id === id ? { ...a, status: newStatus as any } : a
            ));
        } catch (e: any) {
            console.error(e);
            Alert.alert("Error", e.message || "Failed to update status");
        }
    };

    const removeAuthority = async (id: string) => {
        const item = authorities.find(a => a.id === id);
        if (!item) return;

        Alert.alert(
            "Remove Identity",
            `Are you sure you want to remove ${item.full_name}?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Remove",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            const { error } = await supabase
                                .from("authorities")
                                .delete()
                                .eq("id", id);

                            if (error) throw error;
                            setAuthorities(authorities.filter(a => a.id !== id));
                        } catch (e: any) {
                            console.error(e);
                            Alert.alert("Error", e.message || "Failed to remove authority");
                        }
                    }
                }
            ]
        );
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
                <ActivityIndicator size="large" color="#111827" />
                <Text style={{ marginTop: 12, fontWeight: "600", color: "#6B7280" }}>Loading system identities...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
                {authorities.length === 0 ? (
                    <View style={{ alignItems: "center", marginTop: 40 }}>
                        <Text style={{ color: "#9CA3AF" }}>No authorities found.</Text>
                        <Text style={{ color: "#9CA3AF", fontSize: 12, marginTop: 6 }}>Tap + to add one.</Text>
                    </View>
                ) : (
                    authorities.map((item) => (
                        <View key={item.id} style={styles.row}>
                            <View style={styles.rowInfo}>
                                <Text style={styles.rowName}>{item.full_name}</Text>
                                <Text style={styles.rowEmail}>{item.email}</Text>
                                <View style={styles.tagRow}>
                                    <View style={[styles.tag, item.role === "ADMIN" ? styles.tagAdmin : styles.tagAuth]}>
                                        <Text style={styles.tagText}>{item.role}</Text>
                                    </View>
                                    <View style={[styles.tag, item.status === "ACTIVE" ? styles.tagActive : styles.tagDisabled]}>
                                        <Text style={styles.tagText}>{item.status}</Text>
                                    </View>
                                </View>
                            </View>

                            <View style={styles.rowActions}>
                                <TouchableOpacity onPress={() => toggleStatus(item.id, item.status)} style={styles.actionBtn}>
                                    <Ionicons
                                        name={item.status === "ACTIVE" ? "pause-outline" : "play-outline"}
                                        size={18}
                                        color="#6B7280"
                                    />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => removeAuthority(item.id)} style={styles.actionBtn}>
                                    <Ionicons name="trash-outline" size={18} color="#EF4444" />
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))
                )}
            </ScrollView>

            {/* ADD BUTTON */}
            <Pressable onPress={() => setModalVisible(true)} style={styles.fab}>
                <Ionicons name="add" size={24} color="#FFFFFF" />
            </Pressable>

            {/* ADD MODAL */}
            <Modal visible={modalVisible} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>ADD AUTHORITY</Text>

                        <Text style={styles.label}>Full Name</Text>
                        <TextInput
                            style={styles.input}
                            value={newName}
                            onChangeText={setNewName}
                            placeholder="e.g. John Doe"
                        />

                        <Text style={styles.label}>Email Address</Text>
                        <TextInput
                            style={styles.input}
                            value={newEmail}
                            onChangeText={setNewEmail}
                            placeholder="e.g. user@bitsathy.ac.in"
                            autoCapitalize="none"
                            keyboardType="email-address"
                        />

                        <Text style={styles.label}>Identity Role</Text>
                        <View style={styles.roleChoice}>
                            <Pressable
                                onPress={() => setNewRole("AUTHORITY")}
                                style={[styles.choice, newRole === "AUTHORITY" && styles.choiceActive]}
                            >
                                <Text style={[styles.choiceText, newRole === "AUTHORITY" && styles.choiceTextActive]}>AUTHORITY</Text>
                            </Pressable>
                            <Pressable
                                onPress={() => setNewRole("ADMIN")}
                                style={[styles.choice, newRole === "ADMIN" && styles.choiceActive]}
                            >
                                <Text style={[styles.choiceText, newRole === "ADMIN" && styles.choiceTextActive]}>ADMIN</Text>
                            </Pressable>
                        </View>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.btnCancel}>
                                <Text style={styles.btnTextCancel}>CANCEL</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={handleAdd} style={styles.btnAdd}>
                                <Text style={styles.btnTextAdd}>CREATE IDENTITY</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    row: {
        backgroundColor: "#FFFFFF",
        borderRadius: 20,
        padding: 16,
        marginBottom: 12,
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
    rowInfo: { flex: 1 },
    rowName: { fontSize: 15, fontWeight: "800", color: "#111827" },
    rowEmail: { fontSize: 13, color: "#6B7280", marginTop: 2 },
    tagRow: { flexDirection: "row", gap: 6, marginTop: 10 },
    tag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    tagAdmin: { backgroundColor: "#FCA5A5" },
    tagAuth: { backgroundColor: "#FDE68A" },
    tagActive: { backgroundColor: "#A7F3D0" },
    tagDisabled: { backgroundColor: "#E5E7EB" },
    tagText: { fontSize: 10, fontWeight: "900", color: "#111827" },

    rowActions: { flexDirection: "row", gap: 8 },
    actionBtn: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: "#F9FAFB",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },

    fab: {
        position: "absolute",
        bottom: 20,
        right: 0,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: "#111827",
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 6 },
        elevation: 5,
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.5)",
        justifyContent: "flex-end",
    },
    modalContent: {
        backgroundColor: "#FFFFFF",
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 24,
        paddingBottom: 40,
    },
    modalTitle: { fontSize: 16, fontWeight: "900", color: "#111827", marginBottom: 20, textAlign: "center" },
    label: { fontSize: 12, fontWeight: "800", color: "#6B7280", marginBottom: 8, marginTop: 12 },
    input: {
        backgroundColor: "#f3f4f6",
        borderRadius: 12,
        height: 48,
        paddingHorizontal: 16,
        fontSize: 14,
        fontWeight: "600",
    },
    roleChoice: { flexDirection: "row", gap: 8 },
    choice: {
        flex: 1,
        height: 44,
        borderRadius: 12,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "transparent",
    },
    choiceActive: { backgroundColor: "#111827", borderColor: "#111827" },
    choiceText: { fontSize: 11, fontWeight: "800", color: "#6B7280" },
    choiceTextActive: { color: "#FFFFFF" },

    modalButtons: { flexDirection: "row", gap: 12, marginTop: 30 },
    btnCancel: { flex: 1, height: 52, alignItems: "center", justifyContent: "center" },
    btnTextCancel: { fontSize: 13, fontWeight: "800", color: "#6B7280" },
    btnAdd: {
        flex: 2,
        height: 52,
        backgroundColor: "#111827",
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
    },
    btnTextAdd: { fontSize: 13, fontWeight: "800", color: "#FFFFFF" },
});

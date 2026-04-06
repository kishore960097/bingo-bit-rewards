// src/screens/profile/ProfileHomeScreen.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  Image,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { doc, onSnapshot } from "firebase/firestore";
import * as ImagePicker from "expo-image-picker";
import { useApp } from "../../context/AppContext";
import { db } from "../../services/firebase";
import { uploadUserProfilePhoto } from "../../services/userProfiles";
import { showToast } from "../../utils/toast";

type UserProfileView = {
  name: string;
  rollNo: string;
  department: string;
  photoURL: string;
};

export default function ProfileHomeScreen() {
  const nav = useNavigation<any>();
  const {
    session,
    profile,
    walletRP,
    currentMonthImpactPoints,
    streakDays,
    lastRefreshError,
    refreshUserData,
  } = useApp();
  const [userProfile, setUserProfile] = useState<UserProfileView>({
    name: "",
    rollNo: "",
    department: "",
    photoURL: "",
  });
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid) return;

    const unsubscribe = onSnapshot(doc(db, "users", uid), (snap) => {
      const data = snap.exists() ? snap.data() || {} : {};
      setUserProfile({
        name: String(
          data.displayName ||
            data.fullName ||
            data.full_name ||
            data.name ||
            profile?.full_name ||
            profile?.displayName ||
            profile?.name ||
            ""
        ).trim(),
        rollNo: String(data.rollNo || profile?.rollNo || profile?.roll_no || "").trim().toUpperCase(),
        department: String(data.department || data.dept || profile?.department || profile?.dept || "").trim(),
        photoURL: String(data.photoURL || "").trim(),
      });
    });

    return unsubscribe;
  }, [profile?.department, profile?.dept, profile?.displayName, profile?.full_name, profile?.name, profile?.rollNo, profile?.roll_no, session?.user?.id]);

  const name = userProfile.name || profile?.full_name || profile?.displayName || profile?.name || "Student";
  const detailItems = useMemo(
    () => [
      { key: "rollNo", label: "Roll Number", value: userProfile.rollNo || profile?.rollNo || profile?.roll_no || "Not available", icon: "hash" as const },
      { key: "department", label: "Department", value: userProfile.department || profile?.department || profile?.dept || "Not available", icon: "briefcase" as const },
    ],
    [profile?.department, profile?.dept, profile?.rollNo, profile?.roll_no, userProfile.department, userProfile.rollNo]
  );

  const handleEditProfilePhoto = async () => {
    if (isUploadingPhoto) return;

    const uid = session?.user?.id;
    if (!uid) {
      showToast("Unable to find your account right now.", "error");
      return;
    }

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showToast("Gallery permission is required to update your profile photo.", "error");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        selectionLimit: 1,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      setIsUploadingPhoto(true);
      const nextPhotoURL = await uploadUserProfilePhoto({
        uid,
        uri: result.assets[0].uri,
      });

      setUserProfile((current) => ({
        ...current,
        photoURL: nextPhotoURL,
      }));
      await refreshUserData();
      showToast("Profile photo updated.", "success");
    } catch (error: any) {
      console.error("Profile photo upload failed", error);
      showToast(error?.message || "Unable to upload profile photo.", "error");
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  return (
    <ScrollView
      style={s.scrollWrap}
      contentContainerStyle={s.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={s.headerGradient}>
        <Pressable onPress={handleEditProfilePhoto} disabled={isUploadingPhoto} style={s.avatarPress}>
          <View style={s.avatarCard}>
            {userProfile.photoURL ? (
              <Image source={{ uri: userProfile.photoURL }} style={s.avatarImage} />
            ) : (
              <View style={s.avatar}>
                <Feather name="user" size={32} color="#22C55E" />
              </View>
            )}
            {isUploadingPhoto && (
              <View style={s.avatarLoader}>
                <ActivityIndicator color="#16A34A" />
              </View>
            )}
          </View>
        </Pressable>
        <Text style={s.name}>{name}</Text>
      </View>

      <View style={s.detailsCardTop}>
        <Text style={s.detailsTitle}>PROFILE DETAILS</Text>
        <Text style={s.photoHint}>
          {userProfile.photoURL ? "Tap profile image to edit profile photo" : "Tap profile image to add profile photo"}
        </Text>
        {detailItems.map((item) => (
          <View key={item.key} style={s.detailRow}>
            <View style={s.detailIconWrap}>
              <Feather name={item.icon} size={16} color="#16A34A" />
            </View>
            <View style={s.detailTextWrap}>
              <Text style={s.detailLabel}>{item.label}</Text>
              <Text style={s.detailValue}>{item.value}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={s.walletCard}>
        <View>
          <Text style={s.walletLabel}>WALLET BALANCE</Text>
          <View style={s.walletRow}>
            <Text style={s.walletVal}>{walletRP}</Text>
            <Text style={s.walletRp}>RP</Text>
          </View>
        </View>
        <View style={s.walletIcon}>
          <Feather name="credit-card" size={22} color="#E2E8F0" />
        </View>
      </View>

      {!!lastRefreshError && (
        <View style={s.warnCard}>
          <Text style={s.warnTxt}>{lastRefreshError}</Text>
        </View>
      )}

      <View style={s.statsRow}>
        <View style={s.statCard}>
          <View style={s.statIconWrap}>
            <Feather name="award" size={18} color="#16A34A" />
          </View>
          <Text style={s.statVal}>{currentMonthImpactPoints}</Text>
          <Text style={s.statLabel}>MONTH IMPACT</Text>
        </View>
        <View style={s.statCard}>
          <View style={s.statIconWrap}>
            <Feather name="trending-up" size={18} color="#16A34A" />
          </View>
          <Text style={s.statVal}>{streakDays}</Text>
          <Text style={s.statLabel}>DAYS STREAK</Text>
        </View>
      </View>

      <Pressable onPress={() => nav.navigate("AuditLogs")} style={s.auditBtn}>
        <View style={s.auditIconWrap}>
          <Feather name="clock" size={20} color="#fff" />
        </View>
        <Text style={s.auditTxt}>AUDIT LOGS</Text>
        <Feather name="chevron-right" size={20} color="rgba(255,255,255,0.5)" />
      </Pressable>

      <Pressable onPress={() => nav.navigate("ScanHistory")} style={s.settRow}>
        <Feather name="list" size={18} color="#16A34A" />
        <Text style={s.settTxt}>SCAN HISTORY</Text>
        <View style={{ flex: 1 }} />
        <Feather name="chevron-right" size={18} color="#CBD5E1" />
      </Pressable>

      <Pressable onPress={() => nav.navigate("Settings")} style={s.settRow}>
        <Feather name="settings" size={18} color="#64748B" />
        <Text style={s.settTxt}>PREFERENCES</Text>
        <View style={{ flex: 1 }} />
        <Feather name="chevron-right" size={18} color="#CBD5E1" />
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scrollWrap: { flex: 1, backgroundColor: "#F7FAFF" },
  scrollContent: { flexGrow: 1, paddingBottom: 140 },
  headerGradient: {
    paddingTop: Platform.OS === "android" ? 44 : 56,
    paddingBottom: 18,
    alignItems: "center",
    backgroundColor: "#DCFCE7",
  },
  avatarPress: {
    borderRadius: 28,
  },
  avatarCard: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0B1220",
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
    borderWidth: 4,
    borderColor: "rgba(34,197,94,0.08)",
    overflow: "hidden",
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: "rgba(34,197,94,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarLoader: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  name: { marginTop: 12, fontSize: 24, fontWeight: "900", color: "#0B1220" },
  walletCard: {
    margin: 16,
    marginTop: 12,
    backgroundColor: "#fff",
    borderRadius: 28,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#EEF2F6",
    shadowColor: "#0B1220",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  detailsCardTop: {
    marginHorizontal: 16,
    marginTop: -2,
    marginBottom: 4,
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: "#EEF2F6",
    shadowColor: "#0B1220",
    shadowOpacity: 0.03,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  detailsTitle: {
    color: "#94A3B8",
    fontWeight: "900",
    letterSpacing: 2,
    fontSize: 11,
    marginBottom: 6,
  },
  photoHint: {
    color: "#16A34A",
    fontWeight: "800",
    fontSize: 12,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  detailIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "rgba(34,197,94,0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  detailTextWrap: {
    flex: 1,
  },
  detailLabel: {
    color: "#94A3B8",
    fontWeight: "800",
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 4,
  },
  detailValue: {
    color: "#0B1220",
    fontWeight: "900",
    fontSize: 15,
  },
  warnCard: {
    marginHorizontal: 16,
    marginTop: -4,
    marginBottom: 10,
    backgroundColor: "#FEF2F2",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#FECACA",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  warnTxt: { color: "#B91C1C", fontWeight: "800", fontSize: 12 },
  walletLabel: { color: "#94A3B8", fontWeight: "900", letterSpacing: 3, fontSize: 11 },
  walletRow: { marginTop: 6, flexDirection: "row", alignItems: "baseline", gap: 8 },
  walletVal: { fontSize: 42, fontWeight: "900", color: "#0B1220" },
  walletRp: { fontSize: 18, fontWeight: "900", color: "#F59E0B", letterSpacing: 2 },
  walletIcon: { width: 52, height: 52, borderRadius: 20, backgroundColor: "#F8FAFC", alignItems: "center", justifyContent: "center" },
  statsRow: { flexDirection: "row", gap: 12, marginHorizontal: 16 },
  statCard: { flex: 1, backgroundColor: "#fff", borderRadius: 24, padding: 16, alignItems: "center", borderWidth: 1, borderColor: "#EEF2F6", shadowColor: "#0B1220", shadowOpacity: 0.03, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  statIconWrap: { width: 40, height: 40, borderRadius: 14, backgroundColor: "rgba(34,197,94,0.1)", alignItems: "center", justifyContent: "center", marginBottom: 8 },
  statVal: { fontSize: 26, fontWeight: "900", color: "#0B1220" },
  statLabel: { marginTop: 4, color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 10 },
  auditBtn: { margin: 16, height: 72, borderRadius: 28, backgroundColor: "#0B1220", flexDirection: "row", alignItems: "center", paddingHorizontal: 18, gap: 14 },
  auditIconWrap: { width: 44, height: 44, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
  auditTxt: { flex: 1, color: "#fff", fontWeight: "900", letterSpacing: 2 },
  settRow: { marginHorizontal: 16, marginTop: 10, height: 56, borderRadius: 22, backgroundColor: "#fff", borderWidth: 1, borderColor: "#EEF2F6", flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 10 },
  settTxt: { color: "#0B1220", fontWeight: "900", letterSpacing: 1 },
});

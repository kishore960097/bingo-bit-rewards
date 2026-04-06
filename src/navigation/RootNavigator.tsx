import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import AuthStack from './AuthStack';
import UserTabs from './UserTabs';
import AdminTerminal from '../admin/AdminTerminal';
import NotificationInboxScreen from '../screens/main/NotificationInboxScreen';
import RewardsCenterScreen from '../screens/main/RewardsCenterScreen';
import ConfirmDetailsScreen from '../screens/main/ConfirmDetailsScreen';
import ScanDetailsScreen from '../screens/main/ScanDetailsScreen';

const ADMIN_EMAILS = ['admin@bitsathy.ac.in'];

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  AdminTerminal: undefined;
  AdminOnMobileBlock: undefined;
  NotificationInbox: undefined;
  RewardsCenter: { initialTab?: string };
  ConfirmDetails: { barcode: string; source: 'camera' | 'manual' };
  ScanDetails: { logId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function AdminOnMobileBlockScreen() {
  const { signOut } = useApp();
  return (
    <View style={styles.block}>
      <Text style={styles.icon}>🖥️</Text>
      <Text style={styles.title}>Admin Account Detected</Text>
      <Text style={styles.body}>
        Admin accounts must use the BINGO BIT REWARDS web dashboard on a desktop browser.
        {'\n\n'}This mobile app is for students only.
      </Text>
      <Pressable onPress={signOut} style={({ pressed }) => [styles.btn, pressed && { opacity: 0.7 }]}>
        <Text style={styles.btnTxt}>SIGN OUT</Text>
      </Pressable>
    </View>
  );
}

export default function RootNavigator() {
  const { session, profile } = useApp();

  const role = profile?.role?.toLowerCase() || 'student';
  const sessionEmail = String(session?.user?.email || '').trim().toLowerCase();
  const isAdmin = role === 'admin' || ADMIN_EMAILS.includes(sessionEmail);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, gestureEnabled: false }}>
      {!session ? (
        // Not authenticated
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : isAdmin ? (
        // ADMIN logged in
        Platform.OS === 'web' ? (
          // Web-only dashboard
          <Stack.Screen name="AdminTerminal" component={AdminTerminal} />
        ) : (
          // Admin blocked on mobile
          <Stack.Screen name="AdminOnMobileBlock" component={AdminOnMobileBlockScreen} />
        )
      ) : (
        // STUDENT
        <>
          <Stack.Screen name="Main" component={UserTabs} />
          <Stack.Screen name="NotificationInbox" component={NotificationInboxScreen} />
          <Stack.Screen name="RewardsCenter" component={RewardsCenterScreen} />
          <Stack.Screen name="ConfirmDetails" component={ConfirmDetailsScreen} />
          <Stack.Screen name="ScanDetails" component={ScanDetailsScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  block: { flex: 1, backgroundColor: '#0B1220', alignItems: 'center', justifyContent: 'center', padding: 36 },
  icon: { fontSize: 60, marginBottom: 24 },
  title: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', marginBottom: 16, textAlign: 'center', letterSpacing: 0.5 },
  body: { color: '#94A3B8', fontSize: 15, textAlign: 'center', lineHeight: 24, maxWidth: 300, marginBottom: 40 },
  btn: { backgroundColor: '#EF4444', paddingHorizontal: 32, paddingVertical: 14, borderRadius: 14 },
  btnTxt: { color: '#FFFFFF', fontWeight: '900', fontSize: 14, letterSpacing: 1.5 },
});

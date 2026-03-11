import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import AuthStack from './AuthStack';
import MainTabs from './MainTabs';
import LoadingScreen from '../screens/LoadingScreen';
import AdminTerminal from '../admin/AdminTerminal';
import NotificationInboxScreen from '../screens/main/NotificationInboxScreen';
import RewardsCenterScreen from '../screens/main/RewardsCenterScreen';

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  AdminTerminal: undefined;
  AdminOnMobileBlock: undefined;
  SetupRequired: undefined;
  NotificationInbox: undefined; // Registered here so it's reachable from the Main stack
  RewardsCenter: { initialTab?: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Shown when an ADMIN account successfully authenticates on the mobile app.
 * Admin accounts MUST use the web dashboard — they cannot use the student app.
 */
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
      <Pressable
        onPress={signOut}
        style={({ pressed }) => [styles.btn, pressed && { opacity: 0.7 }]}
      >
        <Text style={styles.btnTxt}>SIGN OUT</Text>
      </Pressable>
    </View>
  );
}

/**
 * Shown when the .env file is missing or has placeholder Supabase keys.
 */
function SetupRequiredScreen() {
  const { enableMockMode, enableMockAdminMode } = useApp();
  return (
    <View style={styles.block}>
      <Text style={styles.icon}>⚙️</Text>
      <Text style={styles.title}>Configuration Required</Text>
      <Text style={styles.body}>
        Your <Text style={{ color: '#FCD34D', fontWeight: '900' }}>.env</Text> file contains placeholder values.
        {'\n\n'}Please paste your real <Text style={{ fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', color: '#60A5FA' }}>EXPO_PUBLIC_SUPABASE_ANON_KEY</Text> into the .env file and restart the dev server with <Text style={{ fontWeight: '700', color: '#fff' }}>npx expo start -c</Text>.
      </Text>

      <Pressable
        onPress={enableMockMode}
        style={({ pressed }) => [styles.mockBtn, pressed && { opacity: 0.7 }]}
      >
        <Text style={styles.mockBtnTxt}>SKIP TO MOCK MODE (STUDENT)</Text>
      </Pressable>

      {Platform.OS === 'web' && (
        <Pressable
          onPress={enableMockAdminMode}
          style={({ pressed }) => [styles.adminMockBtn, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.adminMockBtnTxt}>🛡️  ENTER ADMIN (MOCK)</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function RootNavigator() {
  const { session, isHydrating, profile, isConfigured, enableMockMode, enableMockAdminMode } = useApp();

  // On Web: auto-enter Student mock mode ONLY when Supabase is unconfigured and hydration is done.
  // Previously this fired on every render where !session, including during hydration — race condition.
  React.useEffect(() => {
    if (Platform.OS === 'web' && !isHydrating && !isConfigured && !session) {
      enableMockMode();
    }
  }, [isHydrating, isConfigured, session, enableMockMode]);

  // Block rendering until session / profile are loaded from storage
  if (isHydrating && Platform.OS !== 'web') return <LoadingScreen />;

  // 1. Check if Supabase is actually configured
  if (!isConfigured) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="SetupRequired" component={SetupRequiredScreen} />
      </Stack.Navigator>
    );
  }

  // Role ALWAYS comes from the profile DB row, NOT from user_metadata.
  const role = profile?.role ?? 'student';
  const isAdminOrAuthority = role.toUpperCase() === 'ADMIN';

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, gestureEnabled: false }}>
      {!session ? (
        // Not authenticated → show login/signup screens
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : isAdminOrAuthority ? (
        // ADMIN logged in
        Platform.OS === 'web' ? (
          // Admin dashboard is web-only
          <Stack.Screen name="AdminTerminal" component={AdminTerminal} />
        ) : (
          // ADMIN logged in on mobile → show blocker
          <Stack.Screen name="AdminOnMobileBlock" component={AdminOnMobileBlockScreen} />
        )
      ) : (
        // STUDENT → student app tabs + shared screens
        <>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="NotificationInbox" component={NotificationInboxScreen} />
          <Stack.Screen name="RewardsCenter" component={RewardsCenterScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  block: {
    flex: 1,
    backgroundColor: '#0B1220',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 36,
  },
  icon: {
    fontSize: 60,
    marginBottom: 24,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 16,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  body: {
    color: '#94A3B8',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 300,
    marginBottom: 40,
  },
  btn: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 14,
  },
  btnTxt: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 14,
    letterSpacing: 1.5,
  },
  mockBtn: {
    marginTop: 20,
    backgroundColor: '#334155',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#475569',
  },
  mockBtnTxt: {
    color: '#94A3B8',
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1,
  },
  adminMockBtn: {
    marginTop: 12,
    backgroundColor: '#1E3A5F',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2D5986',
  },
  adminMockBtnTxt: {
    color: '#60A5FA',
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1,
  },
});
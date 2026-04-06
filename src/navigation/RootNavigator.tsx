import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import AuthStack from './AuthStack';
import UserTabs from './UserTabs';
import AdminTerminal from '../admin/AdminTerminal';
import FacultyStack from './FacultyStack';
import NotificationInboxScreen from '../screens/main/NotificationInboxScreen';
import RewardsCenterScreen from '../screens/main/RewardsCenterScreen';
import ConfirmDetailsScreen from '../screens/main/ConfirmDetailsScreen';
import ScanDetailsScreen from '../screens/main/ScanDetailsScreen';
import ItemsLogScreen from '../screens/main/ItemsLogScreen';
import MaintenanceScreen from '../screens/main/MaintenanceScreen';
import AccessDeniedScreen from '../screens/AccessDeniedScreen';

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  FacultyMain: undefined;
  AdminTerminal: undefined;
  AdminOnMobileBlock: undefined;
  NotificationInbox: undefined;
  RewardsCenter: { initialTab?: string };
  ConfirmDetails: { barcode: string; source: 'camera' | 'manual' };
  ScanDetails: { logId: string };
  ItemsLog: undefined;
  Maintenance: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { accessDecision, signOut, isConfigured, preflightWarnings, authNotice, authPhase } = useApp() as any;
  if (__DEV__) {
    console.log('Rendering RootNavigator');
    console.log('AUTH:', authPhase);
  }

  if (!isConfigured) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Firebase not configured</Text>
        <Text style={styles.message}>
          {preflightWarnings[preflightWarnings.length - 1] || 'Firebase setup is required before the app can start.'}
        </Text>
      </View>
    );
  }

  if (authPhase === 'booting' || authPhase === 'resolvingProfile') {
    return (
      <View style={styles.loadingScreen}>
        <Text style={styles.loadingText}>Loading App...</Text>
      </View>
    );
  }

  if (accessDecision.area === 'loading') {
    return (
      <View style={styles.loadingScreen}>
        <Text style={styles.loadingText}>{accessDecision.title || 'Loading App...'}</Text>
        <Text style={styles.loadingSubtext}>
          {authNotice || accessDecision.message || 'App startup is taking longer than expected.'}
        </Text>
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, gestureEnabled: false }}>
      {accessDecision.area === 'auth' ? (
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : accessDecision.area === 'blocked' ? (
        <Stack.Screen name="AdminOnMobileBlock">
          {() => (
            <AccessDeniedScreen
              title={accessDecision.title}
              message={accessDecision.message}
              actionLabel="SIGN OUT"
              onAction={signOut}
            />
          )}
        </Stack.Screen>
      ) : accessDecision.area === 'maintenance' ? (
        <Stack.Screen name="Maintenance" component={MaintenanceScreen} />
      ) : accessDecision.area === 'admin' ? (
        <Stack.Screen name="AdminTerminal" component={AdminTerminal} />
      ) : accessDecision.area === 'faculty' ? (
        <Stack.Screen name="FacultyMain" component={FacultyStack} />
      ) : (
        <>
          <Stack.Screen name="Main" component={UserTabs} />
          <Stack.Screen name="NotificationInbox" component={NotificationInboxScreen} />
          <Stack.Screen name="RewardsCenter" component={RewardsCenterScreen} />
          <Stack.Screen name="ConfirmDetails" component={ConfirmDetailsScreen} />
          <Stack.Screen name="ScanDetails" component={ScanDetailsScreen} />
          <Stack.Screen name="ItemsLog" component={ItemsLogScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#041321',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    marginTop: 12,
    color: '#D1D5DB',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  loadingScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0B1220',
    padding: 24,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  loadingSubtext: {
    marginTop: 12,
    color: '#D1D5DB',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
});

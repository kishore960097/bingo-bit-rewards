// src/navigation/ProfileStack.tsx
import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import ProfileHomeScreen from "../screens/profile/ProfileHomeScreen";
import IdentityDetailsScreen from "../screens/main/IdentityDetailsScreen";
import AuditLogsScreen from "../screens/main/AuditLogsScreen";
import RewardsCenterScreen from "../screens/main/RewardsCenterScreen";
import SettingsScreen from "../screens/main/SettingsScreen";
import ScanHistoryScreen from "../screens/main/ScanHistoryScreen";
import ConfirmDetailsScreen from '../screens/main/ConfirmDetailsScreen';
import ScanDetailsScreen from '../screens/main/ScanDetailsScreen';
import ManualBarcodeEntry from '../screens/main/ManualBarcodeEntry';

export type ProfileStackParamList = {
  ProfileHome: undefined;
  IdentityDetails: undefined;
  AuditLogs: undefined;
  RewardsCenter: { initialTab?: string };
  Settings: undefined;
  ScanHistory: undefined;
  ConfirmDetails: { barcode: string; source: 'camera' | 'manual' };
  ScanDetails: { logId: string };
  ManualBarcode: undefined;
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileHome" component={ProfileHomeScreen} />
      <Stack.Screen name="IdentityDetails" component={IdentityDetailsScreen} />
      <Stack.Screen name="AuditLogs" component={AuditLogsScreen} />
      <Stack.Screen name="RewardsCenter" component={RewardsCenterScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="ScanHistory" component={ScanHistoryScreen} />
      <Stack.Screen name="ConfirmDetails" component={ConfirmDetailsScreen} />
      <Stack.Screen name="ScanDetails" component={ScanDetailsScreen} />
      <Stack.Screen name="ManualBarcode" component={ManualBarcodeEntry} />
    </Stack.Navigator>
  );
}

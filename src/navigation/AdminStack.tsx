import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AdminTerminal from "../admin/AdminTerminal";
import AdminDashboardScreen from "../screens/admin/AdminDashboardScreen";
import AuthorityListScreen from "../screens/admin/AuthorityListScreen";
import GlobalSyncScreen from "../screens/admin/GlobalSyncScreen";
import GrantRewardsScreen from "../screens/admin/GrantRewardsScreen";
import StudentDetailScreen from "../screens/admin/StudentDetailScreen";
import StudentListScreen from "../screens/admin/StudentListScreen";

const Stack = createNativeStackNavigator();

export default function AdminStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* The main tabbed terminal is the first screen */}
      <Stack.Screen name="AdminTerminal" component={AdminTerminal} />

      {/* Individual screens that can be pushed onto the stack */}
      <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
      <Stack.Screen name="AuthorityList" component={AuthorityListScreen} />
      <Stack.Screen name="GlobalSync" component={GlobalSyncScreen} />
      <Stack.Screen name="GrantRewards" component={GrantRewardsScreen} />
      <Stack.Screen name="StudentDetail" component={StudentDetailScreen} />
      <Stack.Screen name="StudentList" component={StudentListScreen} />
    </Stack.Navigator>
  );
}

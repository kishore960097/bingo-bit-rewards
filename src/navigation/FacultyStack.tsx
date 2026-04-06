import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import FacultyDashboardScreen from "../screens/faculty/FacultyDashboardScreen";
import FacultyStudentDetailScreen from "../screens/faculty/FacultyStudentDetailScreen";

export type FacultyStackParamList = {
  FacultyDashboard: undefined;
  FacultyStudentDetail: { studentId: string };
};

const Stack = createNativeStackNavigator<FacultyStackParamList>();

export default function FacultyStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="FacultyDashboard" component={FacultyDashboardScreen} />
      <Stack.Screen name="FacultyStudentDetail" component={FacultyStudentDetailScreen} />
    </Stack.Navigator>
  );
}

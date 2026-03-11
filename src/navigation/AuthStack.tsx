// src/navigation/AuthStack.tsx
import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AuthLanding from "../screens/auth/AuthLanding";
import SignInScreen from "../screens/auth/SignInScreen";
import JoinBitScreen from "../screens/auth/JoinBitScreen";

export type AuthStackParamList = {
  AuthLanding: undefined;
  SignIn: undefined;
  JoinBit: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="AuthLanding">
      <Stack.Screen name="AuthLanding" component={AuthLanding} />
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="JoinBit" component={JoinBitScreen} />
    </Stack.Navigator>
  );
}
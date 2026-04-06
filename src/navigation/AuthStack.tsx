// src/navigation/AuthStack.tsx
import React from "react";
import { Platform } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import SplashScreen from "../screens/SplashScreen";
import AuthLanding from "../screens/auth/AuthLanding";
import SignInScreen from "../screens/auth/SignInScreen";
import JoinBitScreen from "../screens/auth/JoinBitScreen";

export type AuthStackParamList = {
  Splash: undefined;
  AuthLanding: undefined;
  SignIn: undefined;
  JoinBit: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Splash">
      <Stack.Screen name="Splash" component={SplashScreen} />
      {Platform.OS !== "web" && <Stack.Screen name="AuthLanding" component={AuthLanding} />}
      <Stack.Screen name="SignIn" component={SignInScreen} />
      {Platform.OS !== "web" && <Stack.Screen name="JoinBit" component={JoinBitScreen} />}
    </Stack.Navigator>
  );
}

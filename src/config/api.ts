import Constants from "expo-constants";
import { Platform } from 'react-native';

const extra = Constants.expoConfig?.extra ?? {};
const configuredApiUrl =
  String(extra.EXPO_PUBLIC_API_URL || "").trim();

if (!configuredApiUrl) {
  console.log("API URL missing");
}

export const API_BASE_URL: string = configuredApiUrl;

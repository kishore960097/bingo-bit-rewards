// src/types/navigation.ts
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Logs: undefined;
  Settings: undefined;
};

export type LogsStackParamList = {
  LogsHome: undefined;
  Day: { dateISO: string };
  Year: { year: number };
  Month: { year: number; month: number };
};

export type SettingsStackParamList = {
  SettingsHome: undefined;
  Identity: undefined;
};
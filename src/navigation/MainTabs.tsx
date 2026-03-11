// src/navigation/MainTabs.tsx
import React from "react";
import { useApp } from "../context/AppContext";
import UserTabs from "./UserTabs";

export default function MainTabs() {
  // profile.role is the DB-sourced role — never trust currentUser?.role
  // (Supabase auth User has no role field; role lives in the profiles table)
  // RootNavigator already blocks ADMIN users before MainTabs is ever rendered,
  // so this is purely a STUDENT view — just render UserTabs directly.
  return <UserTabs />;
}
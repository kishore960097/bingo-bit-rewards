import { Platform } from "react-native";
import type { MaintenanceState } from "./system";
import type { Profile } from "../types/types";
import { normalizeRole as normalizeAppRole } from "./authHelpers";

export type SupportedRole = "admin" | "student" | "faculty";
export type PlatformFamily = "web" | "mobile";
export type BlockReason = "student-web" | "admin-mobile";
export type AccessArea = "loading" | "auth" | "admin" | "student" | "faculty" | "maintenance" | "blocked";

export type AccessDecision = {
  area: AccessArea;
  platform: PlatformFamily;
  role: SupportedRole | null;
  blockReason: BlockReason | null;
  title: string;
  message: string;
};

export type AuthPhase = "booting" | "unauthenticated" | "authenticating" | "resolvingProfile" | "authorized";

export function getPlatformFamily(platformOs: string = Platform.OS): PlatformFamily {
  return platformOs === "web" ? "web" : "mobile";
}

export function normalizeRole(role?: string | null): SupportedRole | null {
  return normalizeAppRole(role);
}

export function isRoleAllowedOnPlatform(role: SupportedRole, platform: PlatformFamily = getPlatformFamily()) {
  if (role === "admin") return platform === "web";
  if (role === "faculty") return true;
  return platform === "mobile";
}

export function getBlockedAccessCopy(blockReason: BlockReason) {
  if (blockReason === "student-web") {
    return {
      title: "Student Access Is Mobile Only",
      message: "Student access is available only on mobile. Please sign in from the Android or iOS student app.",
    };
  }

  return {
    title: "Admin Access Is Web Only",
    message: "Admin access is available only on web. Please sign in from the BINGO BIT REWARDS web dashboard.",
  };
}

export function getPlatformHint(platform: PlatformFamily) {
  if (platform === "web") {
    return "Web supports admin and faculty access. Student access remains mobile-only.";
  }
  return "Mobile supports student and faculty access.";
}

export function resolveAccessDecision(input: {
  session: { user: { email: string } } | null;
  profile: Profile | null;
  authPhase: AuthPhase;
  maintenanceState: MaintenanceState;
}): AccessDecision {
  const platform = getPlatformFamily();
  const role = normalizeRole(input.profile?.role);

  if (input.authPhase === "booting" || input.authPhase === "authenticating" || input.authPhase === "resolvingProfile") {
    return {
      area: "loading",
      platform,
      role: null,
      blockReason: null,
      title: "Loading",
      message: "Checking your access.",
    };
  }

  if (input.authPhase === "unauthenticated" || !input.session) {
    return {
      area: "auth",
      platform,
      role: null,
      blockReason: null,
      title: "Sign In",
      message: getPlatformHint(platform),
    };
  }

  if (!role) {
    return {
      area: "loading",
      platform,
      role: null,
      blockReason: null,
      title: "Loading",
      message: "Finishing sign in.",
    };
  }

  if (!isRoleAllowedOnPlatform(role, platform)) {
    const blockReason: BlockReason = role === "admin" ? "admin-mobile" : "student-web";
    return {
      area: "blocked",
      platform,
      role,
      blockReason,
      ...getBlockedAccessCopy(blockReason),
    };
  }

  if (role === "student" && input.maintenanceState.active) {
    return {
      area: "maintenance",
      platform,
      role,
      blockReason: null,
      title: "Maintenance Active",
      message: input.maintenanceState.reason || "System maintenance is active. Please try again later.",
    };
  }

  return {
    area: role,
    platform,
    role,
    blockReason: null,
    title: role === "admin" ? "Admin Access" : role === "faculty" ? "Faculty Access" : "Student Access",
    message:
      role === "admin"
        ? "Admin dashboard ready."
        : role === "faculty"
          ? "Faculty dashboard ready."
          : "Student app ready.",
  };
}

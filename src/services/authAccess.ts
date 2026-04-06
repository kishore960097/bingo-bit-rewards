import { fetchApprovedUserByEmail } from "./approvedUsers";
import { getBlockedAccessCopy, getPlatformFamily, isRoleAllowedOnPlatform, type BlockReason, type PlatformFamily, type SupportedRole } from "./accessControl";
import { normalizeEmail, normalizeRole } from "./authHelpers";

export type ApprovedAccessState = {
  emailNormalized: string;
  approved: boolean;
  approvedUser: Awaited<ReturnType<typeof fetchApprovedUserByEmail>>;
  resolvedRole: SupportedRole | null;
  allowedOnPlatform: boolean;
  blockReason: BlockReason | null;
};

export async function resolveApprovedAccessState(
  email: string,
  platform: PlatformFamily = getPlatformFamily()
): Promise<ApprovedAccessState> {
  const emailNormalized = normalizeEmail(email);
  const approvedUser = await fetchApprovedUserByEmail(emailNormalized);
  const resolvedRole = normalizeRole(approvedUser?.role);

  if (!approvedUser || !resolvedRole) {
    return {
      emailNormalized,
      approved: false,
      approvedUser: null,
      resolvedRole: null,
      allowedOnPlatform: false,
      blockReason: null,
    };
  }
  const allowedOnPlatform = isRoleAllowedOnPlatform(resolvedRole, platform);
  const blockReason: BlockReason | null = allowedOnPlatform ? null : resolvedRole === "admin" ? "admin-mobile" : "student-web";

  return {
    emailNormalized,
    approved: true,
    approvedUser,
    resolvedRole,
    allowedOnPlatform,
    blockReason,
  };
}

export function getBlockedMessage(blockReason: BlockReason | null) {
  if (!blockReason) return "";
  return getBlockedAccessCopy(blockReason).message;
}

import { getDashboardPathByRole } from "./roles";

export interface NavbarUser {
  id: string;
  name: string;
  email: string;
  role: string;
  image?: string | null;
}

const VALID_AVATAR_PROTOCOL_RE = /^(https?:\/\/|\/)/i;

/**
 * Returns the existing profile route for roles that have a profile page,
 * or null when no standalone profile route exists for that role.
 */
export function getProfilePathByRole(role?: string | null): string | null {
  switch (role?.toUpperCase()) {
    case "CUSTOMER":
      return "/dashboard/profile";
    case "OPERATOR":
      return "/operator/profile";
    default:
      return null;
  }
}

/**
 * Formats a user role for concise, consistent UI display (e.g. "Customer").
 */
export function formatRoleLabel(role?: string | null): string {
  const normalized = role?.trim().toUpperCase();
  switch (normalized) {
    case "ADMIN":
      return "Admin";
    case "OPERATOR":
      return "Operator";
    case "CUSTOMER":
      return "Customer";
    default:
      return normalized
        ? `${normalized.slice(0, 1)}${normalized.slice(1).toLowerCase()}`
        : "Customer";
  }
}

/**
 * Computes 1-2 uppercase initials from display name, falling back to email
 * or "U" when both are empty.
 */
export function getUserInitials(name?: string | null, email?: string | null): string {
  const trimmedName = (name ?? "").trim();
  if (trimmedName) {
    const parts = trimmedName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return trimmedName.slice(0, 2).toUpperCase();
  }

  const trimmedEmail = (email ?? "").trim();
  if (trimmedEmail) {
    return trimmedEmail[0].toUpperCase();
  }

  return "U";
}

/**
 * Validates avatar URLs cleanly so malformed or unsafe strings fall back to initials.
 */
export function resolveSafeAvatarUrl(image?: string | null): string | null {
  if (typeof image !== "string") return null;
  const trimmed = image.trim();
  if (!trimmed || !VALID_AVATAR_PROTOCOL_RE.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function resolveNavbarNavigation(user: NavbarUser | null): {
  dashboardHref: string;
  profileHref: string | null;
  roleLabel: string;
  initials: string;
  avatarUrl: string | null;
} | null {
  if (!user) return null;

  return {
    dashboardHref: getDashboardPathByRole(user.role),
    profileHref: getProfilePathByRole(user.role),
    roleLabel: formatRoleLabel(user.role),
    initials: getUserInitials(user.name, user.email),
    avatarUrl: resolveSafeAvatarUrl(user.image),
  };
}

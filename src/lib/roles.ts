import type { UserRole } from "@/types/user";

export function getDashboardPathByRole(role?: string | null): string {
  switch (role as UserRole | undefined) {
    case "ADMIN":
      return "/admin/dashboard";
    case "OPERATOR":
      return "/operator/dashboard";
    case "CUSTOMER":
    default:
      return "/dashboard";
  }
}

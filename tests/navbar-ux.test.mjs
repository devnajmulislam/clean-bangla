import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  getPaymentStatusPresentation,
  getRequestStatusPresentation,
} from "../src/lib/customer-dashboard.ts";
import {
  formatRoleLabel,
  getProfilePathByRole,
  getUserInitials,
  resolveNavbarNavigation,
  resolveSafeAvatarUrl,
} from "../src/lib/navbar-user.ts";

test("resolveNavbarNavigation returns role-specific dashboard and profile targets", () => {
  assert.equal(resolveNavbarNavigation(null), null);

  const customerNav = resolveNavbarNavigation({
    id: "u-1",
    name: "Ayesha Rahman",
    email: "ayesha@example.com",
    role: "CUSTOMER",
    image: null,
  });
  assert.deepEqual(customerNav, {
    dashboardHref: "/dashboard",
    profileHref: "/dashboard/profile",
    roleLabel: "Customer",
    initials: "AR",
    avatarUrl: null,
  });

  const operatorNav = resolveNavbarNavigation({
    id: "u-2",
    name: "Kamal Hossain",
    email: "kamal@example.com",
    role: "OPERATOR",
    image: "https://cdn.example.com/kamal.webp",
  });
  assert.deepEqual(operatorNav, {
    dashboardHref: "/operator/dashboard",
    profileHref: "/operator/profile",
    roleLabel: "Operator",
    initials: "KH",
    avatarUrl: "https://cdn.example.com/kamal.webp",
  });

  const adminNav = resolveNavbarNavigation({
    id: "u-3",
    name: "System Administrator",
    email: "admin@example.com",
    role: "ADMIN",
  });
  assert.deepEqual(adminNav, {
    dashboardHref: "/admin/dashboard",
    profileHref: null,
    roleLabel: "Admin",
    initials: "SA",
    avatarUrl: null,
  });
});

test("getProfilePathByRole never returns nonexistent routes", () => {
  assert.equal(getProfilePathByRole("customer"), "/dashboard/profile");
  assert.equal(getProfilePathByRole("operator"), "/operator/profile");
  assert.equal(getProfilePathByRole("ADMIN"), null);
  assert.equal(getProfilePathByRole(undefined), null);
});

test("avatar fallback helpers handle single names, whitespace, emails, and unsafe URLs", () => {
  assert.equal(getUserInitials("Najmul", "n@example.com"), "NA");
  assert.equal(getUserInitials("  ", "najmul@example.com"), "N");
  assert.equal(getUserInitials("", ""), "U");

  assert.equal(formatRoleLabel("customer"), "Customer");
  assert.equal(formatRoleLabel("OPERATOR"), "Operator");
  assert.equal(formatRoleLabel("ADMIN"), "Admin");

  assert.equal(resolveSafeAvatarUrl("javascript:alert(1)"), null);
  assert.equal(resolveSafeAvatarUrl("   "), null);
  assert.equal(resolveSafeAvatarUrl("/avatars/me.png"), "/avatars/me.png");
  assert.equal(
    resolveSafeAvatarUrl(" https://example.com/avatar.jpg "),
    "https://example.com/avatar.jpg",
  );
});

test("dashboard status presentation helpers distinguish pending, scheduled, payment, and completed states", () => {
  const requested = getRequestStatusPresentation("REQUESTED");
  const scheduled = getRequestStatusPresentation("SCHEDULED");
  const awaitingPayment = getRequestStatusPresentation("AWAITING_PAYMENT");
  const completed = getRequestStatusPresentation("COMPLETED");

  assert.equal(requested.label, "Pending");
  assert.equal(scheduled.label, "Scheduled");
  assert.equal(awaitingPayment.label, "Awaiting Payment");
  assert.equal(completed.label, "Completed");
  assert.notEqual(requested.badgeClass, scheduled.badgeClass);
  assert.notEqual(scheduled.badgeClass, awaitingPayment.badgeClass);
  assert.notEqual(awaitingPayment.badgeClass, completed.badgeClass);

  const paid = getPaymentStatusPresentation("PAID");
  const failed = getPaymentStatusPresentation("FAILED");
  assert.equal(paid.label, "Paid");
  assert.equal(failed.label, "Payment Failed");
  assert.notEqual(paid.badgeClass, failed.badgeClass);
});

test("CleanBangla brand SVGs and favicon assets exist cleanly without default favicon conflicts", () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const fullSvg = fs.readFileSync(path.join(rootDir, "public/brand/cleanbangla-logo-full.svg"), "utf8");
  const darkSvg = fs.readFileSync(path.join(rootDir, "public/brand/cleanbangla-logo-full-dark.svg"), "utf8");
  const iconSvg = fs.readFileSync(path.join(rootDir, "public/brand/cleanbangla-logo-icon.svg"), "utf8");
  const appIconSvg = fs.readFileSync(path.join(rootDir, "src/app/icon.svg"), "utf8");

  assert.equal(fullSvg.includes("#016300"), true);
  assert.equal(fullSvg.includes("Clean City"), true);
  assert.equal(darkSvg.includes("Clean City"), true);
  assert.equal(iconSvg.includes("#016300"), true);
  assert.equal(appIconSvg.includes("#016300"), true);
  assert.equal(fs.existsSync(path.join(rootDir, "src/app/apple-icon.png")), true);
  assert.equal(fs.existsSync(path.join(rootDir, "src/app/favicon.ico")), false);
});

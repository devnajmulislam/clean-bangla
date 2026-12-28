"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Menu, X } from "lucide-react";
import { CleanBanglaLogo } from "@/components/brand/CleanBanglaLogo";
import { buttonVariants } from "@/components/ui/button";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { ProfileDropdown } from "@/components/layout/ProfileDropdown";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { authClient } from "@/lib/auth-client";
import { getProfilePathByRole, type NavbarUser } from "@/lib/navbar-user";
import { getDashboardPathByRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

export type { NavbarUser };

interface NavbarProps {
  initialUser: NavbarUser | null;
}

export function Navbar({ initialUser }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: clientSession, isPending } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Prefer server-validated initialUser while client session is pending;
  // once resolved, reflect client session state (e.g. after login/logout).
  const activeUser: NavbarUser | null = isPending
    ? initialUser
    : clientSession?.user
      ? {
          id: clientSession.user.id,
          name: clientSession.user.name,
          email: clientSession.user.email,
          role:
            typeof (clientSession.user as Record<string, unknown>).role ===
            "string"
              ? ((clientSession.user as Record<string, unknown>).role as string)
              : "CUSTOMER",
          image:
            typeof clientSession.user.image === "string"
              ? clientSession.user.image
              : null,
        }
      : null;

  const dashboardHref = getDashboardPathByRole(activeUser?.role);
  const profileHref = getProfilePathByRole(activeUser?.role);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await authClient.signOut();
      setMobileOpen(false);
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/about", label: "About Us" },
    { href: "/services", label: "Services" },
    { href: "/waste-categories", label: "Waste Categories" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        <Link
          href="/"
          aria-label="CleanBangla home"
          className="flex shrink-0 items-center text-foreground"
        >
          <CleanBanglaLogo variant="horizontal" size="sm" decorative />
        </Link>

        {/* Desktop public navigation */}
        <nav className="hidden items-center gap-5 lg:flex xl:gap-6">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap text-sm font-medium transition-colors hover:text-[#016300] dark:hover:text-[#72DF60] ${
                pathname === link.href
                  ? "text-[#016300] dark:text-[#72DF60]"
                  : "text-muted-foreground"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Actions & responsive menu toggle */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {activeUser ? (
            <>
              <NotificationBell userRole={activeUser.role} />
              <Link
                href={dashboardHref}
                className={cn(
                  buttonVariants({
                    variant:
                      pathname === dashboardHref ||
                      pathname.startsWith(`${dashboardHref}/`)
                        ? "secondary"
                        : "ghost",
                    size: "sm",
                  }),
                  "hidden gap-1.5 px-2.5 md:inline-flex",
                )}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
              <div className="md:hidden">
                <ProfileDropdown
                  user={activeUser}
                  profileHref={profileHref}
                  onLogout={handleLogout}
                  loggingOut={loggingOut}
                  compact
                />
              </div>
              <div className="hidden md:block">
                <ProfileDropdown
                  user={activeUser}
                  profileHref={profileHref}
                  onLogout={handleLogout}
                  loggingOut={loggingOut}
                />
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                href="/login"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Login
              </Link>
              <Link
                href="/register"
                className={buttonVariants({
                  size: "sm",
                  className:
                    "bg-[#016300] text-white hover:bg-[#014d00] dark:bg-[#49C843] dark:text-slate-950 dark:hover:bg-[#72DF60]",
                })}
              >
                Register
              </Link>
            </div>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-foreground hover:bg-accent min-[375px]:h-9 min-[375px]:w-9 lg:hidden"
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive mobile & tablet drawer */}
      {mobileOpen && (
        <div className="border-t border-border bg-background px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-3">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`text-sm font-medium transition-colors hover:text-[#016300] dark:hover:text-[#72DF60] ${
                  pathname === link.href
                    ? "text-[#016300] dark:text-[#72DF60]"
                    : "text-foreground"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="border-t border-border pt-3 md:hidden">
              {activeUser ? (
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "w-full justify-start gap-2",
                  })}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "w-full",
                    })}
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className={buttonVariants({
                      size: "sm",
                      className:
                        "w-full bg-[#016300] text-white hover:bg-[#014d00] dark:bg-[#49C843] dark:text-slate-950 dark:hover:bg-[#72DF60]",
                    })}
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

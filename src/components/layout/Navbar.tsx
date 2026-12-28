"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  User as UserIcon,
  X,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { authClient } from "@/lib/auth-client";
import { getDashboardPathByRole } from "@/lib/roles";

export interface NavbarUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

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
        }
      : null;

  const dashboardHref = getDashboardPathByRole(activeUser?.role);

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
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-bold tracking-tight text-foreground"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Leaf className="h-4 w-4" />
          </span>
          <span className="text-lg">CleanBangla</span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-6 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm font-medium transition-colors hover:text-emerald-600 ${
                pathname === link.href
                  ? "text-emerald-600"
                  : "text-muted-foreground"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop auth actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeToggle />
          {activeUser ? (
            <>
              <NotificationBell userRole={activeUser.role} />
              <Link
                href={dashboardHref}
                className={buttonVariants({
                  variant: "ghost",
                  size: "sm",
                  className: "gap-1.5",
                })}
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              {activeUser.role === "CUSTOMER" && (
                <Link
                  href="/dashboard/profile"
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "gap-1.5",
                  })}
                >
                  <UserIcon className="h-4 w-4" />
                  Profile
                </Link>
              )}
              <Badge variant="secondary" className="text-xs">
                {activeUser.name} ({activeUser.role})
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                disabled={loggingOut}
                className="gap-1.5 text-destructive hover:text-destructive"
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? "Logging out..." : "Logout"}
              </Button>
            </>
          ) : (
            <>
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
                  className: "bg-emerald-600 text-white hover:bg-emerald-700",
                })}
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          {activeUser && <NotificationBell userRole={activeUser.role} />}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-accent"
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

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-border bg-background px-4 py-4 md:hidden">
          <div className="flex flex-col space-y-3">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-foreground hover:text-emerald-600"
              >
                {link.label}
              </Link>
            ))}
            <div className="border-t border-border pt-3">
              {activeUser ? (
                <div className="flex flex-col space-y-2">
                  <span className="text-xs text-muted-foreground">
                    Signed in as {activeUser.name} ({activeUser.role})
                  </span>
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
                  {activeUser.role === "CUSTOMER" && (
                    <Link
                      href="/dashboard/profile"
                      onClick={() => setMobileOpen(false)}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "w-full justify-start gap-2",
                      })}
                    >
                      <UserIcon className="h-4 w-4" />
                      Profile
                    </Link>
                  )}
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="w-full justify-start gap-2"
                  >
                    <LogOut className="h-4 w-4" />
                    {loggingOut ? "Logging out..." : "Logout"}
                  </Button>
                </div>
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
                        "w-full bg-emerald-600 text-white hover:bg-emerald-700",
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

"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Menu,
  PlusCircle,
  User as UserIcon,
  X,
} from "lucide-react";
import { CleanBanglaLogo } from "@/components/brand/CleanBanglaLogo";
import { cn } from "@/lib/utils";

const CUSTOMER_LINKS = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/request-pickup",
    label: "Request Pickup",
    icon: PlusCircle,
  },
  {
    href: "/dashboard/requests",
    label: "My Requests",
    icon: ClipboardList,
  },
  {
    href: "/dashboard/payments",
    label: "Payments",
    icon: CreditCard,
  },
  {
    href: "/dashboard/profile",
    label: "Profile",
    icon: UserIcon,
  },
];

export function CustomerSidebar() {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const navId = useId();

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileNavOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileNavOpen]);

  const activeLink =
    CUSTOMER_LINKS.find((item) =>
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname.startsWith(item.href),
    ) ?? CUSTOMER_LINKS[0];

  return (
    <aside className="w-full shrink-0 border-b border-border bg-muted/30 md:w-64 md:border-b-0 md:border-r dark:bg-card/40">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3.5 md:py-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <CleanBanglaLogo variant="icon" size="sm" decorative />
          <div className="min-w-0">
            <span className="block truncate text-sm font-semibold tracking-tight text-foreground sm:text-base">
              Customer Portal
            </span>
            <span className="block truncate text-[11px] text-muted-foreground md:hidden">
              {activeLink.label}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileNavOpen((prev) => !prev)}
          aria-expanded={mobileNavOpen}
          aria-controls={navId}
          aria-label="Toggle dashboard navigation"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 md:hidden"
        >
          {mobileNavOpen ? (
            <>
              <X className="h-3.5 w-3.5" />
              <span>Close</span>
            </>
          ) : (
            <>
              <Menu className="h-3.5 w-3.5" />
              <span>Menu</span>
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            </>
          )}
        </button>
      </div>

      <nav
        id={navId}
        aria-label="Customer dashboard navigation"
        className={cn(
          "flex-col gap-1 p-3",
          mobileNavOpen ? "flex bg-background/95 md:bg-transparent" : "hidden md:flex",
        )}
      >
        {CUSTOMER_LINKS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#016300] text-white shadow-xs dark:bg-[#49C843] dark:text-slate-950"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  LayoutDashboard,
  MapPin,
  Recycle,
  Users,
} from "lucide-react";
import { CleanBanglaLogo } from "@/components/brand/CleanBanglaLogo";

const ADMIN_LINKS = [
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/admin/requests",
    label: "Requests",
    icon: ClipboardList,
  },
  {
    href: "/admin/operators",
    label: "Operators",
    icon: Users,
  },
  {
    href: "/admin/categories",
    label: "Waste Categories",
    icon: Recycle,
  },
  {
    href: "/admin/areas",
    label: "Service Areas",
    icon: MapPin,
  },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full shrink-0 border-b border-border bg-muted/30 md:w-64 md:border-b-0 md:border-r">
      <div className="flex min-w-0 items-center gap-2.5 border-b border-border px-4 py-4">
        <CleanBanglaLogo variant="icon" size="sm" decorative />
        <span className="truncate font-semibold tracking-tight">Admin Console</span>
      </div>
      <nav className="flex gap-1 overflow-x-auto p-3 md:flex-col">
        {ADMIN_LINKS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-[#016300] text-white shadow-xs dark:bg-[#49C843] dark:text-slate-950"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

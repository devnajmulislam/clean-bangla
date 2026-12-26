"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  PlusCircle,
  Recycle,
  User as UserIcon,
} from "lucide-react";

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

  return (
    <aside className="w-full shrink-0 border-b border-border bg-muted/30 md:w-64 md:border-b-0 md:border-r">
      <div className="flex items-center gap-2 border-b border-border px-4 py-4">
        <Recycle className="h-5 w-5 text-emerald-600" />
        <span className="font-semibold tracking-tight">Customer Portal</span>
      </div>
      <nav className="flex gap-1 overflow-x-auto p-3 md:flex-col">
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
              className={`flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-emerald-600 text-white"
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

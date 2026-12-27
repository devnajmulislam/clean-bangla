import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { getDashboardPathByRole } from "@/lib/roles";
import { getServerSessionState } from "@/lib/session";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { session, unavailable } = await getServerSessionState();

  if (unavailable) {
    throw new Error("Authentication service is temporarily unavailable.");
  }

  if (!session?.user) {
    redirect("/login?callbackUrl=/admin/dashboard");
  }

  const role = (session.user as Record<string, unknown>).role;
  const normalizedRole = typeof role === "string" ? role : "CUSTOMER";

  if (normalizedRole !== "ADMIN") {
    redirect(getDashboardPathByRole(normalizedRole));
  }

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <AdminSidebar />
      <main className="flex-1 p-6 sm:p-8">{children}</main>
    </div>
  );
}

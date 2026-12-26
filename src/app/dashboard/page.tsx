import type { Metadata } from "next";
import { CustomerDashboardClient } from "@/components/customer/CustomerDashboardClient";
import { getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Customer Dashboard",
};

export default async function CustomerDashboardPage() {
  const session = await getServerSession();
  return (
    <CustomerDashboardClient customerName={session?.user?.name ?? "Customer"} />
  );
}

import type { Metadata } from "next";
import { AdminRequestsListClient } from "@/components/admin/AdminRequestsListClient";

export const metadata: Metadata = {
  title: "Collection Requests",
};

export default function AdminRequestsPage() {
  return <AdminRequestsListClient />;
}

import type { Metadata } from "next";
import { AdminRequestDetailsClient } from "@/components/admin/AdminRequestDetailsClient";

export const metadata: Metadata = {
  title: "Request Details",
};

export default async function AdminRequestDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminRequestDetailsClient requestId={id} />;
}

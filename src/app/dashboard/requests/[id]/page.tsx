import type { Metadata } from "next";
import { RequestDetailsClient } from "@/components/customer/RequestDetailsClient";

export const metadata: Metadata = {
  title: "Request Details",
};

export default async function RequestDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RequestDetailsClient requestId={id} />;
}

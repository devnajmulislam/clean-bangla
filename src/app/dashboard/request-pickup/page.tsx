import type { Metadata } from "next";
import { RequestPickupForm } from "@/components/customer/RequestPickupForm";

export const metadata: Metadata = {
  title: "Request Pickup",
};

export default function RequestPickupPage() {
  return <RequestPickupForm />;
}

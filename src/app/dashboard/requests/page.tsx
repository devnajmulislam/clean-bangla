import type { Metadata } from "next";
import { MyRequestsClient } from "@/components/customer/MyRequestsClient";

export const metadata: Metadata = {
  title: "My Requests",
};

export default function MyRequestsPage() {
  return <MyRequestsClient />;
}

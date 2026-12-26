import type { Metadata } from "next";
import { MyPaymentsClient } from "@/components/customer/MyPaymentsClient";

export const metadata: Metadata = {
  title: "Payment History",
};

export default function MyPaymentsPage() {
  return <MyPaymentsClient />;
}

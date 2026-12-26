import type { Metadata } from "next";
import { OperatorRecyclingClient } from "@/components/operator/OperatorRecyclingClient";

export const metadata: Metadata = {
  title: "Waste Sorting & Recycling",
};

export default function OperatorRecyclingPage() {
  return <OperatorRecyclingClient />;
}

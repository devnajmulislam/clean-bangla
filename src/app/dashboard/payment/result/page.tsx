import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentResultClient } from "@/components/customer/PaymentResultClient";

export const metadata: Metadata = {
  title: "Payment Result",
};

export default function PaymentResultPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted-foreground">
          Loading payment result...
        </div>
      }
    >
      <PaymentResultClient />
    </Suspense>
  );
}

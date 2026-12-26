"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getMyPaymentByTransactionId } from "@/services/payment.service";
import type { PaymentRecord } from "@/types/payment";

export function PaymentResultClient() {
  const searchParams = useSearchParams();
  const queryStatus = searchParams.get("status");
  const tranId = searchParams.get("tran_id");
  const queryRequestId = searchParams.get("requestId");

  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(tranId));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!tranId) return;
    let active = true;

    async function verifyFromBackend() {
      try {
        const record = await getMyPaymentByTransactionId(tranId!);
        if (active) setPayment(record);
      } catch (err) {
        if (active) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Unable to verify payment status.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    verifyFromBackend();
    return () => {
      active = false;
    };
  }, [tranId]);

  if (isLoading) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardContent className="flex items-center justify-center py-12 text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Verifying payment status with server...
        </CardContent>
      </Card>
    );
  }

  // Always trust backend PaymentRecord status over URL query parameter
  const effectiveStatus = payment?.status ?? queryStatus?.toUpperCase() ?? "FAILED";
  const targetRequestId = payment?.requestId ?? queryRequestId;

  const isPaid = effectiveStatus === "PAID";
  const isCancelled = effectiveStatus === "CANCELLED";
  const isPending = effectiveStatus === "PENDING";

  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <div className="flex items-center gap-2">
          {isPaid ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          ) : isPending ? (
            <Clock className="h-6 w-6 text-amber-600" />
          ) : isCancelled ? (
            <AlertCircle className="h-6 w-6 text-amber-600" />
          ) : (
            <XCircle className="h-6 w-6 text-destructive" />
          )}
          <CardTitle>
            {isPaid
              ? "Payment Verified"
              : isPending
                ? "Payment Pending"
                : isCancelled
                  ? "Payment Cancelled"
                  : "Payment Failed"}
          </CardTitle>
        </div>
        <CardDescription>
          {isPaid
            ? "Your payment has been verified by our server and your pickup request is marked PAID."
            : isPending
              ? "Your payment is still awaiting confirmation from the gateway."
              : isCancelled
                ? "You cancelled the payment session. You can retry anytime from your request details."
                : "The payment could not be verified. No charges were applied; you may retry."}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 text-sm">
        {errorMessage && (
          <p className="text-xs text-destructive">{errorMessage}</p>
        )}

        {payment && (
          <div className="space-y-2 rounded-md border border-border bg-muted/30 p-4">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Transaction ID</span>
              <span className="font-mono text-xs font-medium">
                {payment.transactionId}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Request Number</span>
              <span className="font-mono font-medium">
                {payment.requestNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-semibold">
                ৳{payment.amount.toFixed(2)} {payment.currency}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Verified Status</span>
              <Badge variant={isPaid ? "default" : "secondary"}>
                {payment.status}
              </Badge>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap gap-3">
        {targetRequestId && (
          <Link href={`/dashboard/requests/${targetRequestId}`}>
            <Button className="bg-emerald-600 text-white hover:bg-emerald-700">
              Back to Request
            </Button>
          </Link>
        )}
        <Link href="/dashboard/payments">
          <Button variant="outline">Payment History</Button>
        </Link>
      </CardFooter>
    </Card>
  );
}

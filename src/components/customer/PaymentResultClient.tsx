"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  RefreshCw,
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
import {
  derivePaymentResultState,
  getPaymentResultDisplayCopy,
} from "@/lib/payment-result";
import { getMyPaymentByTransactionId } from "@/services/payment.service";
import type { PaymentRecord } from "@/types/payment";

const MAX_PENDING_POLLS = 6;
const PENDING_POLL_INTERVAL_MS = 4000;

export function PaymentResultClient() {
  const searchParams = useSearchParams();
  const queryStatus = searchParams.get("status");
  const tranId = searchParams.get("tran_id");
  const queryRequestId = searchParams.get("requestId");

  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(tranId));
  const [isRetrying, setIsRetrying] = useState(false);
  const [lookupFailed, setLookupFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pollCount, setPollCount] = useState(0);

  const loadPaymentStatus = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!tranId) return;

      if (!options?.silent) {
        setIsRetrying(true);
      }

      try {
        const record = await getMyPaymentByTransactionId(tranId);
        setPayment(record);
        setLookupFailed(false);
        setErrorMessage(null);
      } catch (err) {
        setLookupFailed(true);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to verify payment status right now.",
        );
      } finally {
        setIsLoading(false);
        if (!options?.silent) {
          setIsRetrying(false);
        }
      }
    },
    [tranId],
  );

  useEffect(() => {
    if (!tranId) return;
    let active = true;

    async function initialLookup() {
      try {
        const record = await getMyPaymentByTransactionId(tranId!);
        if (active) {
          setPayment(record);
          setLookupFailed(false);
          setErrorMessage(null);
        }
      } catch (err) {
        if (active) {
          setLookupFailed(true);
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Unable to verify payment status right now.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void initialLookup();
    return () => {
      active = false;
    };
  }, [tranId]);

  const uiState = derivePaymentResultState({
    payment,
    lookupFailed,
    hasTranId: Boolean(tranId),
    queryStatus,
  });

  useEffect(() => {
    if (!tranId || isLoading || uiState !== "PENDING") return;
    if (pollCount >= MAX_PENDING_POLLS) return;

    const timer = window.setTimeout(() => {
      setPollCount((c) => c + 1);
      void loadPaymentStatus({ silent: true });
    }, PENDING_POLL_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [tranId, isLoading, uiState, pollCount, loadPaymentStatus]);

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

  const copy = getPaymentResultDisplayCopy(uiState, Boolean(payment));
  const targetRequestId = payment?.requestId ?? queryRequestId;
  const isPollingActive =
    Boolean(tranId) && uiState === "PENDING" && pollCount < MAX_PENDING_POLLS;

  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <div className="flex items-center gap-2">
          {uiState === "PAID" ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          ) : uiState === "PENDING" ? (
            <Clock className="h-6 w-6 text-amber-600" />
          ) : uiState === "CANCELLED" ? (
            <AlertCircle className="h-6 w-6 text-amber-600" />
          ) : uiState === "UNVERIFIED" ? (
            <HelpCircle className="h-6 w-6 text-amber-600" />
          ) : (
            <XCircle className="h-6 w-6 text-destructive" />
          )}
          <CardTitle>{copy.title}</CardTitle>
        </div>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 text-sm">
        {errorMessage && (
          <p className="text-xs text-destructive">{errorMessage}</p>
        )}

        {isPollingActive && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Checking automatically ({pollCount + 1}/{MAX_PENDING_POLLS})...
          </p>
        )}

        {payment ? (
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
              <Badge variant={uiState === "PAID" ? "default" : "secondary"}>
                {copy.badgeLabel}
              </Badge>
            </div>
          </div>
        ) : (
          tranId && (
            <div className="flex justify-between rounded-md border border-border bg-muted/30 p-4">
              <span className="text-muted-foreground">Transaction Reference</span>
              <span className="font-mono text-xs font-medium">{tranId}</span>
            </div>
          )
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap gap-3">
        {tranId && uiState !== "PAID" && (
          <Button
            type="button"
            variant="outline"
            disabled={isRetrying}
            onClick={() => {
              setPollCount(0);
              void loadPaymentStatus();
            }}
            className="gap-1.5"
          >
            {isRetrying ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Retry Verification
          </Button>
        )}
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

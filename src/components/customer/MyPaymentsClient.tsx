"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CreditCard,
  Eye,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { PaginationControls } from "@/components/common/PaginationControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import {
  applyMyPaymentsFilterChange,
  buildMyPaymentsQuery,
  createPaymentDetailsModalController,
  CUSTOMER_PAYMENT_RECORD_STATUS_OPTIONS,
  INITIAL_MY_PAYMENTS_FILTERS,
  resolvePaymentDisplayInfo,
} from "@/lib/customer-payments";
import {
  getMyPaymentByTransactionId,
  listMyPayments,
} from "@/services/payment.service";
import type { PaymentRecord, PaymentRecordStatus } from "@/types/payment";

function getStatusBadgeProps(status: PaymentRecordStatus) {
  if (status === "PAID") {
    return {
      variant: "default" as const,
      className: "bg-emerald-600 text-white hover:bg-emerald-600",
    };
  }
  if (status === "FAILED" || status === "CANCELLED") {
    return {
      variant: "destructive" as const,
      className: "",
    };
  }
  return {
    variant: "secondary" as const,
    className: "",
  };
}

export function MyPaymentsClient() {
  const [filters, setFilters] = useState(INITIAL_MY_PAYMENTS_FILTERS);

  const {
    items: payments,
    meta,
    isLoading,
    errorMessage,
    refresh,
  } = usePaginatedList({
    query: buildMyPaymentsQuery(filters, 10),
    fetcher: listMyPayments,
    fallbackError: "Failed to load payment history.",
  });

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(
    null,
  );
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const modalControllerRef = useRef<ReturnType<
    typeof createPaymentDetailsModalController
  > | null>(null);

  useEffect(() => {
    const controller = createPaymentDetailsModalController(
      getMyPaymentByTransactionId,
      {
        onOpenChange: setDetailsOpen,
        onLoadingChange: setIsLoadingDetails,
        onErrorChange: setDetailsError,
        onPaymentChange: setSelectedPayment,
      },
    );
    modalControllerRef.current = controller;

    return () => {
      controller.close();
      modalControllerRef.current = null;
    };
  }, []);

  const selectedView = selectedPayment
    ? resolvePaymentDisplayInfo(selectedPayment)
    : null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Payment History</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View all your SSLCOMMERZ payment transactions for waste collections.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {CUSTOMER_PAYMENT_RECORD_STATUS_OPTIONS.map((f) => (
          <Button
            key={f.value}
            type="button"
            size="sm"
            variant={filters.status === f.value ? "default" : "outline"}
            onClick={() =>
              setFilters((prev) =>
                applyMyPaymentsFilterChange(prev, {
                  status: f.value as "ALL" | PaymentRecordStatus,
                }),
              )
            }
            className={
              filters.status === f.value
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : ""
            }
          >
            {f.label}
          </Button>
        ))}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refresh}
            disabled={isLoading}
            className="w-fit shrink-0 gap-1.5 border-destructive/40 bg-background text-foreground hover:bg-muted"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </Button>
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading payment history...
            </div>
          ) : payments.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No payment transactions found.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {payments.map((p) => {
                const display = resolvePaymentDisplayInfo(p);
                const badgeProps = getStatusBadgeProps(p.status);

                return (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CreditCard className="h-4 w-4 text-emerald-600" />
                        <span className="font-mono text-sm font-semibold">
                          {p.transactionId}
                        </span>
                        <Badge
                          variant={badgeProps.variant}
                          className={badgeProps.className}
                        >
                          {p.status}
                        </Badge>
                      </div>
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          Request:{" "}
                          <Link
                            href={`/dashboard/requests/${p.requestId}`}
                            className="font-mono font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                          >
                            {p.requestNumber}
                          </Link>
                        </span>
                        <span>·</span>
                        <span>
                          {display.paidAtText
                            ? `Paid: ${display.paidAtText}`
                            : `Created: ${display.createdAtText}`}
                        </span>
                      </p>
                      {(display.paymentMethod || display.cardType) && (
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          {display.paymentMethod && (
                            <span>Method: {display.paymentMethod}</span>
                          )}
                          {display.paymentMethod && display.cardType && (
                            <span>·</span>
                          )}
                          {display.cardType && (
                            <span>Card / Channel: {display.cardType}</span>
                          )}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                          {display.amountText}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {display.gateway}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          void modalControllerRef.current?.openWithRecord(p);
                        }}
                        className="shrink-0 gap-1.5"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <PaginationControls
        meta={meta}
        page={filters.page}
        disabled={isLoading}
        onPageChange={(nextPage) =>
          setFilters((prev) => ({ ...prev, page: nextPage }))
        }
      />

      {/* Payment Details Modal */}
      <Dialog
        open={detailsOpen}
        onOpenChange={(open) => {
          if (!open) {
            modalControllerRef.current?.close();
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Payment Transaction Details</DialogTitle>
            <DialogDescription>
              Verified transaction summary for your collection payment.
            </DialogDescription>
          </DialogHeader>

          {detailsError && (
            <div
              role="alert"
              className="flex flex-col gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{detailsError}</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isLoadingDetails || !selectedPayment}
                onClick={() => {
                  void modalControllerRef.current?.retry(selectedPayment);
                }}
                className="w-fit shrink-0 gap-1.5 border-destructive/40 bg-background text-foreground hover:bg-muted"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          )}

          {isLoadingDetails && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Refreshing transaction details from server...
            </div>
          )}

          {selectedPayment && selectedView && (
            <div className="divide-y divide-border rounded-md border border-border text-sm">
              <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                <span className="text-muted-foreground">Transaction ID</span>
                <span className="font-mono text-xs font-semibold">
                  {selectedPayment.transactionId}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                <span className="text-muted-foreground">Status</span>
                <Badge
                  variant={getStatusBadgeProps(selectedPayment.status).variant}
                  className={
                    getStatusBadgeProps(selectedPayment.status).className
                  }
                >
                  {selectedPayment.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {selectedView.amountText}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                <span className="text-muted-foreground">Request</span>
                <Link
                  href={`/dashboard/requests/${selectedPayment.requestId}`}
                  onClick={() => modalControllerRef.current?.close()}
                  className="font-mono font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  {selectedPayment.requestNumber}
                </Link>
              </div>
              <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                <span className="text-muted-foreground">Gateway</span>
                <span className="font-medium">{selectedView.gateway}</span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                <span className="text-muted-foreground">Payment Method</span>
                <span className="font-medium">
                  {selectedView.paymentMethod ?? "Not recorded"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                <span className="text-muted-foreground">Card / Channel</span>
                <span className="font-medium">
                  {selectedView.cardType ?? "Not recorded"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                <span className="text-muted-foreground">Bank Reference</span>
                <span className="font-mono text-xs">
                  {selectedView.bankTranId ?? "Not recorded"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                <span className="text-muted-foreground">Paid Date</span>
                <span>
                  {selectedView.paidAtText ??
                    (selectedPayment.status === "PAID"
                      ? "Not recorded"
                      : "Not paid yet")}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                <span className="text-muted-foreground">Created</span>
                <span className="text-xs text-muted-foreground">
                  {selectedView.createdAtText}
                </span>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => modalControllerRef.current?.close()}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

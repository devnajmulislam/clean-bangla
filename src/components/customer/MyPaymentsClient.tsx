"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CreditCard, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listMyPayments } from "@/services/payment.service";
import type { PaymentRecord, PaymentRecordStatus } from "@/types/payment";
import type { PaginationMeta } from "@/types/wasteCategory";

const STATUS_FILTERS: Array<{
  value: "ALL" | PaymentRecordStatus;
  label: string;
}> = [
  { value: "ALL", label: "All" },
  { value: "PAID", label: "Paid" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function MyPaymentsClient() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | PaymentRecordStatus
  >("ALL");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadPayments() {
      try {
        const res = await listMyPayments({
          status: statusFilter === "ALL" ? undefined : statusFilter,
          page,
          limit: 10,
        });
        if (!active) return;
        setPayments(res.data);
        setMeta(res.meta);
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Failed to load payment history.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadPayments();
    return () => {
      active = false;
    };
  }, [statusFilter, page]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Payment History</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View all your SSLCOMMERZ payment transactions for waste collections.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => (
          <Button
            key={f.value}
            type="button"
            size="sm"
            variant={statusFilter === f.value ? "default" : "outline"}
            onClick={() => {
              setPage(1);
              setStatusFilter(f.value);
            }}
            className={
              statusFilter === f.value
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
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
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
              {payments.map((p) => (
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
                        variant={
                          p.status === "PAID"
                            ? "default"
                            : p.status === "FAILED" || p.status === "CANCELLED"
                              ? "destructive"
                              : "secondary"
                        }
                        className={
                          p.status === "PAID"
                            ? "bg-emerald-600 text-white hover:bg-emerald-600"
                            : ""
                        }
                      >
                        {p.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Request:{" "}
                      <Link
                        href={`/dashboard/requests/${p.requestId}`}
                        className="font-mono font-medium text-emerald-600 hover:underline"
                      >
                        {p.requestNumber}
                      </Link>{" "}
                      · {new Date(p.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      ৳{p.amount.toFixed(2)} {p.currency}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {p.gateway}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border pt-4 text-sm">
          <span className="text-muted-foreground">
            Page {meta.page} of {meta.totalPages} ({meta.total} total)
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

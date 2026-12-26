"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Calendar, Loader2, Search, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { listAdminRequests } from "@/services/adminRequest.service";
import type { AdminCollectionRequest } from "@/types/adminRequest";
import type { PaymentStatus, RequestStatus } from "@/types/collectionRequest";
import type { PaginationMeta } from "@/types/wasteCategory";

const REQUEST_STATUS_OPTIONS: Array<"ALL" | RequestStatus> = [
  "ALL",
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "CANCELLED",
];

const PAYMENT_STATUS_OPTIONS: Array<"ALL" | PaymentStatus> = [
  "ALL",
  "UNPAID",
  "PENDING",
  "PAID",
  "FAILED",
];

export function AdminRequestsListClient() {
  const [requests, setRequests] = useState<AdminCollectionRequest[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [requestStatus, setRequestStatus] = useState<"ALL" | RequestStatus>(
    "ALL",
  );
  const [paymentStatus, setPaymentStatus] = useState<"ALL" | PaymentStatus>(
    "ALL",
  );
  const [sortBy, setSortBy] = useState<"createdAt" | "preferredPickupDate">(
    "createdAt",
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchRequests() {
      try {
        const res = await listAdminRequests({
          search: search.trim() || undefined,
          requestStatus: requestStatus === "ALL" ? undefined : requestStatus,
          paymentStatus: paymentStatus === "ALL" ? undefined : paymentStatus,
          sortBy,
          sortOrder,
          page,
          limit: 10,
        });
        if (!active) return;
        setRequests(res.data);
        setMeta(res.meta);
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load requests.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    fetchRequests();
    return () => {
      active = false;
    };
  }, [search, requestStatus, paymentStatus, sortBy, sortOrder, page]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Collection Requests
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review, approve, reject, and assign operators to customer pickup
          requests.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by request number..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="pl-9"
          />
        </div>

        <select
          value={requestStatus}
          onChange={(e) => {
            setPage(1);
            setRequestStatus(e.target.value as "ALL" | RequestStatus);
          }}
          aria-label="Filter by request status"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          {REQUEST_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st === "ALL" ? "All Request Statuses" : st}
            </option>
          ))}
        </select>

        <select
          value={paymentStatus}
          onChange={(e) => {
            setPage(1);
            setPaymentStatus(e.target.value as "ALL" | PaymentStatus);
          }}
          aria-label="Filter by payment status"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          {PAYMENT_STATUS_OPTIONS.map((ps) => (
            <option key={ps} value={ps}>
              {ps === "ALL" ? "All Payment Statuses" : ps}
            </option>
          ))}
        </select>

        <select
          value={`${sortBy}:${sortOrder}`}
          onChange={(e) => {
            const [sb, so] = e.target.value.split(":") as [
              "createdAt" | "preferredPickupDate",
              "asc" | "desc",
            ];
            setSortBy(sb);
            setSortOrder(so);
          }}
          aria-label="Sort requests"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="createdAt:desc">Newest Submitted</option>
          <option value="createdAt:asc">Oldest Submitted</option>
          <option value="preferredPickupDate:asc">Earliest Pickup</option>
          <option value="preferredPickupDate:desc">Latest Pickup</option>
        </select>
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
              Loading collection requests...
            </div>
          ) : requests.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No collection requests found.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-4 p-4 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold">
                        {req.requestNumber}
                      </span>
                      <Badge variant="secondary">{req.requestStatus}</Badge>
                      <Badge variant="outline">{req.paymentStatus}</Badge>
                    </div>
                    <p className="text-sm text-foreground">
                      Customer:{" "}
                      <span className="font-medium">
                        {req.customer?.name ?? "Unknown"}
                      </span>{" "}
                      <span className="text-xs text-muted-foreground">
                        ({req.customer?.email ?? "—"})
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Pickup:{" "}
                        {new Date(req.preferredPickupDate).toLocaleDateString()}{" "}
                        ({req.preferredPickupTime})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="h-3.5 w-3.5" />
                        Operator:{" "}
                        {req.assignedOperator
                          ? req.assignedOperator.name
                          : "Unassigned"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        ৳{req.estimatedTotalFee.toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {req.estimatedTotalWeight} kg est.
                      </p>
                    </div>
                    <Link href={`/admin/requests/${req.id}`}>
                      <Button variant="outline" size="sm">
                        Details
                      </Button>
                    </Link>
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

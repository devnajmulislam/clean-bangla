"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Calendar, Loader2, MapPin, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { listOperatorRequests } from "@/services/operatorRequest.service";
import type { RequestStatus } from "@/types/collectionRequest";
import type { OperatorCollectionRequest } from "@/types/operatorRequest";
import type { PaginationMeta } from "@/types/wasteCategory";

const STATUS_OPTIONS: Array<"ALL" | RequestStatus> = [
  "ALL",
  "APPROVED",
  "SCHEDULED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
];

export function OperatorRequestsListClient() {
  const [requests, setRequests] = useState<OperatorCollectionRequest[]>([]);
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
  const [sortBy, setSortBy] = useState<"createdAt" | "preferredPickupDate">(
    "preferredPickupDate",
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchRequests() {
      try {
        const res = await listOperatorRequests({
          search: search.trim() || undefined,
          requestStatus: requestStatus === "ALL" ? undefined : requestStatus,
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
          err instanceof Error
            ? err.message
            : "Failed to load assigned requests.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    fetchRequests();
    return () => {
      active = false;
    };
  }, [search, requestStatus, sortBy, sortOrder, page]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          My Assigned Requests
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Schedule pickups and record actual collected weights for your
          assigned requests.
        </p>
      </div>

      {/* Search, Filter, Sort */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st === "ALL" ? "All Statuses" : st}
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
          <option value="preferredPickupDate:asc">Earliest Pickup</option>
          <option value="preferredPickupDate:desc">Latest Pickup</option>
          <option value="createdAt:desc">Newest Assigned</option>
          <option value="createdAt:asc">Oldest Assigned</option>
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
              Loading assigned requests...
            </div>
          ) : requests.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No assigned collection requests found.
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
                    <p className="text-sm font-medium text-foreground">
                      Customer: {req.customer?.name ?? "Customer"}
                      {req.customer?.phone ? ` (${req.customer.phone})` : ""}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {req.pickupAddress.addressDetails},{" "}
                        {req.pickupAddress.serviceAreaName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(req.preferredPickupDate).toLocaleDateString()}{" "}
                        ({req.preferredPickupTime})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        ৳
                        {(req.finalTotalFee ?? req.estimatedTotalFee).toFixed(
                          2,
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {req.actualTotalWeight ?? req.estimatedTotalWeight} kg{" "}
                        {req.actualTotalWeight !== null ? "actual" : "est."}
                      </p>
                    </div>
                    <Link href={`/operator/requests/${req.id}`}>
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

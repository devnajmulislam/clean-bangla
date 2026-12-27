"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  Loader2,
  PlusCircle,
  RefreshCw,
  Search,
} from "lucide-react";
import { PaginationControls } from "@/components/common/PaginationControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import {
  applyCustomerRequestsFilterChange,
  buildCustomerRequestsQuery,
  CUSTOMER_PAYMENT_STATUS_OPTIONS,
  CUSTOMER_REQUEST_STATUS_OPTIONS,
  INITIAL_CUSTOMER_REQUESTS_FILTERS,
  resolveCustomerRequestRowPricing,
} from "@/lib/customer-requests-list";
import { listMyRequests } from "@/services/collectionRequest.service";
import type { PaymentStatus, RequestStatus } from "@/types/collectionRequest";

export function MyRequestsClient() {
  const [filters, setFilters] = useState(INITIAL_CUSTOMER_REQUESTS_FILTERS);

  const {
    items: requests,
    meta,
    isLoading,
    errorMessage,
    refresh,
  } = usePaginatedList({
    query: buildCustomerRequestsQuery(filters, 10),
    fetcher: listMyRequests,
    fallbackError: "Failed to load requests.",
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Requests</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View and track all of your waste collection requests.
          </p>
        </div>
        <Link href="/dashboard/request-pickup">
          <Button className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700">
            <PlusCircle className="h-4 w-4" />
            New Pickup Request
          </Button>
        </Link>
      </div>

      {/* Search, Payment Filter, Sort */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by request number (e.g. WST-...)..."
            value={filters.search}
            onChange={(e) =>
              setFilters((prev) =>
                applyCustomerRequestsFilterChange(prev, {
                  search: e.target.value,
                }),
              )
            }
            className="pl-9"
            aria-label="Search requests by request number"
          />
        </div>

        <select
          value={filters.paymentStatus}
          onChange={(e) =>
            setFilters((prev) =>
              applyCustomerRequestsFilterChange(prev, {
                paymentStatus: e.target.value as "ALL" | PaymentStatus,
              }),
            )
          }
          aria-label="Filter by payment status"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          {CUSTOMER_PAYMENT_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={`${filters.sortBy}:${filters.sortOrder}`}
          onChange={(e) => {
            const [sortBy, sortOrder] = e.target.value.split(":") as [
              "createdAt" | "preferredPickupDate" | "estimatedTotalFee",
              "asc" | "desc",
            ];
            setFilters((prev) =>
              applyCustomerRequestsFilterChange(prev, { sortBy, sortOrder }),
            );
          }}
          aria-label="Sort requests"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          <option value="createdAt:desc">Newest First</option>
          <option value="createdAt:asc">Oldest First</option>
          <option value="preferredPickupDate:asc">Earliest Pickup Date</option>
          <option value="preferredPickupDate:desc">Latest Pickup Date</option>
          <option value="estimatedTotalFee:desc">Highest Est. Fee</option>
          <option value="estimatedTotalFee:asc">Lowest Est. Fee</option>
        </select>
      </div>

      {/* Request Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CUSTOMER_REQUEST_STATUS_OPTIONS.map((f) => (
          <Button
            key={f.value}
            type="button"
            size="sm"
            variant={filters.requestStatus === f.value ? "default" : "outline"}
            onClick={() =>
              setFilters((prev) =>
                applyCustomerRequestsFilterChange(prev, {
                  requestStatus: f.value as "ALL" | RequestStatus,
                }),
              )
            }
            className={
              filters.requestStatus === f.value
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
              Loading your requests...
            </div>
          ) : requests.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No collection requests found.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {requests.map((req) => {
                const pricing = resolveCustomerRequestRowPricing(req);
                return (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold">
                          {req.requestNumber}
                        </span>
                        <Badge variant="secondary">{req.requestStatus}</Badge>
                        <Badge variant="outline">{req.paymentStatus}</Badge>
                      </div>
                      <p className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span>
                          Submitted:{" "}
                          {new Date(req.createdAt).toLocaleDateString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          Pickup:{" "}
                          {new Date(
                            req.preferredPickupDate,
                          ).toLocaleDateString()}{" "}
                          ({req.preferredPickupTime})
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                          {pricing.feeText}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {pricing.feeLabel} · {pricing.weightText}
                        </p>
                        {pricing.estimatedBaselineText && (
                          <p className="text-xs text-muted-foreground">
                            {pricing.estimatedBaselineText}
                          </p>
                        )}
                      </div>
                      <Link href={`/dashboard/requests/${req.id}`}>
                        <Button variant="outline" size="sm">
                          Details
                        </Button>
                      </Link>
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
    </div>
  );
}

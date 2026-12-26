"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Calendar, Loader2, PlusCircle, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { listMyRequests } from "@/services/collectionRequest.service";
import type {
  CollectionRequest,
  RequestStatus,
} from "@/types/collectionRequest";
import type { PaginationMeta } from "@/types/wasteCategory";

const STATUS_FILTERS: Array<{ value: "ALL" | RequestStatus; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "REQUESTED", label: "Requested" },
  { value: "APPROVED", label: "Approved" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function MyRequestsClient() {
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | RequestStatus>(
    "ALL",
  );
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchRequests() {
      try {
        const res = await listMyRequests({
          search: search.trim() || undefined,
          requestStatus: statusFilter === "ALL" ? undefined : statusFilter,
          sortBy: "createdAt",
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
  }, [search, statusFilter, sortOrder, page]);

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

      {/* Search, Filter, Sort */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by request number (e.g. WST-...)..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="pl-9"
          />
        </div>
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as "asc" | "desc")}
          aria-label="Sort by date"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="desc">Newest First</option>
          <option value="asc">Oldest First</option>
        </select>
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
              Loading your requests...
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
                        {new Date(req.preferredPickupDate).toLocaleDateString()}{" "}
                        ({req.preferredPickupTime})
                      </span>
                    </p>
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
                    <Link href={`/dashboard/requests/${req.id}`}>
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

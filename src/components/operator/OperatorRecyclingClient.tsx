"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Recycle,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  listOperatorRequests,
  processOperatorRecycling,
} from "@/services/operatorRequest.service";
import type { OperatorCollectionRequest } from "@/types/operatorRequest";

interface CategoryFormState {
  recyclableWeight: string;
  nonRecyclableWeight: string;
  recyclingCenter: string;
  processingNotes: string;
}

export function OperatorRecyclingClient() {
  const [requests, setRequests] = useState<OperatorCollectionRequest[]>([]);
  const [forms, setForms] = useState<Record<string, CategoryFormState>>({});
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const reload = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    listOperatorRequests({
      requestStatus: "PAID",
      paymentStatus: "PAID",
      page: 1,
      limit: 50,
    })
      .then((res) => {
        if (!active) return;
        setRequests(res.data);
        setForms((prev) => {
          const next = { ...prev };
          for (const req of res.data) {
            for (const item of req.wasteItems) {
              const key = `${req.id}:${item.categoryId}`;
              if (!next[key]) {
                next[key] = {
                  recyclableWeight:
                    item.recyclableWeight !== null
                      ? String(item.recyclableWeight)
                      : String(item.actualWeight ?? 0),
                  nonRecyclableWeight:
                    item.nonRecyclableWeight !== null
                      ? String(item.nonRecyclableWeight)
                      : "0",
                  recyclingCenter: item.recyclingCenter ?? "",
                  processingNotes: item.processingNotes ?? "",
                };
              }
            }
          }
          return next;
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Failed to load paid requests ready for recycling.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshTick]);

  const updateField = (
    key: string,
    field: keyof CategoryFormState,
    value: string,
  ) => {
    setForms((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] ?? {
          recyclableWeight: "0",
          nonRecyclableWeight: "0",
          recyclingCenter: "",
          processingNotes: "",
        }),
        [field]: value,
      },
    }));
  };

  const handleProcess = async (
    request: OperatorCollectionRequest,
    categoryId: string,
    actualWeight: number,
  ) => {
    const key = `${request.id}:${categoryId}`;
    const form = forms[key];
    if (!form) return;

    const recyclable = Number(form.recyclableWeight);
    const nonRecyclable = Number(form.nonRecyclableWeight);

    if (
      Number.isNaN(recyclable) ||
      Number.isNaN(nonRecyclable) ||
      recyclable < 0 ||
      nonRecyclable < 0
    ) {
      setErrorMessage(
        "Recyclable and non-recyclable weights must be valid non-negative numbers.",
      );
      return;
    }

    if (Math.abs(recyclable + nonRecyclable - actualWeight) > 0.01) {
      setErrorMessage(
        `Recyclable (${recyclable} kg) + Non-Recyclable (${nonRecyclable} kg) must equal Actual Collected Weight (${actualWeight} kg).`,
      );
      return;
    }

    setSubmittingKey(key);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updated = await processOperatorRecycling(request.id, {
        wasteItems: [
          {
            categoryId,
            recyclableWeight: recyclable,
            nonRecyclableWeight: nonRecyclable,
            ...(form.recyclingCenter.trim()
              ? { recyclingCenter: form.recyclingCenter.trim() }
              : {}),
            ...(form.processingNotes.trim()
              ? { processingNotes: form.processingNotes.trim() }
              : {}),
          },
        ],
      });

      setRequests((prev) =>
        updated.requestStatus === "COMPLETED"
          ? prev.filter((r) => r.id !== updated.id)
          : prev.map((r) => (r.id === updated.id ? updated : r)),
      );

      setSuccessMessage(
        updated.requestStatus === "COMPLETED"
          ? `All categories processed! Request ${updated.requestNumber} is now COMPLETED.`
          : `Recycling record saved for ${updated.requestNumber}.`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Failed to save recycling processing record.",
      );
    } finally {
      setSubmittingKey(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Waste Sorting &amp; Recycling
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Record recyclable and non-recyclable weights for paid requests
            assigned to you.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={reload} disabled={isLoading}>
          <RefreshCw className="mr-1.5 h-4 w-4" />
          Refresh
        </Button>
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

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-600/30 bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center rounded-xl border bg-white py-16 text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading paid requests ready for recycling...
        </div>
      ) : requests.length === 0 ? (
        <Card>
          <CardContent className="space-y-3 py-12 text-center">
            <Recycle className="mx-auto h-8 w-8 text-emerald-600" />
            <p className="text-base font-semibold">
              No paid requests awaiting recycling processing
            </p>
            <p className="text-sm text-muted-foreground">
              Once a customer completes payment for a collected pickup assigned
              to you, it will appear here.
            </p>
            <Link href="/operator/requests">
              <Button variant="outline" size="sm">
                View All Assigned Requests
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {requests.map((req) => {
            const processedCount = req.wasteItems.filter(
              (i) => i.processingStatus === "PROCESSED",
            ).length;

            return (
              <Card key={req.id}>
                <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="font-mono text-lg">
                        {req.requestNumber}
                      </CardTitle>
                      <Badge variant="secondary">{req.requestStatus}</Badge>
                      <Badge className="bg-emerald-600 text-white">
                        {req.paymentStatus}
                      </Badge>
                    </div>
                    <CardDescription className="mt-1">
                      Customer: {req.customer?.name ?? "Customer"} ·{" "}
                      {req.pickupAddress.addressDetails},{" "}
                      {req.pickupAddress.serviceAreaName} · Actual Total:{" "}
                      {(req.actualTotalWeight ?? 0).toFixed(2)} kg
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {processedCount}/{req.wasteItems.length} processed
                    </span>
                    <Link href={`/operator/requests/${req.id}`}>
                      <Button variant="outline" size="sm">
                        Full Details
                      </Button>
                    </Link>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {req.wasteItems.map((item) => {
                    const key = `${req.id}:${item.categoryId}`;
                    const form = forms[key];
                    const actualWeight = item.actualWeight ?? 0;
                    const isProcessed = item.processingStatus === "PROCESSED";
                    const isBusy = submittingKey === key;

                    return (
                      <div
                        key={item.categoryId}
                        className="rounded-xl border border-border bg-muted/20 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold">{item.categoryName}</p>
                            <p className="text-xs text-muted-foreground">
                              Actual Collected Weight:{" "}
                              <span className="font-semibold text-foreground">
                                {actualWeight} kg
                              </span>
                            </p>
                          </div>
                          <Badge
                            variant={isProcessed ? "default" : "outline"}
                            className={
                              isProcessed ? "bg-emerald-600 text-white" : ""
                            }
                          >
                            {item.processingStatus}
                          </Badge>
                        </div>

                        {isProcessed ? (
                          <div className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-4">
                            <div>
                              <span className="font-medium text-foreground">
                                Recyclable:
                              </span>{" "}
                              {item.recyclableWeight ?? 0} kg
                            </div>
                            <div>
                              <span className="font-medium text-foreground">
                                Non-Recyclable:
                              </span>{" "}
                              {item.nonRecyclableWeight ?? 0} kg
                            </div>
                            <div>
                              <span className="font-medium text-foreground">
                                Center:
                              </span>{" "}
                              {item.recyclingCenter || "—"}
                            </div>
                            <div>
                              <span className="font-medium text-foreground">
                                Notes:
                              </span>{" "}
                              {item.processingNotes || "—"}
                            </div>
                          </div>
                        ) : (
                          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="space-y-1">
                              <Label htmlFor={`rec-${key}`}>
                                Recyclable (kg)
                              </Label>
                              <Input
                                id={`rec-${key}`}
                                type="number"
                                step="0.01"
                                min="0"
                                value={form?.recyclableWeight ?? ""}
                                onChange={(e) =>
                                  updateField(
                                    key,
                                    "recyclableWeight",
                                    e.target.value,
                                  )
                                }
                                disabled={isBusy}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label htmlFor={`nonrec-${key}`}>
                                Non-Recyclable (kg)
                              </Label>
                              <Input
                                id={`nonrec-${key}`}
                                type="number"
                                step="0.01"
                                min="0"
                                value={form?.nonRecyclableWeight ?? ""}
                                onChange={(e) =>
                                  updateField(
                                    key,
                                    "nonRecyclableWeight",
                                    e.target.value,
                                  )
                                }
                                disabled={isBusy}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label htmlFor={`center-${key}`}>
                                Recycling Center (Optional)
                              </Label>
                              <Input
                                id={`center-${key}`}
                                type="text"
                                placeholder="e.g. Dhaka North Hub"
                                value={form?.recyclingCenter ?? ""}
                                onChange={(e) =>
                                  updateField(
                                    key,
                                    "recyclingCenter",
                                    e.target.value,
                                  )
                                }
                                disabled={isBusy}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label htmlFor={`notes-${key}`}>
                                Notes (Optional)
                              </Label>
                              <Input
                                id={`notes-${key}`}
                                type="text"
                                placeholder="Sorting notes..."
                                value={form?.processingNotes ?? ""}
                                onChange={(e) =>
                                  updateField(
                                    key,
                                    "processingNotes",
                                    e.target.value,
                                  )
                                }
                                disabled={isBusy}
                              />
                            </div>
                            <div className="sm:col-span-2 lg:col-span-4">
                              <Button
                                type="button"
                                size="sm"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleProcess(
                                    req,
                                    item.categoryId,
                                    actualWeight,
                                  )
                                }
                                className="bg-emerald-600 text-white hover:bg-emerald-700"
                              >
                                {isBusy ? (
                                  <>
                                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                    Saving...
                                  </>
                                ) : (
                                  "Save Processing Record"
                                )}
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

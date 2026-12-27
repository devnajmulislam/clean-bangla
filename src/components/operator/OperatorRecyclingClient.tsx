"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Recycle,
  RefreshCw,
} from "lucide-react";
import { PaginationControls } from "@/components/common/PaginationControls";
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
import { usePaginatedList } from "@/hooks/usePaginatedList";
import {
  applyProcessedRequestToList,
  buildRecyclingFormsForRequests,
  createOperatorRecyclingController,
  getRecyclingFormKey,
  isCategoryProcessing,
  isRequestProcessing,
  reconcileRecyclingFormsAfterUpdate,
  updateRecyclingFormField,
  type CategoryRecyclingFormState,
  type ProcessingByRequestMap,
  type RecyclingFormsMap,
} from "@/lib/operator-recycling";
import { resolvePaginationAfterDelete } from "@/lib/paginated-list";
import {
  listOperatorRequests,
  processOperatorRecycling,
} from "@/services/operatorRequest.service";
import type {
  ListOperatorRequestsParams,
  OperatorCollectionRequest,
} from "@/types/operatorRequest";

const RECYCLING_PAGE_LIMIT = 10;

export function OperatorRecyclingClient() {
  const [page, setPage] = useState(1);
  const [forms, setForms] = useState<RecyclingFormsMap>({});
  const [processingByRequest, setProcessingByRequest] =
    useState<ProcessingByRequestMap>({});
  const controllerRef = useRef<ReturnType<
    typeof createOperatorRecyclingController
  > | null>(null);

  const handleRequestsLoaded = useCallback(
    (loaded: OperatorCollectionRequest[]) => {
      setForms((prev) => buildRecyclingFormsForRequests(loaded, prev));
    },
    [],
  );

  const {
    items: requests,
    setItems: setRequests,
    meta,
    setMeta,
    isLoading,
    errorMessage,
    setErrorMessage,
    successMessage,
    setSuccessMessage,
    refresh,
  } = usePaginatedList<ListOperatorRequestsParams, OperatorCollectionRequest>({
    query: {
      requestStatus: "PAID",
      paymentStatus: "PAID",
      page,
      limit: RECYCLING_PAGE_LIMIT,
    },
    fetcher: listOperatorRequests,
    fallbackError: "Failed to load paid requests ready for recycling.",
    defaultLimit: RECYCLING_PAGE_LIMIT,
    onDataLoaded: handleRequestsLoaded,
  });

  useEffect(() => {
    const controller = createOperatorRecyclingController(
      processOperatorRecycling,
      {
        onLockChange: (requestId, categoryId) => {
          setProcessingByRequest((prev) => {
            if (categoryId === null) {
              if (!(requestId in prev)) return prev;
              const next = { ...prev };
              delete next[requestId];
              return next;
            }
            return { ...prev, [requestId]: categoryId };
          });
        },
        onRequestUpdated: (updated) => {
          setRequests((prev) => applyProcessedRequestToList(prev, updated));
          setForms((prev) => reconcileRecyclingFormsAfterUpdate(prev, updated));
        },
        onErrorChange: setErrorMessage,
        onSuccessChange: setSuccessMessage,
      },
    );
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [setErrorMessage, setRequests, setSuccessMessage]);

  const reload = useCallback(() => {
    setErrorMessage(null);
    refresh();
  }, [refresh, setErrorMessage]);

  const updateField = (
    key: string,
    field: keyof CategoryRecyclingFormState,
    value: string,
  ) => {
    setForms((prev) => updateRecyclingFormField(prev, key, field, value));
  };

  const handleProcess = async (
    request: OperatorCollectionRequest,
    categoryId: string,
    actualWeight: number,
  ) => {
    const key = getRecyclingFormKey(request.id, categoryId);
    const result = await controllerRef.current?.submitCategory({
      request,
      categoryId,
      actualWeight,
      form: forms[key],
    });

    if (
      result?.status === "success" &&
      result.updated.requestStatus === "COMPLETED"
    ) {
      const { nextPage, nextMeta, shouldStepBack } =
        resolvePaginationAfterDelete(requests.length, meta);
      setMeta(nextMeta);
      if (shouldStepBack) {
        setPage(nextPage);
      } else {
        refresh();
      }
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
          className="flex items-start gap-2 rounded-md border border-emerald-600/30 bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-border bg-card py-16 text-sm text-muted-foreground">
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
                    const key = getRecyclingFormKey(req.id, item.categoryId);
                    const form = forms[key];
                    const actualWeight = item.actualWeight ?? 0;
                    const isProcessed = item.processingStatus === "PROCESSED";
                    const isRequestBusy = isRequestProcessing(
                      processingByRequest,
                      req.id,
                    );
                    const isBusy = isCategoryProcessing(
                      processingByRequest,
                      req.id,
                      item.categoryId,
                    );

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
                                disabled={isRequestBusy}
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
                                disabled={isRequestBusy}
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
                                disabled={isRequestBusy}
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
                                disabled={isRequestBusy}
                              />
                            </div>
                            <div className="sm:col-span-2 lg:col-span-4">
                              <Button
                                type="button"
                                size="sm"
                                disabled={isRequestBusy}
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

      <PaginationControls
        meta={meta}
        page={page}
        disabled={isLoading}
        onPageChange={setPage}
      />
    </div>
  );
}

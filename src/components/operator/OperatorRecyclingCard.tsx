"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Recycle } from "lucide-react";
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
import { processOperatorRecycling } from "@/services/operatorRequest.service";
import type { OperatorCollectionRequestDetails } from "@/types/operatorRequest";

interface OperatorRecyclingCardProps {
  details: OperatorCollectionRequestDetails;
  onUpdated: (updated: OperatorCollectionRequestDetails) => void;
}

interface ItemFormState {
  recyclableWeight: string;
  nonRecyclableWeight: string;
  recyclingCenter: string;
  processingNotes: string;
}

export function OperatorRecyclingCard({
  details,
  onUpdated,
}: OperatorRecyclingCardProps) {
  const [formState, setFormState] = useState<Record<string, ItemFormState>>(
    () => {
      const initial: Record<string, ItemFormState> = {};
      for (const item of details.wasteItems) {
        initial[item.categoryId] = {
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
      return initial;
    },
  );
  const [processingCatId, setProcessingCatId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (
    details.requestStatus !== "PAID" &&
    details.requestStatus !== "COMPLETED"
  ) {
    return null;
  }

  const processedCount = details.wasteItems.filter(
    (w) => w.processingStatus === "PROCESSED",
  ).length;

  const updateField = (
    categoryId: string,
    field: keyof ItemFormState,
    value: string,
  ) => {
    setFormState((prev) => ({
      ...prev,
      [categoryId]: {
        ...(prev[categoryId] ?? {
          recyclableWeight: "0",
          nonRecyclableWeight: "0",
          recyclingCenter: "",
          processingNotes: "",
        }),
        [field]: value,
      },
    }));
  };

  const handleProcessCategory = async (categoryId: string) => {
    const item = details.wasteItems.find((w) => w.categoryId === categoryId);
    const state = formState[categoryId];
    if (!item || !state || item.actualWeight === null) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    const rec = Number(state.recyclableWeight);
    const nonRec = Number(state.nonRecyclableWeight);

    if (
      !Number.isFinite(rec) ||
      !Number.isFinite(nonRec) ||
      rec < 0 ||
      nonRec < 0
    ) {
      setErrorMessage(
        "Recyclable and non-recyclable weights must be valid non-negative numbers.",
      );
      return;
    }

    if (Math.abs(rec + nonRec - item.actualWeight) > 0.01) {
      setErrorMessage(
        `For ${item.categoryName}, recyclable (${rec}) + non-recyclable (${nonRec}) must equal actual weight (${item.actualWeight} kg).`,
      );
      return;
    }

    setProcessingCatId(categoryId);
    try {
      const updated = await processOperatorRecycling(details.id, {
        wasteItems: [
          {
            categoryId,
            recyclableWeight: rec,
            nonRecyclableWeight: nonRec,
            ...(state.recyclingCenter.trim()
              ? { recyclingCenter: state.recyclingCenter.trim() }
              : {}),
            ...(state.processingNotes.trim()
              ? { processingNotes: state.processingNotes.trim() }
              : {}),
          },
        ],
      });
      onUpdated(updated);
      setSuccessMessage(
        updated.requestStatus === "COMPLETED"
          ? `Processed ${item.categoryName}. All categories are now processed and request is COMPLETED!`
          : `Processed ${item.categoryName} (${processedCount + 1} of ${details.wasteItems.length}).`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to process category.",
      );
    } finally {
      setProcessingCatId(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Recycle className="h-5 w-5 text-emerald-600" />
            <CardTitle>Recycling Processing</CardTitle>
          </div>
          <Badge variant="secondary">
            {processedCount} of {details.wasteItems.length} categories processed
          </Badge>
        </div>
        <CardDescription>
          Record recyclable and non-recyclable weights for each collected
          category. Weights must sum to the read-only actual collected weight.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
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

        {details.wasteItems.map((item) => {
          const isProcessed = item.processingStatus === "PROCESSED";
          const st = formState[item.categoryId];
          const isBusy = processingCatId === item.categoryId;

          return (
            <div
              key={item.categoryId}
              className="space-y-3 rounded-lg border border-border p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-semibold">{item.categoryName}</h4>
                  <p className="text-xs text-muted-foreground">
                    Actual Collected Weight (read-only):{" "}
                    <strong>{item.actualWeight ?? 0} kg</strong>
                  </p>
                </div>
                <Badge
                  variant={isProcessed ? "default" : "secondary"}
                  className={
                    isProcessed
                      ? "bg-emerald-600 text-white hover:bg-emerald-600"
                      : ""
                  }
                >
                  {item.processingStatus}
                </Badge>
              </div>

              {isProcessed ? (
                <div className="space-y-1 text-xs text-muted-foreground">
                  <p>
                    Recyclable: <strong>{item.recyclableWeight} kg</strong> ·
                    Non-recyclable:{" "}
                    <strong>{item.nonRecyclableWeight} kg</strong>
                  </p>
                  {item.recyclingCenter && (
                    <p>Recycling Center: {item.recyclingCenter}</p>
                  )}
                  {item.processingNotes && (
                    <p>Notes: {item.processingNotes}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label
                        htmlFor={`rec-${item.categoryId}`}
                        className="text-xs"
                      >
                        Recyclable Weight (kg)
                      </Label>
                      <Input
                        id={`rec-${item.categoryId}`}
                        type="number"
                        step="0.01"
                        min="0"
                        value={st?.recyclableWeight ?? "0"}
                        onChange={(e) =>
                          updateField(
                            item.categoryId,
                            "recyclableWeight",
                            e.target.value,
                          )
                        }
                        disabled={isBusy}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label
                        htmlFor={`nonrec-${item.categoryId}`}
                        className="text-xs"
                      >
                        Non-Recyclable Weight (kg)
                      </Label>
                      <Input
                        id={`nonrec-${item.categoryId}`}
                        type="number"
                        step="0.01"
                        min="0"
                        value={st?.nonRecyclableWeight ?? "0"}
                        onChange={(e) =>
                          updateField(
                            item.categoryId,
                            "nonRecyclableWeight",
                            e.target.value,
                          )
                        }
                        disabled={isBusy}
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label
                        htmlFor={`center-${item.categoryId}`}
                        className="text-xs"
                      >
                        Recycling Center (optional)
                      </Label>
                      <Input
                        id={`center-${item.categoryId}`}
                        placeholder="e.g. Dhaka North Recycling Hub"
                        value={st?.recyclingCenter ?? ""}
                        onChange={(e) =>
                          updateField(
                            item.categoryId,
                            "recyclingCenter",
                            e.target.value,
                          )
                        }
                        disabled={isBusy}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label
                        htmlFor={`pnote-${item.categoryId}`}
                        className="text-xs"
                      >
                        Processing Notes (optional)
                      </Label>
                      <Input
                        id={`pnote-${item.categoryId}`}
                        placeholder="Sorting remarks..."
                        value={st?.processingNotes ?? ""}
                        onChange={(e) =>
                          updateField(
                            item.categoryId,
                            "processingNotes",
                            e.target.value,
                          )
                        }
                        disabled={isBusy}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      disabled={isBusy || processingCatId !== null}
                      onClick={() => handleProcessCategory(item.categoryId)}
                      className="bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      {isBusy ? (
                        <>
                          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        `Process ${item.categoryName}`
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
}

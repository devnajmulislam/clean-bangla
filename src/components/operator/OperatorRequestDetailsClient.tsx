"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  PackageCheck,
  Phone,
  Upload,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { OperatorRecyclingCard } from "@/components/operator/OperatorRecyclingCard";
import { validateImageFile } from "@/lib/image-validation";
import {
  calculateCollectionPreviewTotals,
  createCollectionSubmissionCoordinator,
  createScheduleDialogController,
  parseCollectionWeights,
  resolveCollectionProofPayload,
  type CollectionConfirmState,
} from "@/lib/operator-collection";
import {
  getOperatorRequestById,
  recordOperatorCollection,
  scheduleOperatorPickup,
  uploadCollectionProofImage,
} from "@/services/operatorRequest.service";
import type { OperatorCollectionRequestDetails } from "@/types/operatorRequest";

const PICKUP_TIME_SLOTS = [
  "09:00 AM - 12:00 PM",
  "12:00 PM - 03:00 PM",
  "03:00 PM - 06:00 PM",
];

function getTodayDateString(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

interface OperatorRequestDetailsClientProps {
  requestId: string;
}

export function OperatorRequestDetailsClient({
  requestId,
}: OperatorRequestDetailsClientProps) {
  const [details, setDetails] =
    useState<OperatorCollectionRequestDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Schedule dialog state
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(getTodayDateString());
  const [scheduledTime, setScheduledTime] = useState(PICKUP_TIME_SLOTS[0]);
  const [scheduleNote, setScheduleNote] = useState("");
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [isScheduling, setIsScheduling] = useState(false);

  // Collection form & confirmation state
  const [actualWeights, setActualWeights] = useState<Record<string, string>>(
    {},
  );
  const [collectionNotes, setCollectionNotes] = useState("");
  const [proofImageUrl, setProofImageUrl] = useState("");
  const [uploadedProofUrl, setUploadedProofUrl] = useState("");
  const [proofPublicId, setProofPublicId] = useState<string | undefined>(
    undefined,
  );
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [collectConfirmState, setCollectConfirmState] =
    useState<CollectionConfirmState | null>(null);
  const [collectDialogError, setCollectDialogError] = useState<string | null>(
    null,
  );
  const [isCollecting, setIsCollecting] = useState(false);
  const scheduleControllerRef = useRef<ReturnType<
    typeof createScheduleDialogController
  > | null>(null);
  const collectCoordinatorRef = useRef<ReturnType<
    typeof createCollectionSubmissionCoordinator
  > | null>(null);

  useEffect(() => {
    scheduleControllerRef.current = createScheduleDialogController(
      scheduleOperatorPickup,
      {
        onOpenChange: setScheduleOpen,
        onErrorChange: setScheduleError,
        onSubmittingChange: setIsScheduling,
        onScheduled: (updated) => {
          setDetails(updated);
          setScheduleNote("");
          setSuccessMessage("Pickup scheduled successfully.");
        },
      },
    );

    collectCoordinatorRef.current = createCollectionSubmissionCoordinator(
      async (reqId, payload) => {
        const updated = await recordOperatorCollection(reqId, payload);
        setDetails(updated);
        setCollectConfirmState(null);
        setSuccessMessage(
          `Collection recorded! Final fee calculated by server: ৳${(updated.finalTotalFee ?? 0).toFixed(2)}. Status is now AWAITING_PAYMENT.`,
        );
      },
    );
  }, []);

  useEffect(() => {
    let active = true;

    async function loadDetails() {
      try {
        const data = await getOperatorRequestById(requestId);
        if (!active) return;
        setDetails(data);

        // Initialize schedule & actual weight inputs from current request
        const dateIso = new Date(data.preferredPickupDate)
          .toISOString()
          .slice(0, 10);
        setScheduledDate(
          dateIso >= getTodayDateString() ? dateIso : getTodayDateString(),
        );
        if (data.preferredPickupTime) {
          setScheduledTime(data.preferredPickupTime);
        }

        const initialWeights: Record<string, string> = {};
        for (const item of data.wasteItems) {
          initialWeights[item.categoryId] = String(
            item.actualWeight ?? item.estimatedWeight,
          );
        }
        setActualWeights(initialWeights);
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load request.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadDetails();
    return () => {
      active = false;
    };
  }, [requestId]);

  const handleScheduleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!details) return;
    setSuccessMessage(null);
    await scheduleControllerRef.current?.submit({
      requestId: details.id,
      scheduledDate,
      todayDate: getTodayDateString(),
      scheduledTime,
      note: scheduleNote,
    });
  };

  const handleProofUpload = async (file?: File) => {
    if (!file) return;
    setErrorMessage(null);

    const validationError = validateImageFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsUploadingProof(true);
    try {
      const uploaded = await uploadCollectionProofImage(file);
      setProofImageUrl(uploaded.url);
      setUploadedProofUrl(uploaded.url);
      setProofPublicId(uploaded.publicId);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to upload proof image.",
      );
    } finally {
      setIsUploadingProof(false);
    }
  };

  const handleRecordCollection = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!details) return;

    setErrorMessage(null);
    setSuccessMessage(null);
    setCollectDialogError(null);

    const parsed = parseCollectionWeights(details.wasteItems, actualWeights);
    if (!parsed.ok) {
      setErrorMessage(parsed.error);
      return;
    }

    const proofPayload = resolveCollectionProofPayload(
      proofImageUrl,
      uploadedProofUrl,
      proofPublicId,
    );

    setCollectConfirmState({
      summary: parsed.summary,
      payload: {
        wasteItems: parsed.wasteItems,
        ...(collectionNotes.trim()
          ? { collectionNotes: collectionNotes.trim() }
          : {}),
        ...proofPayload,
      },
    });
  };

  const handleConfirmCollection = async () => {
    if (!details || !collectConfirmState || !collectCoordinatorRef.current) {
      return;
    }

    setIsCollecting(true);
    setCollectDialogError(null);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await collectCoordinatorRef.current.confirmAndSubmit(
        details.id,
        collectConfirmState.payload,
      );
    } catch (err) {
      setCollectDialogError(
        err instanceof Error ? err.message : "Failed to record collection.",
      );
    } finally {
      setIsCollecting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading request details...
      </div>
    );
  }

  if (!details) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          href="/operator/requests"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Assigned Requests
        </Link>
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage ?? "Collection request not found."}</span>
        </div>
      </div>
    );
  }

  // Preview totals matching backend 2-decimal precision
  const previewSummary = calculateCollectionPreviewTotals(
    details.wasteItems,
    actualWeights,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/operator/requests"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Assigned Requests
          </Link>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <h1 className="font-mono text-2xl font-bold">
              {details.requestNumber}
            </h1>
            <Badge variant="secondary">{details.requestStatus}</Badge>
            <Badge variant="outline">{details.paymentStatus}</Badge>
          </div>
        </div>

        {details.requestStatus === "APPROVED" && (
          <Button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              scheduleControllerRef.current?.open();
            }}
            className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <Calendar className="h-4 w-4" />
            Schedule Pickup
          </Button>
        )}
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

      {/* Customer & Pickup Info */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Customer Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p className="font-medium">{details.customer?.name ?? "Unknown"}</p>
            <p className="text-muted-foreground">
              {details.customer?.email ?? "—"}
            </p>
            {details.customer?.phone && (
              <p className="flex items-center gap-1.5 text-muted-foreground">
                <Phone className="h-3.5 w-3.5" />
                {details.customer.phone}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-4 w-4 text-emerald-600" />
              Pickup Address &amp; Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>{details.pickupAddress.addressDetails}</p>
            <p className="text-muted-foreground">
              {details.pickupAddress.serviceAreaName},{" "}
              {details.pickupAddress.city}, {details.pickupAddress.district}
            </p>
            <p className="flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(details.preferredPickupDate).toLocaleDateString()} ·{" "}
              {details.preferredPickupTime}
            </p>
            {details.specialInstructions && (
              <p className="text-xs text-muted-foreground">
                Instructions: {details.specialInstructions}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Record Collection Form (only when SCHEDULED) */}
      {details.requestStatus === "SCHEDULED" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-emerald-600" />
              Record Waste Collection &amp; Actual Weights
            </CardTitle>
            <CardDescription>
              Enter the actual weighed amount (kg) for every category. The
              final fee preview uses the locked category prices; the server
              calculates and saves the authoritative total.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleRecordCollection} noValidate>
            <CardContent className="space-y-4">
              <div className="divide-y divide-border rounded-md border border-border">
                {details.wasteItems.map((item) => {
                  const raw = actualWeights[item.categoryId] ?? "";
                  const previewItem = previewSummary.items.find(
                    (p) => p.categoryId === item.categoryId,
                  );
                  const itemFeePreview = (previewItem?.feePreview ?? 0).toFixed(
                    2,
                  );

                  return (
                    <div
                      key={item.categoryId}
                      className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-medium">{item.categoryName}</p>
                        <p className="text-xs text-muted-foreground">
                          Est: {item.estimatedWeight} kg · Locked price: ৳
                          {item.pricePerKg}/kg
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="space-y-1">
                          <Label
                            htmlFor={`weight-${item.categoryId}`}
                            className="text-xs"
                          >
                            Actual Weight (kg)
                          </Label>
                          <Input
                            id={`weight-${item.categoryId}`}
                            type="number"
                            step="0.01"
                            min="0"
                            value={raw}
                            onChange={(e) =>
                              setActualWeights((prev) => ({
                                ...prev,
                                [item.categoryId]: e.target.value,
                              }))
                            }
                            disabled={isCollecting}
                            className="h-9 w-28"
                            required
                          />
                        </div>
                        <div className="min-w-20 text-right">
                          <p className="text-xs text-muted-foreground">
                            Preview Fee
                          </p>
                          <p className="text-sm font-semibold">
                            ৳{itemFeePreview}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/40 p-4 text-sm font-semibold">
                <span>
                  Preview Total Weight: {previewSummary.totalWeight.toFixed(2)}{" "}
                  kg
                </span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  Estimated Final Fee: ৳{previewSummary.totalFee.toFixed(2)}
                </span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="collection-notes">
                  Collection Notes (optional)
                </Label>
                <Textarea
                  id="collection-notes"
                  placeholder="Condition of waste, pickup remarks..."
                  value={collectionNotes}
                  onChange={(e) => setCollectionNotes(e.target.value)}
                  disabled={isCollecting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="proof-image">
                  Collection Proof Image (optional)
                </Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="proof-image"
                    type="url"
                    placeholder="Upload proof photo or paste image URL"
                    value={proofImageUrl}
                    onChange={(e) => {
                      const nextUrl = e.target.value;
                      setProofImageUrl(nextUrl);
                      if (nextUrl.trim() !== uploadedProofUrl) {
                        setProofPublicId(undefined);
                        setUploadedProofUrl("");
                      }
                    }}
                    disabled={isCollecting || isUploadingProof}
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-3 py-2 text-xs font-medium hover:bg-accent">
                    <Upload className="h-3.5 w-3.5" />
                    {isUploadingProof ? "Uploading..." : "Upload"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      disabled={isCollecting || isUploadingProof}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        void handleProofUpload(file);
                      }}
                    />
                  </label>
                </div>
                <p className="text-xs text-muted-foreground">
                  Allowed: JPEG, PNG, WebP, or AVIF (max 4 MB).
                </p>
              </div>
            </CardContent>

            <CardFooter className="flex justify-end">
              <Button
                type="submit"
                disabled={isCollecting || isUploadingProof}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {isCollecting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Recording Collection...
                  </>
                ) : (
                  "Submit Collection & Finalize Weight"
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>
      ) : (
        /* Read-only Waste Items & Collection Summary */
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Waste Categories &amp; Collection Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {details.wasteItems.map((item) => (
              <div
                key={item.categoryId}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0"
              >
                <div>
                  <p className="font-medium">{item.categoryName}</p>
                  <p className="text-xs text-muted-foreground">
                    Est: {item.estimatedWeight} kg ·{" "}
                    {item.actualWeight !== null
                      ? `Actual: ${item.actualWeight} kg · `
                      : ""}
                    Price: ৳{item.pricePerKg}/kg
                  </p>
                </div>
                <span className="font-semibold">
                  ৳
                  {(
                    item.finalFee ??
                    (item.actualWeight !== null
                      ? item.actualWeight * item.pricePerKg
                      : item.estimatedFee)
                  ).toFixed(2)}
                </span>
              </div>
            ))}

            <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-3 text-sm font-semibold">
              <span>
                {details.actualTotalWeight !== null
                  ? `Actual Total: ${details.actualTotalWeight} kg`
                  : `Estimated Total: ${details.estimatedTotalWeight} kg`}
              </span>
              <span className="text-emerald-700 dark:text-emerald-400">
                {details.finalTotalFee !== null
                  ? `Final Fee: ৳${details.finalTotalFee.toFixed(2)}`
                  : `Est. Fee: ৳${details.estimatedTotalFee.toFixed(2)}`}
              </span>
            </div>

            {details.collectionNotes && (
              <p className="text-xs text-muted-foreground">
                Collection Notes: {details.collectionNotes}
              </p>
            )}
            {details.collectionProofImage && (
              <div className="pt-2">
                <p className="mb-1 text-xs text-muted-foreground">
                  Collection Proof:
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={details.collectionProofImage}
                  alt="Collection proof"
                  className="h-32 w-32 rounded border border-border object-cover"
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Recycling Processing (when PAID or COMPLETED) */}
      <OperatorRecyclingCard details={details} onUpdated={setDetails} />

      {/* Status History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4 text-emerald-600" />
            Status History
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {details.statusHistory.map((entry) => (
            <div
              key={entry.id}
              className="flex items-start justify-between gap-4 border-l-2 border-emerald-600 pl-4"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{entry.status}</Badge>
                  <span className="text-xs text-muted-foreground">
                    by {entry.changedByRole}
                  </span>
                </div>
                {entry.note && (
                  <p className="text-sm text-muted-foreground">{entry.note}</p>
                )}
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">
                {new Date(entry.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Schedule Pickup Dialog */}
      <Dialog
        open={scheduleOpen}
        onOpenChange={(open) => {
          if (!open) {
            scheduleControllerRef.current?.close();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Pickup</DialogTitle>
            <DialogDescription>
              Confirm the pickup date and time for{" "}
              <strong className="font-mono">{details.requestNumber}</strong>.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleScheduleSubmit} className="space-y-4">
            {scheduleError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{scheduleError}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="sched-date">Scheduled Date</Label>
              <Input
                id="sched-date"
                type="date"
                min={getTodayDateString()}
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                disabled={isScheduling}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sched-time">Scheduled Time Slot</Label>
              <select
                id="sched-time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                disabled={isScheduling}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                {PICKUP_TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sched-note">Note (optional)</Label>
              <Textarea
                id="sched-note"
                placeholder="Arrival instructions for the customer..."
                value={scheduleNote}
                onChange={(e) => setScheduleNote(e.target.value)}
                disabled={isScheduling}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => scheduleControllerRef.current?.close()}
                disabled={isScheduling}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isScheduling}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {isScheduling ? "Scheduling..." : "Confirm Schedule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Collection Confirmation Dialog */}
      <Dialog
        open={Boolean(collectConfirmState)}
        onOpenChange={(open) => {
          if (!open && !isCollecting) {
            setCollectDialogError(null);
            setCollectConfirmState(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Confirm Final Collection Weights</DialogTitle>
            <DialogDescription>
              Confirming submits the final collection record and moves{" "}
              <strong className="font-mono">{details.requestNumber}</strong> to{" "}
              <strong>AWAITING_PAYMENT</strong>. The server calculates and
              locks the authoritative fee from category rates.
            </DialogDescription>
          </DialogHeader>

          {collectConfirmState && (
            <div className="space-y-4">
              {collectDialogError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{collectDialogError}</span>
                </div>
              )}

              <div className="divide-y divide-border rounded-md border border-border">
                {collectConfirmState.summary.items.map((item) => (
                  <div
                    key={item.categoryId}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-medium">{item.categoryName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.actualWeight.toFixed(2)} kg × ৳
                        {item.pricePerKg.toFixed(2)}/kg
                      </p>
                    </div>
                    <span className="font-semibold">
                      ৳{item.feePreview.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/40 px-3 py-2.5 text-sm font-semibold">
                <span>
                  Total Weight:{" "}
                  {collectConfirmState.summary.totalWeight.toFixed(2)} kg
                </span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  Server Fee Est.: ৳
                  {collectConfirmState.summary.totalFee.toFixed(2)}
                </span>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCollectDialogError(null);
                setCollectConfirmState(null);
              }}
              disabled={isCollecting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmCollection}
              disabled={isCollecting}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isCollecting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Confirm & Finalize Collection"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

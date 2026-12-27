"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MapPin,
  PackageCheck,
  Phone,
  RefreshCw,
  UserCheck,
  XCircle,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RecyclingSummaryCard } from "@/components/shared/RecyclingSummaryCard";
import {
  formatCurrencyBdt,
  formatValidDateTime,
  formatWeightKg,
  getValidProofImageUrl,
  getVisibleRejectionReason,
  normalizeNonEmptyText,
  resolveAssignedOperatorView,
  resolveRequestSummaryMetrics,
  resolveWasteItemPricingView,
} from "@/lib/customer-request-details";
import {
  cancelMyRequest,
  getMyRequestById,
} from "@/services/collectionRequest.service";
import { initiatePayment } from "@/services/payment.service";
import type { CollectionRequestDetails } from "@/types/collectionRequest";

const CANCELLABLE_STATUSES = new Set(["REQUESTED", "APPROVED", "SCHEDULED"]);

interface RequestDetailsClientProps {
  requestId: string;
}

export function RequestDetailsClient({ requestId }: RequestDetailsClientProps) {
  const [details, setDetails] = useState<CollectionRequestDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [failedProofUrl, setFailedProofUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchDetails() {
      try {
        const data = await getMyRequestById(requestId);
        if (!active) return;
        setDetails(data);
        setErrorMessage(null);
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load request.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void fetchDetails();
    return () => {
      active = false;
    };
  }, [requestId, retryNonce]);

  const handleRetry = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);
    setRetryNonce((prev) => prev + 1);
  };

  const handleConfirmCancel = async () => {
    if (!details) return;
    setIsCancelling(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await cancelMyRequest(
        details.id,
        cancelReason.trim() || undefined,
      );
      setDetails(updated);
      setCancelDialogOpen(false);
      setCancelReason("");
      setSuccessMessage("Collection request cancelled successfully.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to cancel request.",
      );
      setCancelDialogOpen(false);
    } finally {
      setIsCancelling(false);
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
      <div className="mx-auto max-w-3xl space-y-4">
        <Link
          href="/dashboard/requests"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Requests
        </Link>
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage ?? "Collection request not found."}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRetry}
            className="w-fit shrink-0 gap-1.5 border-destructive/40 bg-background text-foreground hover:bg-muted"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  const canCancel = CANCELLABLE_STATUSES.has(details.requestStatus);
  const canPay =
    details.requestStatus === "AWAITING_PAYMENT" &&
    (details.paymentStatus === "UNPAID" || details.paymentStatus === "FAILED");
  const isPaymentPending =
    details.requestStatus === "AWAITING_PAYMENT" &&
    details.paymentStatus === "PENDING";

  const metrics = resolveRequestSummaryMetrics(details);
  const operatorView = resolveAssignedOperatorView(details);
  const visibleRejectionReason = getVisibleRejectionReason(details);
  const collectionDateText = formatValidDateTime(details.collectionDate);
  const collectionNotesText = normalizeNonEmptyText(details.collectionNotes);
  const proofImageUrl = getValidProofImageUrl(details.collectionProofImage);
  const proofImageFailed = Boolean(
    proofImageUrl && failedProofUrl === proofImageUrl,
  );
  const specialInstructionsText = normalizeNonEmptyText(
    details.specialInstructions,
  );
  const descriptionText = normalizeNonEmptyText(details.description);

  const handlePayNow = async () => {
    if (!details || isPaying) return;
    setIsPaying(true);
    setErrorMessage(null);
    try {
      const session = await initiatePayment(details.id);
      window.location.assign(session.gatewayUrl);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to start payment.",
      );
      if (details.paymentStatus === "PENDING") {
        try {
          const refreshed = await getMyRequestById(requestId);
          setDetails(refreshed);
        } catch {
          // Keep original error message visible if refresh fails.
        }
      }
      setIsPaying(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/dashboard/requests"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Requests
          </Link>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <h1 className="font-mono text-2xl font-bold">
              {details.requestNumber}
            </h1>
            <Badge variant="secondary">{details.requestStatus}</Badge>
            <Badge variant="outline">{details.paymentStatus}</Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canPay && (
            <Button
              type="button"
              size="sm"
              onClick={handlePayNow}
              disabled={isPaying}
              className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isPaying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Redirecting to SSLCOMMERZ...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  Pay Now ({formatCurrencyBdt(metrics.primaryFeeValue)})
                </>
              )}
            </Button>
          )}
          {isPaymentPending && (
            <>
              <Badge variant="secondary">Payment Attempt Pending</Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePayNow}
                disabled={isPaying}
                className="gap-1.5"
              >
                {isPaying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Checking status...
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4" />
                    Check / Retry Payment
                  </>
                )}
              </Button>
            </>
          )}
          {canCancel && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setCancelDialogOpen(true)}
              className="gap-1.5"
            >
              <XCircle className="h-4 w-4" />
              Cancel Request
            </Button>
          )}
        </div>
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

      {visibleRejectionReason && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong className="font-semibold">Rejection Reason: </strong>
            <span>{visibleRejectionReason}</span>
          </div>
        </div>
      )}

      <div
        className={
          operatorView
            ? "grid gap-4 md:grid-cols-3"
            : "grid gap-4 sm:grid-cols-2"
        }
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-4 w-4 text-emerald-600" />
              Pickup Address
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>{details.pickupAddress.addressDetails}</p>
            <p className="text-muted-foreground">
              {details.pickupAddress.serviceAreaName},{" "}
              {details.pickupAddress.city}, {details.pickupAddress.district}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-4 w-4 text-emerald-600" />
              Pickup Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-sm">
            <p>
              {new Date(details.preferredPickupDate).toLocaleDateString()} ·{" "}
              {details.preferredPickupTime}
            </p>
            {specialInstructionsText && (
              <p className="text-xs text-muted-foreground">
                Instructions: {specialInstructionsText}
              </p>
            )}
            {descriptionText && (
              <p className="text-xs text-muted-foreground">
                Details: {descriptionText}
              </p>
            )}
          </CardContent>
        </Card>

        {operatorView && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <UserCheck className="h-4 w-4 text-emerald-600" />
                Assigned Operator
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <p className="font-medium">{operatorView.name}</p>
              {operatorView.phone ? (
                <a
                  href={`tel:${operatorView.phone}`}
                  className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Phone className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{operatorView.phone}</span>
                </a>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Phone number not provided
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Collection Details (shown once waste has been collected) */}
      {metrics.collectionCompleted && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <PackageCheck className="h-4 w-4 text-emerald-600" />
              Collection Details
            </CardTitle>
            <CardDescription>
              Actual pickup measurements and verification recorded at your
              address.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Actual Collection Date
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {collectionDateText ?? "Not recorded"}
                </p>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Actual Collected Weight
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {metrics.actualWeightText ?? "Not recorded"}
                </p>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Final Collection Fee
                </p>
                <p className="mt-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  {metrics.finalFeeText ?? "Not finalized"}
                </p>
              </div>
            </div>

            {collectionNotesText && (
              <div className="rounded-md border border-border bg-muted/20 p-3 text-sm">
                <p className="text-xs font-medium text-muted-foreground">
                  Collection Notes
                </p>
                <p className="mt-1 text-foreground">{collectionNotesText}</p>
              </div>
            )}

            {proofImageUrl && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <ImageIcon className="h-3.5 w-3.5 text-emerald-600" />
                    Collection Proof Photo
                  </p>
                  <a
                    href={proofImageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                  >
                    Open full image
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                {proofImageFailed ? (
                  <p className="rounded-md border border-border bg-muted/20 p-3 text-xs text-muted-foreground">
                    Collection proof preview could not be loaded. Use the link
                    above to view the image directly.
                  </p>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={proofImageUrl}
                    alt={`Collection proof for ${details.requestNumber}`}
                    onError={() => setFailedProofUrl(proofImageUrl)}
                    className="max-h-64 w-full max-w-sm rounded-md border border-border object-cover"
                  />
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Waste Items Snapshot */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Waste Categories &amp; Fees
          </CardTitle>
          <CardDescription>
            {metrics.collectionCompleted
              ? "Unit prices per kg were locked at submission. Actual collected weights and final fees are shown alongside your original estimate."
              : "Prices per kg are locked at submission. Values shown are estimates until collection is completed."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {details.wasteItems.map((item) => {
            const pricing = resolveWasteItemPricingView(
              item,
              metrics.collectionCompleted,
            );
            return (
              <div
                key={item.categoryId}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0"
              >
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.categoryImage}
                    alt={item.categoryName}
                    className="h-12 w-12 rounded border border-border object-cover"
                  />
                  <div>
                    <p className="font-medium">{item.categoryName}</p>
                    <p className="text-xs text-muted-foreground">
                      {pricing.estimatedLine}
                    </p>
                    {pricing.actualWeightLine && (
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        {pricing.actualWeightLine}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{pricing.feeAmountText}</p>
                  <p className="text-xs text-muted-foreground">
                    {pricing.feeLabel}
                  </p>
                  {pricing.estimatedFeeHintText && (
                    <p className="text-xs text-muted-foreground">
                      {pricing.estimatedFeeHintText}
                    </p>
                  )}
                </div>
              </div>
            );
          })}

          <div className="space-y-2 border-t border-border pt-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2 text-muted-foreground">
              <span>
                Total Estimated Weight (
                {formatWeightKg(details.estimatedTotalWeight)})
              </span>
              <span className="font-medium text-foreground">
                Estimated Fee: {formatCurrencyBdt(details.estimatedTotalFee)}
              </span>
            </div>

            {metrics.collectionCompleted && (
              <div className="flex flex-wrap justify-between gap-2 font-semibold">
                <span>
                  Actual Collected Weight:{" "}
                  {metrics.actualWeightText ?? "Not recorded"}
                </span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  {metrics.finalFeeText
                    ? `Final Total Fee: ${metrics.finalFeeText}`
                    : "Final Total Fee: Not finalized"}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recycling Processing Summary */}
      <RecyclingSummaryCard
        wasteItems={details.wasteItems}
        requestStatus={details.requestStatus}
      />

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4 text-emerald-600" />
            Status History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {details.statusHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No status history available.
            </p>
          ) : (
            <div className="space-y-4">
              {details.statusHistory.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-1.5 border-l-2 border-emerald-600 pl-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{entry.status}</Badge>
                      <span className="text-xs text-muted-foreground">
                        by {entry.changedByRole}
                      </span>
                    </div>
                    {entry.note && (
                      <p className="text-sm text-muted-foreground">
                        {entry.note}
                      </p>
                    )}
                    {entry.location && (
                      <p className="text-xs text-muted-foreground">
                        Location: {entry.location}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(entry.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cancel Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Pickup Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel request{" "}
              <strong className="font-mono">{details.requestNumber}</strong>?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="cancel-reason">Reason (optional)</Label>
            <Textarea
              id="cancel-reason"
              placeholder="Why are you cancelling this pickup?"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              disabled={isCancelling}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelDialogOpen(false)}
              disabled={isCancelling}
            >
              Keep Request
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmCancel}
              disabled={isCancelling}
            >
              {isCancelling ? "Cancelling..." : "Confirm Cancel"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

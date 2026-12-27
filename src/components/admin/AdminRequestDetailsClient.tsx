"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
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
  approveAdminRequest,
  assignOperatorToRequest,
  getAdminRequestById,
  reassignOperatorOnRequest,
  rejectAdminRequest,
} from "@/services/adminRequest.service";
import { listAllActiveOperators } from "@/services/operator.service";
import type { AdminCollectionRequestDetails } from "@/types/adminRequest";
import type { Operator } from "@/types/operator";

interface AdminRequestDetailsClientProps {
  requestId: string;
}

export function AdminRequestDetailsClient({
  requestId,
}: AdminRequestDetailsClientProps) {
  const [details, setDetails] =
    useState<AdminCollectionRequestDetails | null>(null);
  const [activeOperators, setActiveOperators] = useState<Operator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Dialog states
  const [approveOpen, setApproveOpen] = useState(false);
  const [approveNote, setApproveNote] = useState("");

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const [assignOpen, setAssignOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [selectedOperatorId, setSelectedOperatorId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [reqData, opsData] = await Promise.all([
          getAdminRequestById(requestId),
          listAllActiveOperators(),
        ]);
        if (!active) return;
        setDetails(reqData);
        setActiveOperators(opsData.filter((o) => o.isActive));
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load request.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [requestId]);

  const handleApprove = async () => {
    if (!details) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await approveAdminRequest(
        details.id,
        approveNote.trim() || undefined,
      );
      setDetails(updated);
      setApproveOpen(false);
      setApproveNote("");
      setSuccessMessage("Request approved successfully.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to approve request.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!details) return;
    if (rejectReason.trim().length < 3) {
      setErrorMessage("Rejection reason must be at least 3 characters.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await rejectAdminRequest(details.id, rejectReason.trim());
      setDetails(updated);
      setRejectOpen(false);
      setRejectReason("");
      setSuccessMessage("Request rejected.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to reject request.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAssign = async () => {
    if (!details || !selectedOperatorId) {
      setErrorMessage("Please select an active operator.");
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await assignOperatorToRequest(
        details.id,
        selectedOperatorId,
      );
      setDetails(updated);
      setAssignOpen(false);
      setSelectedOperatorId("");
      setSuccessMessage("Operator assigned successfully.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to assign operator.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReassign = async () => {
    if (!details || !selectedOperatorId) {
      setErrorMessage("Please select a new active operator.");
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await reassignOperatorOnRequest(
        details.id,
        selectedOperatorId,
      );
      setDetails(updated);
      setReassignOpen(false);
      setSelectedOperatorId("");
      setSuccessMessage("Operator reassigned successfully.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to reassign operator.",
      );
    } finally {
      setIsSubmitting(false);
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
          href="/admin/requests"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Requests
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

  const canApproveOrReject = details.requestStatus === "REQUESTED";
  const canAssign =
    details.requestStatus === "APPROVED" && !details.assignedOperatorId;
  const canReassign =
    Boolean(details.assignedOperatorId) &&
    (details.requestStatus === "APPROVED" ||
      details.requestStatus === "SCHEDULED");

  const reassignableOperators = activeOperators.filter(
    (op) => op.id !== details.assignedOperatorId,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/requests"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Collection Requests
          </Link>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <h1 className="font-mono text-2xl font-bold">
              {details.requestNumber}
            </h1>
            <Badge variant="secondary">{details.requestStatus}</Badge>
            <Badge variant="outline">{details.paymentStatus}</Badge>
          </div>
        </div>

        {/* Admin Actions */}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            disabled={!canApproveOrReject || isSubmitting}
            onClick={() => {
              setErrorMessage(null);
              setApproveOpen(true);
            }}
            className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4" />
            Approve
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={!canApproveOrReject || isSubmitting}
            onClick={() => {
              setErrorMessage(null);
              setRejectOpen(true);
            }}
            className="gap-1.5"
          >
            <XCircle className="h-4 w-4" />
            Reject
          </Button>
          {canAssign && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => {
                setErrorMessage(null);
                setSelectedOperatorId("");
                setAssignOpen(true);
              }}
              className="gap-1.5"
            >
              <UserCheck className="h-4 w-4" />
              Assign Operator
            </Button>
          )}
          {canReassign && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => {
                setErrorMessage(null);
                setSelectedOperatorId("");
                setReassignOpen(true);
              }}
              className="gap-1.5"
            >
              <RefreshCw className="h-4 w-4" />
              Reassign Operator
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

      {details.rejectionReason && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <strong>Rejection Reason:</strong> {details.rejectionReason}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Customer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p className="font-medium">{details.customer?.name ?? "Unknown"}</p>
            <p className="text-muted-foreground">
              {details.customer?.email ?? "—"}
            </p>
            {details.customer?.phone && (
              <p className="text-muted-foreground">{details.customer.phone}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-4 w-4 text-emerald-600" />
              Pickup &amp; Schedule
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
                Note: {details.specialInstructions}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserCheck className="h-4 w-4 text-emerald-600" />
              Assigned Operator
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {details.assignedOperator ? (
              <>
                <p className="font-medium">{details.assignedOperator.name}</p>
                <p className="text-muted-foreground">
                  {details.assignedOperator.email}
                </p>
                {details.assignedOperator.phone && (
                  <p className="text-muted-foreground">
                    {details.assignedOperator.phone}
                  </p>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">No operator assigned yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Waste Items */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Waste Categories &amp; Snapshots
          </CardTitle>
          <CardDescription>
            Historical category names and prices locked at submission.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {details.wasteItems.map((item) => (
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
                    {item.estimatedWeight} kg × ৳{item.pricePerKg}/kg
                  </p>
                </div>
              </div>
              <span className="font-semibold">
                ৳{item.estimatedFee.toFixed(2)}
              </span>
            </div>
          ))}
          <div className="flex justify-between border-t border-border pt-3 text-sm font-semibold">
            <span>Total Estimated ({details.estimatedTotalWeight} kg)</span>
            <span className="text-emerald-700 dark:text-emerald-400">
              ৳{details.estimatedTotalFee.toFixed(2)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Recycling Processing Summary */}
      <RecyclingSummaryCard
        wasteItems={details.wasteItems}
        requestStatus={details.requestStatus}
      />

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

      {/* Approve Dialog */}
      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Pickup Request</DialogTitle>
            <DialogDescription>
              Approve request{" "}
              <strong className="font-mono">{details.requestNumber}</strong> so
              an operator can be assigned.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="approve-note">Approval Note (optional)</Label>
            <Textarea
              id="approve-note"
              placeholder="Optional note for the status timeline..."
              value={approveNote}
              onChange={(e) => setApproveNote(e.target.value)}
              disabled={isSubmitting}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setApproveOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleApprove}
              disabled={isSubmitting}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isSubmitting ? "Approving..." : "Confirm Approve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Pickup Request</DialogTitle>
            <DialogDescription>
              Provide a clear rejection reason for the customer.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reject-reason">Rejection Reason</Label>
            <Textarea
              id="reject-reason"
              placeholder="Explain why this request is being rejected..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleReject}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Rejecting..." : "Confirm Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Operator Dialog */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Active Operator</DialogTitle>
            <DialogDescription>
              Select an active operator to handle{" "}
              <strong className="font-mono">{details.requestNumber}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="assign-operator">Operator</Label>
            <select
              id="assign-operator"
              value={selectedOperatorId}
              onChange={(e) => setSelectedOperatorId(e.target.value)}
              disabled={isSubmitting}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Select an active operator</option>
              {activeOperators.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.name} ({op.email}
                  {op.phone ? ` · ${op.phone}` : ""})
                </option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAssignOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleAssign}
              disabled={isSubmitting || !selectedOperatorId}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isSubmitting ? "Assigning..." : "Assign Operator"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reassign Operator Dialog */}
      <Dialog open={reassignOpen} onOpenChange={setReassignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reassign Operator</DialogTitle>
            <DialogDescription>
              Reassign{" "}
              <strong className="font-mono">{details.requestNumber}</strong> to
              another active operator before collection starts.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reassign-operator">New Operator</Label>
            <select
              id="reassign-operator"
              value={selectedOperatorId}
              onChange={(e) => setSelectedOperatorId(e.target.value)}
              disabled={isSubmitting}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Select a new active operator</option>
              {reassignableOperators.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.name} ({op.email}
                  {op.phone ? ` · ${op.phone}` : ""})
                </option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReassignOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleReassign}
              disabled={isSubmitting || !selectedOperatorId}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isSubmitting ? "Reassigning..." : "Confirm Reassign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

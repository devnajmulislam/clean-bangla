import type {
  CollectionRequestDetails,
  RequestStatus,
  WasteItemSnapshot,
} from "@/types/collectionRequest";

const COLLECTION_COMPLETED_STATUSES = new Set<RequestStatus>([
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
]);

export interface AssignedOperatorView {
  name: string;
  phone: string | null;
}

export interface RequestSummaryMetricsView {
  collectionCompleted: boolean;
  primaryWeightLabel: string;
  primaryWeightValue: number;
  primaryFeeLabel: string;
  primaryFeeValue: number;
  actualWeightText: string | null;
  finalFeeText: string | null;
  hasMissingActualTotals: boolean;
}

export interface WasteItemPricingView {
  estimatedLine: string;
  actualWeightLine: string | null;
  feeLabel: "Final fee" | "Estimated fee";
  feeAmountText: string;
  estimatedFeeHintText: string | null;
}

export function isCollectionCompleted(
  details: Pick<CollectionRequestDetails, "requestStatus">,
): boolean {
  return COLLECTION_COMPLETED_STATUSES.has(details.requestStatus);
}

export function hasRecordedNumber(
  value: number | null | undefined,
): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function formatWeightKg(value: number): string {
  const rounded = Number(value.toFixed(2));
  return `${rounded} kg`;
}

export function formatCurrencyBdt(value: number): string {
  return `৳${value.toFixed(2)}`;
}

export function normalizeNonEmptyText(
  value: string | null | undefined,
): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function getValidProofImageUrl(
  value: string | null | undefined,
): string | null {
  const trimmed = normalizeNonEmptyText(value);
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

export function resolveAssignedOperatorView(
  details: Pick<CollectionRequestDetails, "assignedOperator">,
): AssignedOperatorView | null {
  const operator = details.assignedOperator;
  if (!operator) return null;

  const name = normalizeNonEmptyText(operator.name);
  if (!name) return null;

  const phone = normalizeNonEmptyText(operator.phone);
  return { name, phone };
}

export function getVisibleRejectionReason(
  details: Pick<CollectionRequestDetails, "requestStatus" | "rejectionReason">,
): string | null {
  if (details.requestStatus !== "REJECTED") {
    return null;
  }
  return (
    normalizeNonEmptyText(details.rejectionReason) ??
    "This pickup request was rejected. No additional reason was provided."
  );
}

export function formatValidDateTime(
  value: string | null | undefined,
): string | null {
  const normalized = normalizeNonEmptyText(value);
  if (!normalized) return null;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toLocaleString();
}

export function resolveWasteItemPricingView(
  item: WasteItemSnapshot,
  collectionCompleted: boolean,
): WasteItemPricingView {
  const estimatedLine = `Est: ${formatWeightKg(item.estimatedWeight)} × ${formatCurrencyBdt(item.pricePerKg)}/kg`;

  if (!collectionCompleted) {
    return {
      estimatedLine,
      actualWeightLine: null,
      feeLabel: "Estimated fee",
      feeAmountText: formatCurrencyBdt(item.estimatedFee),
      estimatedFeeHintText: null,
    };
  }

  const hasActualWeight = hasRecordedNumber(item.actualWeight);
  const hasFinalFee = hasRecordedNumber(item.finalFee);

  return {
    estimatedLine,
    actualWeightLine: hasActualWeight
      ? `Actual collected: ${formatWeightKg(item.actualWeight!)}`
      : null,
    feeLabel: hasFinalFee ? "Final fee" : "Estimated fee",
    feeAmountText: hasFinalFee
      ? formatCurrencyBdt(item.finalFee!)
      : formatCurrencyBdt(item.estimatedFee),
    estimatedFeeHintText: hasFinalFee
      ? `Est: ${formatCurrencyBdt(item.estimatedFee)}`
      : null,
  };
}

export function resolveRequestSummaryMetrics(
  details: Pick<
    CollectionRequestDetails,
    | "requestStatus"
    | "estimatedTotalWeight"
    | "estimatedTotalFee"
    | "actualTotalWeight"
    | "finalTotalFee"
  >,
): RequestSummaryMetricsView {
  const collectionCompleted = isCollectionCompleted(details);
  const hasActualWeight =
    collectionCompleted && hasRecordedNumber(details.actualTotalWeight);
  const hasFinalFee =
    collectionCompleted && hasRecordedNumber(details.finalTotalFee);

  return {
    collectionCompleted,
    primaryWeightLabel: hasActualWeight
      ? "Actual Total Weight"
      : "Estimated Total Weight",
    primaryWeightValue: hasActualWeight
      ? details.actualTotalWeight!
      : details.estimatedTotalWeight,
    primaryFeeLabel: hasFinalFee ? "Final Total Fee" : "Estimated Total Fee",
    primaryFeeValue: hasFinalFee
      ? details.finalTotalFee!
      : details.estimatedTotalFee,
    actualWeightText: hasActualWeight
      ? formatWeightKg(details.actualTotalWeight!)
      : null,
    finalFeeText: hasFinalFee ? formatCurrencyBdt(details.finalTotalFee!) : null,
    hasMissingActualTotals:
      collectionCompleted && (!hasActualWeight || !hasFinalFee),
  };
}

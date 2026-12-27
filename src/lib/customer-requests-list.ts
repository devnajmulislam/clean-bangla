import {
  formatCurrencyBdt,
  formatWeightKg,
  resolveRequestSummaryMetrics,
} from "@/lib/customer-request-details";
import type { ListMyRequestsParams } from "@/services/collectionRequest.service";
import type {
  CollectionRequest,
  PaymentStatus,
  RequestStatus,
} from "@/types/collectionRequest";

export const CUSTOMER_REQUEST_STATUS_OPTIONS: Array<{
  value: "ALL" | RequestStatus;
  label: string;
}> = [
  { value: "ALL", label: "All" },
  { value: "REQUESTED", label: "Requested" },
  { value: "APPROVED", label: "Approved" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "COLLECTED", label: "Collected" },
  { value: "AWAITING_PAYMENT", label: "Awaiting Payment" },
  { value: "PAID", label: "Paid" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const CUSTOMER_PAYMENT_STATUS_OPTIONS: Array<{
  value: "ALL" | PaymentStatus;
  label: string;
}> = [
  { value: "ALL", label: "All Payment Statuses" },
  { value: "UNPAID", label: "Unpaid" },
  { value: "PENDING", label: "Pending" },
  { value: "PAID", label: "Paid" },
  { value: "FAILED", label: "Failed" },
];

export interface CustomerRequestsFilterState {
  search: string;
  requestStatus: "ALL" | RequestStatus;
  paymentStatus: "ALL" | PaymentStatus;
  sortBy: "createdAt" | "preferredPickupDate" | "estimatedTotalFee";
  sortOrder: "asc" | "desc";
  page: number;
}

export const INITIAL_CUSTOMER_REQUESTS_FILTERS: CustomerRequestsFilterState = {
  search: "",
  requestStatus: "ALL",
  paymentStatus: "ALL",
  sortBy: "createdAt",
  sortOrder: "desc",
  page: 1,
};

/**
 * Applies a filter, search, or sort change and always resets pagination to page 1.
 */
export function applyCustomerRequestsFilterChange(
  prev: CustomerRequestsFilterState,
  patch: Partial<Omit<CustomerRequestsFilterState, "page">>,
): CustomerRequestsFilterState {
  return {
    ...prev,
    ...patch,
    page: 1,
  };
}

export function buildCustomerRequestsQuery(
  state: CustomerRequestsFilterState,
  limit = 10,
): ListMyRequestsParams {
  return {
    search: state.search.trim() || undefined,
    requestStatus:
      state.requestStatus === "ALL" ? undefined : state.requestStatus,
    paymentStatus:
      state.paymentStatus === "ALL" ? undefined : state.paymentStatus,
    sortBy: state.sortBy,
    sortOrder: state.sortOrder,
    page: state.page,
    limit,
  };
}

export interface CustomerRequestRowPricingView {
  collectionCompleted: boolean;
  feeText: string;
  feeLabel: string;
  weightText: string;
  estimatedBaselineText: string | null;
}

/**
 * Displays estimated pricing/weight before collection and actual final pricing/weight
 * after collection without showing misleading estimates as final values or missing zeros.
 */
export function resolveCustomerRequestRowPricing(
  req: Pick<
    CollectionRequest,
    | "requestStatus"
    | "estimatedTotalWeight"
    | "estimatedTotalFee"
    | "actualTotalWeight"
    | "finalTotalFee"
  >,
): CustomerRequestRowPricingView {
  const metrics = resolveRequestSummaryMetrics(req);

  if (!metrics.collectionCompleted) {
    return {
      collectionCompleted: false,
      feeText: formatCurrencyBdt(req.estimatedTotalFee),
      feeLabel: "Estimated fee",
      weightText: `${formatWeightKg(req.estimatedTotalWeight)} est.`,
      estimatedBaselineText: null,
    };
  }

  return {
    collectionCompleted: true,
    feeText: metrics.finalFeeText ?? "Final fee pending",
    feeLabel: metrics.finalFeeText ? "Final fee" : "Collection fee",
    weightText: metrics.actualWeightText
      ? `${metrics.actualWeightText} actual`
      : "Actual weight pending",
    estimatedBaselineText: `Est: ${formatCurrencyBdt(req.estimatedTotalFee)} (${formatWeightKg(req.estimatedTotalWeight)})`,
  };
}

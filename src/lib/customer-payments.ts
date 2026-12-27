import {
  formatValidDateTime,
  normalizeNonEmptyText,
} from "@/lib/customer-request-details";
import type { PaymentRecord, PaymentRecordStatus } from "@/types/payment";

export const CUSTOMER_PAYMENT_RECORD_STATUS_OPTIONS: Array<{
  value: "ALL" | PaymentRecordStatus;
  label: string;
}> = [
  { value: "ALL", label: "All" },
  { value: "PAID", label: "Paid" },
  { value: "PENDING", label: "Pending" },
  { value: "INITIATED", label: "Initiated" },
  { value: "FAILED", label: "Failed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export interface MyPaymentsFilterState {
  status: "ALL" | PaymentRecordStatus;
  page: number;
}

export const INITIAL_MY_PAYMENTS_FILTERS: MyPaymentsFilterState = {
  status: "ALL",
  page: 1,
};

export function applyMyPaymentsFilterChange(
  prev: MyPaymentsFilterState,
  patch: Partial<Omit<MyPaymentsFilterState, "page">>,
): MyPaymentsFilterState {
  return {
    ...prev,
    ...patch,
    page: 1,
  };
}

export function buildMyPaymentsQuery(
  state: MyPaymentsFilterState,
  limit = 10,
): { status?: PaymentRecordStatus; page: number; limit: number } {
  return {
    status: state.status === "ALL" ? undefined : state.status,
    page: state.page,
    limit,
  };
}

export interface PaymentDisplayView {
  amountText: string;
  gateway: string;
  paymentMethod: string | null;
  cardType: string | null;
  bankTranId: string | null;
  paidAtText: string | null;
  createdAtText: string;
  updatedAtText: string;
}

export function resolvePaymentDisplayInfo(
  payment: PaymentRecord,
): PaymentDisplayView {
  const gateway = normalizeNonEmptyText(payment.gateway) ?? "SSLCOMMERZ";
  const paymentMethod = normalizeNonEmptyText(payment.paymentMethod);
  const cardType = normalizeNonEmptyText(payment.cardType);
  const bankTranId = normalizeNonEmptyText(payment.bankTranId);
  const paidAtText = formatValidDateTime(payment.paidAt);
  const createdAtText = formatValidDateTime(payment.createdAt) ?? "—";
  const updatedAtText = formatValidDateTime(payment.updatedAt) ?? "—";

  const amountValue =
    typeof payment.amount === "number" && Number.isFinite(payment.amount)
      ? payment.amount.toFixed(2)
      : "—";
  const currency = normalizeNonEmptyText(payment.currency) ?? "BDT";

  return {
    amountText: amountValue === "—" ? "—" : `৳${amountValue} ${currency}`,
    gateway,
    paymentMethod,
    cardType,
    bankTranId,
    paidAtText,
    createdAtText,
    updatedAtText,
  };
}

export interface PaymentDetailsModalCallbacks {
  onOpenChange: (open: boolean) => void;
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (message: string | null) => void;
  onPaymentChange: (payment: PaymentRecord | null) => void;
}

/**
 * Coordinates the customer Payment Details modal lifecycle, preventing stale
 * async responses from overwriting newer selections or closed modal state.
 */
export function createPaymentDetailsModalController(
  fetchPaymentByTransactionId: (transactionId: string) => Promise<PaymentRecord>,
  callbacks: PaymentDetailsModalCallbacks,
) {
  let seq = 0;
  let open = false;
  let activeTransactionId: string | null = null;

  const loadTransaction = async (seedPayment: PaymentRecord) => {
    seq += 1;
    const currentSeq = seq;
    open = true;
    activeTransactionId = seedPayment.transactionId;

    callbacks.onOpenChange(true);
    callbacks.onPaymentChange(seedPayment);
    callbacks.onErrorChange(null);
    callbacks.onLoadingChange(true);

    try {
      const fresh = await fetchPaymentByTransactionId(seedPayment.transactionId);
      if (!open || currentSeq !== seq) return null;
      callbacks.onPaymentChange(fresh);
      callbacks.onErrorChange(null);
      return fresh;
    } catch (err) {
      if (!open || currentSeq !== seq) return null;
      callbacks.onErrorChange(
        err instanceof Error ? err.message : "Failed to load payment details.",
      );
      return null;
    } finally {
      if (open && currentSeq === seq) {
        callbacks.onLoadingChange(false);
      }
    }
  };

  const retry = async (currentSeed: PaymentRecord | null) => {
    if (!currentSeed && !activeTransactionId) return null;
    if (currentSeed) {
      return loadTransaction(currentSeed);
    }
    return null;
  };

  const close = () => {
    seq += 1;
    open = false;
    activeTransactionId = null;
    callbacks.onOpenChange(false);
    callbacks.onLoadingChange(false);
    callbacks.onErrorChange(null);
    callbacks.onPaymentChange(null);
  };

  return {
    openWithRecord: loadTransaction,
    retry,
    close,
  };
}

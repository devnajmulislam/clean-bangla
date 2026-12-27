import type { PaymentRecord } from "@/types/payment";

export type PaymentResultUiState =
  | "PAID"
  | "PENDING"
  | "CANCELLED"
  | "FAILED"
  | "UNVERIFIED";

export interface DerivePaymentResultStateInput {
  payment: Pick<PaymentRecord, "status"> | null;
  lookupFailed: boolean;
  hasTranId: boolean;
  queryStatus: string | null;
}

/**
 * Resolves the user-facing payment result state from verified backend data.
 *
 * Security rules:
 * - URL query parameters must NEVER independently confirm payment success (`PAID`).
 * - Backend `INITIATED` maps to `PENDING`.
 * - Failed lookups or missing verified records default safely to `UNVERIFIED`
 *   so the UI never falsely claims "No charges were applied".
 */
export function derivePaymentResultState({
  payment,
  lookupFailed,
  hasTranId,
  queryStatus,
}: DerivePaymentResultStateInput): PaymentResultUiState {
  if (payment) {
    switch (payment.status) {
      case "PAID":
        return "PAID";
      case "INITIATED":
      case "PENDING":
        return "PENDING";
      case "CANCELLED":
        return "CANCELLED";
      case "FAILED":
        return "FAILED";
    }
  }

  if (lookupFailed || hasTranId) {
    return "UNVERIFIED";
  }

  const normalizedQuery = queryStatus?.trim().toLowerCase();
  if (normalizedQuery === "pending") {
    return "PENDING";
  }
  if (normalizedQuery === "cancelled") {
    return "CANCELLED";
  }
  if (normalizedQuery === "failed") {
    return "FAILED";
  }

  // Including normalizedQuery === "success" without backend proof -> UNVERIFIED.
  return "UNVERIFIED";
}

export interface PaymentResultDisplayCopy {
  title: string;
  description: string;
  badgeLabel: string;
}

export function getPaymentResultDisplayCopy(
  state: PaymentResultUiState,
  hasVerifiedRecord: boolean,
): PaymentResultDisplayCopy {
  switch (state) {
    case "PAID":
      return {
        title: "Payment Verified",
        description:
          "Your payment has been verified by our server and your pickup request is marked PAID.",
        badgeLabel: "PAID",
      };
    case "PENDING":
      return {
        title: "Payment Pending",
        description:
          "Your payment is awaiting gateway confirmation. Do not pay again — checking for updates.",
        badgeLabel: "PENDING",
      };
    case "CANCELLED":
      return {
        title: "Payment Cancelled",
        description: hasVerifiedRecord
          ? "The payment attempt was cancelled and was not completed. You can retry anytime from your request details."
          : "No transaction reference was confirmed. Check Payment History before trying again.",
        badgeLabel: "CANCELLED",
      };
    case "FAILED":
      return {
        title: "Payment Failed",
        description: hasVerifiedRecord
          ? "The payment attempt failed verification and was not marked PAID. You may safely retry from your request details."
          : "The payment could not be confirmed. Check Payment History before initiating another attempt.",
        badgeLabel: "FAILED",
      };
    case "UNVERIFIED":
      return {
        title: "Payment Status Unverified",
        description:
          "We could not confirm your payment status yet. Please do not initiate another payment until you retry verification or check Payment History.",
        badgeLabel: "UNVERIFIED",
      };
  }
}

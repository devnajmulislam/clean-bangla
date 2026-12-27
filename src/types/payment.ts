export type PaymentRecordStatus =
  | "INITIATED"
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "CANCELLED";

export interface PaymentRecord {
  id: string;
  transactionId: string;
  requestId: string;
  requestNumber: string;
  customerId: string;
  amount: number;
  currency: string;
  status: PaymentRecordStatus;
  gateway: string;
  paymentMethod?: string | null;
  bankTranId: string | null;
  cardType: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InitiatePaymentResponse {
  gatewayUrl: string;
  transactionId: string;
  amount: number;
  currency: string;
}

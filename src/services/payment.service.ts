import { apiFetch } from "@/services/api";
import type {
  InitiatePaymentResponse,
  PaymentRecord,
  PaymentRecordStatus,
} from "@/types/payment";
import type { ApiResponse } from "@/types/user";
import type { PaginatedResponse } from "@/types/wasteCategory";

export async function initiatePayment(
  requestId: string,
): Promise<InitiatePaymentResponse> {
  const res = await apiFetch<ApiResponse<InitiatePaymentResponse>>(
    "/payments/initiate",
    {
      method: "POST",
      body: JSON.stringify({ requestId }),
    },
  );
  if (!res.data) {
    throw new Error("Failed to initialize payment session");
  }
  return res.data;
}

export async function listMyPayments(params?: {
  status?: PaymentRecordStatus;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<PaymentRecord>> {
  const sp = new URLSearchParams();
  if (params?.status) sp.set("status", params.status);
  if (params?.page) sp.set("page", String(params.page));
  if (params?.limit) sp.set("limit", String(params.limit));
  const qs = sp.toString();

  return apiFetch<PaginatedResponse<PaymentRecord>>(
    `/payments/my-payments${qs ? `?${qs}` : ""}`,
    { method: "GET" },
  );
}

export async function getMyPaymentByTransactionId(
  transactionId: string,
): Promise<PaymentRecord> {
  const res = await apiFetch<ApiResponse<PaymentRecord>>(
    `/payments/my-payments/${encodeURIComponent(transactionId)}`,
    { method: "GET" },
  );
  if (!res.data) {
    throw new Error("Payment transaction not found");
  }
  return res.data;
}

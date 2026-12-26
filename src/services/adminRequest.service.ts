import { apiFetch } from "@/services/api";
import type {
  AdminAnalytics,
  AdminCollectionRequestDetails,
  AdminRequestsResponse,
  ListAdminRequestsParams,
} from "@/types/adminRequest";
import type { ApiResponse } from "@/types/user";

export async function getAdminAnalytics(params?: {
  startDate?: string;
  endDate?: string;
}): Promise<AdminAnalytics> {
  const searchParams = new URLSearchParams();
  if (params?.startDate) searchParams.set("startDate", params.startDate);
  if (params?.endDate) searchParams.set("endDate", params.endDate);
  const qs = searchParams.toString();

  const res = await apiFetch<ApiResponse<AdminAnalytics>>(
    `/admin/collection-requests/analytics${qs ? `?${qs}` : ""}`,
    { method: "GET" },
  );
  if (!res.data) {
    throw new Error("Failed to load admin analytics");
  }
  return res.data;
}

export async function listAdminRequests(
  params: ListAdminRequestsParams = {},
): Promise<AdminRequestsResponse> {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set("search", params.search);
  if (params.requestStatus) {
    searchParams.set("requestStatus", params.requestStatus);
  }
  if (params.paymentStatus) {
    searchParams.set("paymentStatus", params.paymentStatus);
  }
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

  const qs = searchParams.toString();
  return apiFetch<AdminRequestsResponse>(
    `/admin/collection-requests${qs ? `?${qs}` : ""}`,
    { method: "GET" },
  );
}

export async function getAdminRequestById(
  id: string,
): Promise<AdminCollectionRequestDetails> {
  const res = await apiFetch<ApiResponse<AdminCollectionRequestDetails>>(
    `/admin/collection-requests/${id}`,
    { method: "GET" },
  );
  if (!res.data) {
    throw new Error("Collection request not found");
  }
  return res.data;
}

export async function approveAdminRequest(
  id: string,
  note?: string,
): Promise<AdminCollectionRequestDetails> {
  const res = await apiFetch<ApiResponse<AdminCollectionRequestDetails>>(
    `/admin/collection-requests/${id}/approve`,
    {
      method: "PATCH",
      body: JSON.stringify(note ? { note } : {}),
    },
  );
  if (!res.data) {
    throw new Error("Failed to approve request");
  }
  return res.data;
}

export async function rejectAdminRequest(
  id: string,
  rejectionReason: string,
): Promise<AdminCollectionRequestDetails> {
  const res = await apiFetch<ApiResponse<AdminCollectionRequestDetails>>(
    `/admin/collection-requests/${id}/reject`,
    {
      method: "PATCH",
      body: JSON.stringify({ rejectionReason }),
    },
  );
  if (!res.data) {
    throw new Error("Failed to reject request");
  }
  return res.data;
}

export async function assignOperatorToRequest(
  id: string,
  operatorId: string,
): Promise<AdminCollectionRequestDetails> {
  const res = await apiFetch<ApiResponse<AdminCollectionRequestDetails>>(
    `/admin/collection-requests/${id}/assign`,
    {
      method: "PATCH",
      body: JSON.stringify({ operatorId }),
    },
  );
  if (!res.data) {
    throw new Error("Failed to assign operator");
  }
  return res.data;
}

export async function reassignOperatorOnRequest(
  id: string,
  operatorId: string,
): Promise<AdminCollectionRequestDetails> {
  const res = await apiFetch<ApiResponse<AdminCollectionRequestDetails>>(
    `/admin/collection-requests/${id}/reassign`,
    {
      method: "PATCH",
      body: JSON.stringify({ operatorId }),
    },
  );
  if (!res.data) {
    throw new Error("Failed to reassign operator");
  }
  return res.data;
}

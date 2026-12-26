import { apiFetch } from "@/services/api";
import type {
  CreateOperatorPayload,
  CreateOperatorResponse,
  Operator,
  OperatorDetailsResponse,
  UpdateOperatorPayload,
} from "@/types/operator";
import type { ApiResponse } from "@/types/user";

export async function listOperators(): Promise<Operator[]> {
  const response = await apiFetch<ApiResponse<Operator[]>>("/operators", {
    method: "GET",
  });
  return response.data ?? [];
}

export async function getOperatorById(id: string): Promise<Operator> {
  const response = await apiFetch<ApiResponse<Operator>>(`/operators/${id}`, {
    method: "GET",
  });
  if (!response.data) {
    throw new Error("Operator not found");
  }
  return response.data;
}

export async function createOperator(
  payload: CreateOperatorPayload,
): Promise<CreateOperatorResponse> {
  const response = await apiFetch<ApiResponse<CreateOperatorResponse>>(
    "/operators",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  if (!response.data) {
    throw new Error("Failed to create operator");
  }
  return response.data;
}

export async function updateOperator(
  id: string,
  payload: UpdateOperatorPayload,
): Promise<Operator> {
  const response = await apiFetch<ApiResponse<Operator>>(`/operators/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  if (!response.data) {
    throw new Error("Failed to update operator");
  }
  return response.data;
}

export async function updateOperatorStatus(
  id: string,
  isActive: boolean,
): Promise<Operator> {
  const response = await apiFetch<ApiResponse<Operator>>(
    `/operators/${id}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    },
  );
  if (!response.data) {
    throw new Error("Failed to update operator status");
  }
  return response.data;
}

export async function deleteOperator(id: string): Promise<void> {
  await apiFetch<ApiResponse<void>>(`/operators/${id}`, {
    method: "DELETE",
  });
}

export async function getOperatorDetails(
  id: string,
): Promise<OperatorDetailsResponse> {
  const response = await apiFetch<ApiResponse<OperatorDetailsResponse>>(
    `/operators/${id}/details`,
    { method: "GET" },
  );
  if (!response.data) {
    throw new Error("Operator details not found");
  }
  return response.data;
}

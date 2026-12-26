import { apiFetch } from "@/services/api";
import type {
  CreateServiceAreaPayload,
  ServiceArea,
  UpdateServiceAreaPayload,
} from "@/types/serviceArea";
import type { ApiResponse } from "@/types/user";
import type { PaginatedResponse } from "@/types/wasteCategory";

export interface ListServiceAreasParams {
  search?: string;
  city?: string;
  district?: string;
  isActive?: "true" | "false";
  page?: number;
  limit?: number;
  sortBy?: "name" | "city" | "district" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export async function listAdminServiceAreas(
  params: ListServiceAreasParams = {},
): Promise<PaginatedResponse<ServiceArea>> {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set("search", params.search);
  if (params.city) searchParams.set("city", params.city);
  if (params.district) searchParams.set("district", params.district);
  if (params.isActive) searchParams.set("isActive", params.isActive);
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

  const qs = searchParams.toString();
  return apiFetch<PaginatedResponse<ServiceArea>>(
    `/service-areas${qs ? `?${qs}` : ""}`,
    { method: "GET" },
  );
}

export async function createServiceArea(
  payload: CreateServiceAreaPayload,
): Promise<ServiceArea> {
  const response = await apiFetch<ApiResponse<ServiceArea>>("/service-areas", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!response.data) {
    throw new Error("Failed to create service area");
  }
  return response.data;
}

export async function updateServiceArea(
  id: string,
  payload: UpdateServiceAreaPayload,
): Promise<ServiceArea> {
  const response = await apiFetch<ApiResponse<ServiceArea>>(
    `/service-areas/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  if (!response.data) {
    throw new Error("Failed to update service area");
  }
  return response.data;
}

export async function updateServiceAreaStatus(
  id: string,
  isActive: boolean,
): Promise<ServiceArea> {
  const response = await apiFetch<ApiResponse<ServiceArea>>(
    `/service-areas/${id}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    },
  );
  if (!response.data) {
    throw new Error("Failed to update service area status");
  }
  return response.data;
}

export async function deleteServiceArea(id: string): Promise<void> {
  await apiFetch<ApiResponse<void>>(`/service-areas/${id}`, {
    method: "DELETE",
  });
}

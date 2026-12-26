import { apiFetch, getAuthToken } from "@/services/api";
import type {
  ApiResponse,
  UpdateProfilePayload,
  UserProfile,
} from "@/types/user";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

export async function getMyProfile(): Promise<UserProfile> {
  const response = await apiFetch<ApiResponse<UserProfile>>("/users/me", {
    method: "GET",
  });

  if (!response.data) {
    throw new Error("Profile data was not returned");
  }

  return response.data;
}

export async function updateMyProfile(
  payload: UpdateProfilePayload,
): Promise<UserProfile> {
  const response = await apiFetch<ApiResponse<UserProfile>>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

  if (!response.data) {
    throw new Error("Updated profile data was not returned");
  }

  return response.data;
}

export async function uploadMyAvatar(file: File): Promise<UserProfile> {
  const token = await getAuthToken();
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`${API_BASE_URL}/users/me/avatar`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const payload = (await response.json().catch(() => ({}))) as ApiResponse<
    UserProfile
  >;
  if (!response.ok || !payload.data) {
    throw new Error(payload.message ?? "Failed to upload profile image");
  }

  return payload.data;
}

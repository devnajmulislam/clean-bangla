import { apiFetch, apiUpload } from "@/services/api";
import type {
  ApiResponse,
  UpdateProfilePayload,
  UserProfile,
} from "@/types/user";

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

export async function uploadMyAvatar(
  file: File,
  rawBaseUrl?: string,
): Promise<UserProfile> {
  return apiUpload<UserProfile>("/users/me/avatar", file, {
    method: "PATCH",
    fallbackMessage: "Failed to upload profile image",
    rawBaseUrl,
  });
}

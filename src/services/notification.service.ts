import { apiFetch } from "@/services/api";
import type { NotificationItem } from "@/types/notification";
import type { ApiResponse } from "@/types/user";
import type { PaginatedResponse } from "@/types/wasteCategory";

export async function listMyNotifications(
  page = 1,
  limit = 15,
): Promise<PaginatedResponse<NotificationItem>> {
  return apiFetch<PaginatedResponse<NotificationItem>>(
    `/notifications?page=${page}&limit=${limit}`,
    { method: "GET" },
  );
}

export async function getUnreadNotificationCount(): Promise<number> {
  const res = await apiFetch<ApiResponse<{ unreadCount: number }>>(
    "/notifications/unread-count",
    { method: "GET" },
  );
  return res.data?.unreadCount ?? 0;
}

export async function markNotificationAsRead(
  id: string,
): Promise<NotificationItem> {
  const res = await apiFetch<ApiResponse<NotificationItem>>(
    `/notifications/${id}/read`,
    { method: "PATCH" },
  );
  if (!res.data) {
    throw new Error("Failed to mark notification as read");
  }
  return res.data;
}

export async function markAllNotificationsAsRead(): Promise<void> {
  await apiFetch<ApiResponse<{ modifiedCount: number }>>(
    "/notifications/read-all",
    { method: "PATCH" },
  );
}

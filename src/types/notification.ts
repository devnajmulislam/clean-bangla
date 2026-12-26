export type NotificationType =
  | "REQUEST_APPROVED"
  | "REQUEST_REJECTED"
  | "OPERATOR_ASSIGNED"
  | "OPERATOR_REASSIGNED"
  | "STATUS_UPDATE"
  | "PAYMENT"
  | "SYSTEM";

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedRequestId: string | null;
  isRead: boolean;
  createdAt: string;
}

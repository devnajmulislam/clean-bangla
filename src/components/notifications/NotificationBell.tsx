"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getUnreadNotificationCount,
  listMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "@/services/notification.service";
import type { NotificationItem } from "@/types/notification";

interface NotificationBellProps {
  userRole: string;
}

function getRequestHref(role: string, requestId: string): string {
  if (role === "ADMIN") return `/admin/requests/${requestId}`;
  if (role === "OPERATOR") return `/operator/requests/${requestId}`;
  return `/dashboard/requests/${requestId}`;
}

export function NotificationBell({ userRole }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchCount() {
      try {
        const count = await getUnreadNotificationCount();
        if (active) setUnreadCount(count);
      } catch {
        // Ignore transient count fetch errors
      }
    }

    fetchCount();
    return () => {
      active = false;
    };
  }, []);

  const handleOpen = async () => {
    setOpen(true);
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [listRes, count] = await Promise.all([
        listMyNotifications(1, 20),
        getUnreadNotificationCount(),
      ]);
      setNotifications(listRes.data);
      setUnreadCount(count);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load notifications.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkRead = async (item: NotificationItem) => {
    if (item.isRead) return;
    try {
      const updated = await markNotificationAsRead(item.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? updated : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update notification.",
      );
    }
  };

  const handleMarkAllRead = async () => {
    setIsMarkingAll(true);
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to mark all as read.",
      );
    } finally {
      setIsMarkingAll(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleOpen}
        aria-label="Notifications"
        className="relative px-2"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-between pr-6">
              <DialogTitle>Notifications</DialogTitle>
              {unreadCount > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleMarkAllRead}
                  disabled={isMarkingAll}
                  className="h-7 gap-1 text-xs"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </Button>
              )}
            </div>
            <DialogDescription>
              Updates about your pickup requests and assignments.
            </DialogDescription>
          </DialogHeader>

          {errorMessage && (
            <p className="text-sm text-destructive">{errorMessage}</p>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No notifications yet.
            </p>
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-md border p-3 text-sm ${
                    item.isRead
                      ? "border-border bg-background"
                      : "border-emerald-600/30 bg-emerald-50/40 dark:bg-emerald-950/20"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{item.title}</span>
                        {!item.isRead && (
                          <Badge className="bg-emerald-600 text-[10px] text-white">
                            New
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.message}
                      </p>
                      <div className="flex items-center gap-3 pt-1">
                        <span className="text-[11px] text-muted-foreground">
                          {new Date(item.createdAt).toLocaleString()}
                        </span>
                        {item.relatedRequestId && (
                          <Link
                            href={getRequestHref(
                              userRole,
                              item.relatedRequestId,
                            )}
                            onClick={() => {
                              handleMarkRead(item);
                              setOpen(false);
                            }}
                            className="text-xs font-medium text-emerald-600 hover:underline"
                          >
                            View Request
                          </Link>
                        )}
                      </div>
                    </div>

                    {!item.isRead && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleMarkRead(item)}
                        aria-label="Mark as read"
                        className="h-7 px-2"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

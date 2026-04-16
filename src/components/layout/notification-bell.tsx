"use client";

import { useEffect, useState, useCallback } from "react";
import { Bell, Check, Trash2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useSocket } from "@/components/providers/socket-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  targetId: string | null;
  targetType: string | null;
  createdAt: string;
}

export function NotificationBell() {
  const { fetchWithAuth } = useAuth();
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await fetchWithAuth<{
        notifications: Notification[];
        unreadCount: number;
      }>("/notifications?limit=10");
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      // ignore
    }
  }, [fetchWithAuth]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Listen for real-time notifications via Socket.io
  useEffect(() => {
    if (!socket) return;
    const handler = () => {
      setUnreadCount((prev) => prev + 1);
      loadNotifications();
    };
    socket.on("notification", handler);
    return () => {
      socket.off("notification", handler);
    };
  }, [socket, loadNotifications]);

  const markAsRead = async (ids: string[]) => {
    try {
      await fetchWithAuth("/notifications", {
        method: "PATCH",
        body: JSON.stringify({ notificationIds: ids }),
      });
      setUnreadCount((prev) => Math.max(0, prev - ids.length));
      setNotifications((prev) =>
        prev.map((n) => (ids.includes(n.id) ? { ...n, isRead: true } : n))
      );
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await fetchWithAuth("/notifications", {
        method: "PATCH",
        body: JSON.stringify({ markAllRead: true }),
      });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await fetchWithAuth(`/notifications?id=${id}`, { method: "DELETE" });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      loadNotifications();
    } catch {
      // ignore
    }
  };

  const typeIcon: Record<string, string> = {
    TASK_MATCHED: "🎯",
    TASK_COMPLETED: "✅",
    TASK_STATUS_CHANGED: "📋",
    TEAM_INVITE: "📨",
    TEAM_JOINED: "👥",
    SKILL_REVIEW: "⭐",
    ACHIEVEMENT_UNLOCKED: "🏆",
    TIER_PROMOTED: "🎖️",
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger className="relative inline-flex size-8 items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 outline-none">
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-gray-900">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-sm font-semibold">Notifications</span>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" className="h-auto p-1 text-xs text-amber-500" onClick={markAllRead}>
              Mark all read
            </Button>
          )}
        </div>
        <DropdownMenuSeparator />
        {notifications.length === 0 ? (
          <DropdownMenuItem disabled className="text-sm text-muted-foreground">
            No new notifications
          </DropdownMenuItem>
        ) : (
          notifications.slice(0, 8).map((n) => (
            <DropdownMenuItem
              key={n.id}
              className="flex items-start gap-2 px-3 py-2 text-sm"
              onSelect={(e) => e.preventDefault()}
            >
              <span className="mt-0.5 shrink-0">{typeIcon[n.type] ?? "🔔"}</span>
              <div className="min-w-0 flex-1">
                <p className={`truncate ${n.isRead ? "text-gray-500" : "font-medium text-gray-900 dark:text-white"}`}>
                  {n.title}
                </p>
                <p className="truncate text-xs text-gray-400">{n.message}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                {!n.isRead && (
                  <button
                    className="rounded p-0.5 text-gray-400 hover:text-green-400"
                    onClick={() => markAsRead([n.id])}
                  >
                    <Check className="size-3" />
                  </button>
                )}
                <button
                  className="rounded p-0.5 text-gray-400 hover:text-red-400"
                  onClick={() => deleteNotification(n.id)}
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

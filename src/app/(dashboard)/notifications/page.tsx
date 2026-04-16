"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Trash2 } from "lucide-react";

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

export default function NotificationsPage() {
  const { fetchWithAuth } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await fetchWithAuth<{
        notifications: Notification[];
        unreadCount: number;
      }>("/notifications?limit=50");
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [fetchWithAuth]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAsRead = async (ids: string[]) => {
    await fetchWithAuth("/notifications", {
      method: "PATCH",
      body: JSON.stringify({ notificationIds: ids }),
    });
    setUnreadCount((prev) => Math.max(0, prev - ids.length));
    setNotifications((prev) =>
      prev.map((n) => (ids.includes(n.id) ? { ...n, isRead: true } : n))
    );
  };

  const markAllRead = async () => {
    await fetchWithAuth("/notifications", {
      method: "PATCH",
      body: JSON.stringify({ markAllRead: true }),
    });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const deleteNotification = async (id: string) => {
    await fetchWithAuth(`/notifications?id=${id}`, { method: "DELETE" });
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    loadNotifications();
  };

  const clearRead = async () => {
    await fetchWithAuth("/notifications", { method: "DELETE" });
    setNotifications((prev) => prev.filter((n) => !n.isRead));
    loadNotifications();
  };

  if (loading) return <p className="text-gray-500 dark:text-gray-400">Loading notifications...</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Notifications</h1>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""}` : "All caught up!"}
          </p>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <Button variant="outline" onClick={markAllRead}>
              <Check className="mr-2 size-4" /> Mark all read
            </Button>
          )}
          <Button variant="outline" onClick={clearRead} className="text-red-400 hover:text-red-300">
            <Trash2 className="mr-2 size-4" /> Clear read
          </Button>
        </div>
      </div>

      <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
        <CardHeader>
          <CardTitle className="text-lg text-gray-900 dark:text-white">All Notifications</CardTitle>
        </CardHeader>
        <CardContent>
          {notifications.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No notifications yet.</p>
          ) : (
            <div className="space-y-2">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start gap-3 rounded-lg border px-4 py-3 ${
                    n.isRead
                      ? "border-gray-200 dark:border-gray-800"
                      : "border-amber-500/30 bg-amber-500/5 dark:border-amber-500/20"
                  }`}
                >
                  <span className="mt-0.5 text-lg">{typeIcon[n.type] ?? "🔔"}</span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm ${n.isRead ? "text-gray-500 dark:text-gray-400" : "font-medium text-gray-900 dark:text-white"}`}>
                      {n.title}
                    </p>
                    <p className="mt-0.5 text-sm text-gray-400">{n.message}</p>
                    <p className="mt-1 text-xs text-gray-500">{new Date(n.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {!n.isRead && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-green-400 hover:text-green-300"
                        onClick={() => markAsRead([n.id])}
                      >
                        <Check className="size-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-red-400 hover:text-red-300"
                      onClick={() => deleteNotification(n.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import {
  type Activity,
  type ActivityAction,
  actionLabels,
} from "@/types/reputation";
import {
  CheckCircle,
  FilePlus,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Package,
  Download,
  Users,
} from "lucide-react";

const actionIcons: Record<ActivityAction, typeof CheckCircle> = {
  TASK_COMPLETED: CheckCircle,
  TASK_PUBLISHED: FilePlus,
  REVIEW_RECEIVED_POSITIVE: ThumbsUp,
  REVIEW_RECEIVED_NEGATIVE: ThumbsDown,
  REVIEW_GIVEN: MessageSquare,
  SKILL_PUBLISHED: Package,
  SKILL_INSTALLED: Download,
  TEAM_JOINED: Users,
};

const actionColors: Record<ActivityAction, string> = {
  TASK_COMPLETED: "text-green-400",
  TASK_PUBLISHED: "text-blue-400",
  REVIEW_RECEIVED_POSITIVE: "text-amber-400",
  REVIEW_RECEIVED_NEGATIVE: "text-red-400",
  REVIEW_GIVEN: "text-purple-400",
  SKILL_PUBLISHED: "text-cyan-400",
  SKILL_INSTALLED: "text-teal-400",
  TEAM_JOINED: "text-indigo-400",
};

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

interface ActivityFeedProps {
  activities: Activity[];
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
  if (activities.length === 0) {
    return (
      <p className="text-sm text-gray-500 dark:text-gray-400">
        No recent activity.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {activities.map((activity) => {
        const Icon = actionIcons[activity.action] ?? CheckCircle;
        return (
          <div
            key={activity.id}
            className="flex items-center gap-3 rounded-lg border border-gray-100 px-3 py-2 dark:border-gray-800"
          >
            <div
              className={`flex size-8 shrink-0 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 ${actionColors[activity.action]}`}
            >
              <Icon className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                {actionLabels[activity.action]}
              </p>
            </div>
            <span className="shrink-0 text-xs text-gray-500">
              {relativeTime(activity.createdAt)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TaskStatusBadge } from "./task-status-badge";
import { type Task } from "@/types/task";
import { Clock, Users, Coins } from "lucide-react";

const priorityLabels: Record<number, string> = {
  1: "Low",
  2: "Medium",
  3: "High",
  4: "Critical",
  5: "Urgent",
};

const priorityColors: Record<number, string> = {
  1: "text-gray-400",
  2: "text-blue-400",
  3: "text-amber-400",
  4: "text-orange-400",
  5: "text-red-400",
};

export function TaskCard({ task }: { task: Task }) {
  const totalRoles = task.roleRequirements.reduce((sum, r) => sum + r.headcount, 0);
  const filledRoles = task.roleRequirements.reduce((sum, r) => sum + r.filledCount, 0);

  return (
    <Link href={`/tasks/${task.id}`}>
      <Card className="border-gray-200 bg-white transition-shadow hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-medium text-gray-900 dark:text-white">{task.title}</h3>
            <TaskStatusBadge status={task.status} />
          </div>

          <p className="mt-1 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
            {task.description}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <Coins className="size-3" />
              {task.category}
            </span>
            {task.priority > 1 && (
              <span className={`flex items-center gap-1 ${priorityColors[task.priority] ?? ""}`}>
                {priorityLabels[task.priority] ?? `P${task.priority}`}
              </span>
            )}
            {totalRoles > 0 && (
              <span className="flex items-center gap-1">
                <Users className="size-3" />
                {filledRoles}/{totalRoles} roles
              </span>
            )}
            {task.deadlineAt && (
              <span className="flex items-center gap-1">
                <Clock className="size-3" />
                {new Date(task.deadlineAt).toLocaleDateString()}
              </span>
            )}
          </div>

          {task.bountyAmount != null && task.bountyAmount > 0 && (
            <div className="mt-2 text-sm font-medium text-amber-500">
              {task.bountyCurrency ?? "$"}{task.bountyAmount.toLocaleString()} bounty
            </div>
          )}

          {task.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {task.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {task.tags.length > 3 && (
                <Badge variant="outline" className="text-xs text-gray-400">
                  +{task.tags.length - 3}
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}

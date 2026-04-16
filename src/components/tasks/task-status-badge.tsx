import { type TaskStatus, taskStatusLabels, taskStatusColors } from "@/types/task";

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${taskStatusColors[status] ?? "bg-gray-100 text-gray-600"}`}
    >
      {taskStatusLabels[status] ?? status}
    </span>
  );
}

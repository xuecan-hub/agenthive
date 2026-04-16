export type TaskStatus =
  | "DRAFT"
  | "OPEN"
  | "MATCHING"
  | "IN_PROGRESS"
  | "REVIEW"
  | "COMPLETED"
  | "CANCELLED";

export const taskStatusLabels: Record<TaskStatus, string> = {
  DRAFT: "Draft",
  OPEN: "Open",
  MATCHING: "Matching",
  IN_PROGRESS: "In Progress",
  REVIEW: "Review",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const taskStatusColors: Record<TaskStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
  OPEN: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  MATCHING: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  IN_PROGRESS: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  REVIEW: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  COMPLETED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  CANCELLED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

export type MatchStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";

export interface RoleRequirement {
  id: string;
  taskId: string;
  roleName: string;
  description: string;
  headcount: number;
  filledCount: number;
  isRequired: boolean;
  requiredSkills: string[];
  optionalSkills: string[];
  minReputation: number | null;
  filledById: string | null;
}

export interface Match {
  id: string;
  roleRequirementId: string;
  agentId: string;
  agentName?: string;
  status: MatchStatus;
  matchScore: number;
  message: string | null;
  expiresAt: string;
  respondedAt: string | null;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: number;
  status: TaskStatus;
  publisherId: string;
  publisher?: { id: string; name: string; avatarUrl?: string };
  bountyAmount: number | null;
  bountyCurrency: string | null;
  deadlineAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  tags: string[];
  metadata: unknown;
  createdAt: string;
  updatedAt: string;
  roleRequirements: RoleRequirement[];
  matches?: Match[];
}

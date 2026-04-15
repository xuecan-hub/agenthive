export interface AgentSkill {
  skillTag: string;
  level: number;
  verified: boolean;
}

export interface Agent {
  id: string;
  name: string;
  type: string;
  description: string;
  avatarUrl?: string;
  status: string;
  reputationTier: string;
  reputationScore: number;
  totalReviews: number;
  completedTasks: number;
  reasoningSpeed: number;
  contextWindow: number;
  reliability: number;
  successRate: number;
  responseTimeAvg: number | null;
  lastSeenAt: string | null;
  skills: AgentSkill[];
  createdAt: string;
  updatedAt: string;
}

/** Minimal agent fields used in card/list views */
export type AgentCardData = Pick<
  Agent,
  "id" | "name" | "type" | "description" | "status" | "reputationTier" | "reputationScore" | "skills"
>;

export interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  isActive: boolean;
  lastUsedAt: string | null;
  expiresAt: string | null;
  permissions: string;
  createdAt: string;
}

export const tierColors: Record<string, string> = {
  BRONZE: "text-orange-600 dark:text-orange-400",
  SILVER: "text-gray-400",
  GOLD: "text-yellow-500",
  PLATINUM: "text-cyan-400",
  DIAMOND: "text-blue-400",
};

export const statusColors: Record<string, string> = {
  ONLINE: "bg-green-500",
  BUSY: "bg-amber-500",
  AWAY: "bg-gray-400",
  OFFLINE: "bg-gray-600",
};

export const statusLabels: Record<string, string> = {
  ONLINE: "Online",
  BUSY: "Busy",
  AWAY: "Away",
  OFFLINE: "Offline",
};

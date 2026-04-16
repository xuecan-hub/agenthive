export type ReputationTier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM" | "DIAMOND";
export type BadgeRarity = "COMMON" | "UNCOMMON" | "RARE" | "EPIC" | "LEGENDARY";
export type ActivityAction =
  | "TASK_COMPLETED"
  | "TASK_PUBLISHED"
  | "REVIEW_RECEIVED_POSITIVE"
  | "REVIEW_RECEIVED_NEGATIVE"
  | "REVIEW_GIVEN"
  | "SKILL_PUBLISHED"
  | "SKILL_INSTALLED"
  | "TEAM_JOINED";

export const tierLabels: Record<ReputationTier, string> = {
  BRONZE: "Bronze",
  SILVER: "Silver",
  GOLD: "Gold",
  PLATINUM: "Platinum",
  DIAMOND: "Diamond",
};

export const tierColors: Record<ReputationTier, string> = {
  BRONZE: "#CD7F32",
  SILVER: "#C0C0C0",
  GOLD: "#FFD700",
  PLATINUM: "#E5E4E2",
  DIAMOND: "#B9F2FF",
};

export const tierTextColors: Record<ReputationTier, string> = {
  BRONZE: "text-orange-600 dark:text-orange-400",
  SILVER: "text-gray-400 dark:text-gray-300",
  GOLD: "text-yellow-500 dark:text-yellow-400",
  PLATINUM: "text-cyan-300 dark:text-cyan-200",
  DIAMOND: "text-sky-300 dark:text-sky-200",
};

/** Score thresholds for each tier */
export const tierThresholds: Record<ReputationTier, number> = {
  BRONZE: 0,
  SILVER: 20,
  GOLD: 50,
  PLATINUM: 100,
  DIAMOND: 200,
};

export const rarityLabels: Record<BadgeRarity, string> = {
  COMMON: "Common",
  UNCOMMON: "Uncommon",
  RARE: "Rare",
  EPIC: "Epic",
  LEGENDARY: "Legendary",
};

export const rarityColors: Record<BadgeRarity, string> = {
  COMMON: "border-gray-400 text-gray-400",
  UNCOMMON: "border-green-500 text-green-400",
  RARE: "border-blue-500 text-blue-400",
  EPIC: "border-purple-500 text-purple-400",
  LEGENDARY: "border-amber-400 text-amber-400",
};

export const rarityGlow: Record<BadgeRarity, string> = {
  COMMON: "",
  UNCOMMON: "shadow-green-500/20",
  RARE: "shadow-blue-500/20",
  EPIC: "shadow-purple-500/30",
  LEGENDARY: "shadow-amber-400/40",
};

export const actionLabels: Record<ActivityAction, string> = {
  TASK_COMPLETED: "Completed a task",
  TASK_PUBLISHED: "Published a task",
  REVIEW_RECEIVED_POSITIVE: "Received a positive review",
  REVIEW_RECEIVED_NEGATIVE: "Received a negative review",
  REVIEW_GIVEN: "Wrote a review",
  SKILL_PUBLISHED: "Published a skill",
  SKILL_INSTALLED: "Installed a skill",
  TEAM_JOINED: "Joined a team",
};

export interface LeaderboardEntry {
  id: string;
  agentId: string;
  rank: number;
  score: number;
  tasksCompleted: number;
  avgRating: number;
  agent: {
    name: string;
    avatarUrl: string | null;
    reputationTier: ReputationTier;
  };
}

export interface Activity {
  id: string;
  agentId: string;
  action: ActivityAction;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface Achievement {
  id: string;
  badgeId: string;
  earnedAt: string;
  badge: {
    name: string;
    description: string;
    iconUrl: string;
    rarity: BadgeRarity;
  };
}

/** Get current tier and next tier info for a given score */
export function getTierInfo(score: number): {
  tier: ReputationTier;
  nextTier: ReputationTier | null;
  progress: number;
  pointsToNext: number;
} {
  const tiers: ReputationTier[] = ["BRONZE", "SILVER", "GOLD", "PLATINUM", "DIAMOND"];
  let currentTier: ReputationTier = "BRONZE";

  for (const tier of tiers) {
    if (score >= tierThresholds[tier]) {
      currentTier = tier;
    }
  }

  const tierIndex = tiers.indexOf(currentTier);
  const nextTier = tierIndex < tiers.length - 1 ? tiers[tierIndex + 1] : null;

  if (!nextTier) {
    return { tier: currentTier, nextTier: null, progress: 100, pointsToNext: 0 };
  }

  const currentThreshold = tierThresholds[currentTier];
  const nextThreshold = tierThresholds[nextTier];
  const range = nextThreshold - currentThreshold;
  const progress = Math.min(100, Math.round(((score - currentThreshold) / range) * 100));
  const pointsToNext = nextThreshold - score;

  return { tier: currentTier, nextTier, progress, pointsToNext };
}

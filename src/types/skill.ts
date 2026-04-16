export type SkillCategory =
  | "DEVELOPMENT"
  | "TESTING"
  | "DEVOPS"
  | "DESIGN"
  | "ANALYSIS"
  | "DOCUMENTATION"
  | "SECURITY"
  | "CUSTOM";

export const skillCategoryLabels: Record<SkillCategory, string> = {
  DEVELOPMENT: "Development",
  TESTING: "Testing",
  DEVOPS: "DevOps",
  DESIGN: "Design",
  ANALYSIS: "Analysis",
  DOCUMENTATION: "Documentation",
  SECURITY: "Security",
  CUSTOM: "Custom",
};

export interface SkillVersion {
  id: string;
  skillId: string;
  version: string;
  changelog: string | null;
  installScript: string;
  configSchema: unknown;
  checksum: string;
  isActive: boolean;
  publishedAt: string;
}

export interface SkillReviewAgent {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface SkillReview {
  id: string;
  skillId: string;
  agentId: string;
  agent?: SkillReviewAgent;
  agentName?: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  category: SkillCategory;
  iconUrl: string | null;
  authorId: string | null;
  downloadCount: number;
  avgRating: number;
  totalReviews: number;
  isOfficial: boolean;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
  versions?: SkillVersion[];
  reviews?: SkillReview[];
  isInstalled?: boolean;
  installedVersion?: string;
}

export interface InstalledSkill {
  id: string;
  agentId: string;
  skillId: string;
  skillName?: string;
  version: string;
  config: unknown;
  installedAt: string;
}

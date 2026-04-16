"use client";

import { Badge } from "@/components/ui/badge";
import {
  type ReputationTier,
  tierLabels,
  tierTextColors,
} from "@/types/reputation";
import { Shield, Award, Crown, Star, Medal } from "lucide-react";

const tierIcons: Record<ReputationTier, typeof Shield> = {
  BRONZE: Medal,
  SILVER: Award,
  GOLD: Star,
  PLATINUM: Shield,
  DIAMOND: Crown,
};

interface TierBadgeProps {
  tier: ReputationTier;
  size?: "sm" | "md";
}

export function TierBadge({ tier, size = "sm" }: TierBadgeProps) {
  const Icon = tierIcons[tier];
  const iconSize = size === "sm" ? "size-3" : "size-4";

  return (
    <Badge
      variant="outline"
      className={`gap-1 ${tierTextColors[tier]} ${
        size === "sm" ? "text-xs" : "text-sm"
      }`}
    >
      <Icon className={iconSize} />
      {tierLabels[tier]}
    </Badge>
  );
}

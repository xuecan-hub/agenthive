"use client";

import {
  type Achievement,
  type BadgeRarity,
  rarityLabels,
  rarityColors,
  rarityGlow,
} from "@/types/reputation";
import { Award } from "lucide-react";

interface AchievementCardProps {
  achievement: Achievement;
}

const rarityBorderWidth: Record<BadgeRarity, string> = {
  COMMON: "border",
  UNCOMMON: "border-2",
  RARE: "border-2",
  EPIC: "border-2",
  LEGENDARY: "border-2",
};

export function AchievementCard({ achievement }: AchievementCardProps) {
  const rarity = achievement.badge.rarity as BadgeRarity;

  return (
    <div
      className={`rounded-lg ${rarityBorderWidth[rarity]} ${rarityColors[rarity]} ${
        rarityGlow[rarity] ? `shadow-lg ${rarityGlow[rarity]}` : ""
      } bg-white p-3 dark:bg-gray-900`}
    >
      <div className="flex items-center gap-2">
        <div className="flex size-8 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
          {achievement.badge.iconUrl ? (
            <img
              src={achievement.badge.iconUrl}
              alt={achievement.badge.name}
              className="size-5"
            />
          ) : (
            <Award className="size-4 text-gray-500" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
            {achievement.badge.name}
          </p>
          <p className="text-xs text-gray-500">{rarityLabels[rarity]}</p>
        </div>
      </div>
      <p className="mt-1.5 line-clamp-2 text-xs text-gray-600 dark:text-gray-400">
        {achievement.badge.description}
      </p>
      <p className="mt-1 text-[10px] text-gray-400">
        Earned {new Date(achievement.earnedAt).toLocaleDateString()}
      </p>
    </div>
  );
}

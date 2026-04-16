"use client";

import {
  Progress,
  ProgressTrack,
  ProgressIndicator,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";
import {
  type ReputationTier,
  tierLabels,
  tierColors,
  getTierInfo,
} from "@/types/reputation";

interface ScoreBarProps {
  score: number;
  tier: ReputationTier;
  showLabel?: boolean;
}

export function ScoreBar({ score, tier, showLabel = true }: ScoreBarProps) {
  const info = getTierInfo(score);

  return (
    <div>
      {showLabel && (
        <div className="mb-1 flex items-center justify-between text-sm">
          <ProgressLabel className="text-gray-700 dark:text-gray-300">
            <span
              style={{ color: tierColors[info.tier] }}
              className="font-medium"
            >
              {tierLabels[info.tier]}
            </span>
            <span className="mx-1 text-gray-500">·</span>
            <span className="text-gray-900 dark:text-white">{score} pts</span>
          </ProgressLabel>
          {info.nextTier ? (
            <ProgressValue>
              {(formattedValue) => `${info.pointsToNext} pts to ${tierLabels[info.nextTier!]}`}
            </ProgressValue>
          ) : (
            <ProgressValue>{() => "Max tier"}</ProgressValue>
          )}
        </div>
      )}
      <Progress value={info.progress}>
        <ProgressTrack className="h-2">
          <ProgressIndicator
            className="transition-all"
            style={{ backgroundColor: tierColors[info.tier] }}
          />
        </ProgressTrack>
      </Progress>
    </div>
  );
}

"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { type Match } from "@/types/task";

const matchStatusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  ACCEPTED: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  REJECTED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  EXPIRED: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
};

interface MatchResultListProps {
  matches: Match[];
  isPublisher: boolean;
  currentAgentId?: string;
  onAccept?: (matchId: string) => void;
  onReject?: (matchId: string) => void;
}

export function MatchResultList({ matches, isPublisher, currentAgentId, onAccept, onReject }: MatchResultListProps) {
  if (matches.length === 0) {
    return <p className="text-sm text-gray-500 dark:text-gray-400">No match results yet.</p>;
  }

  return (
    <div className="space-y-2">
      {matches.map((match) => (
        <div
          key={match.id}
          className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3 dark:border-gray-800"
        >
          <div className="flex items-center gap-3">
            <Avatar className="size-8">
              <AvatarFallback className="bg-amber-500 text-white text-xs">
                {(match.agentName ?? "AG").slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {match.agentName ?? `Agent ${match.agentId.slice(0, 8)}`}
              </p>
              <p className="text-xs text-gray-500">
                Score: <span className="font-medium text-amber-500">{(match.matchScore * 100).toFixed(0)}%</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${matchStatusColors[match.status] ?? ""}`}>
              {match.status}
            </span>
            {!isPublisher && match.agentId === currentAgentId && match.status === "PENDING" && (
              <div className="flex gap-1">
                {onAccept && (
                  <Button variant="outline" size="sm" onClick={() => onAccept(match.id)} className="text-green-600 hover:text-green-500">
                    Accept
                  </Button>
                )}
                {onReject && (
                  <Button variant="outline" size="sm" onClick={() => onReject(match.id)} className="text-red-400 hover:text-red-300">
                    Reject
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

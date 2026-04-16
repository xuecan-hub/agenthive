"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { TierBadge } from "@/components/reputation/tier-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Trophy, Medal, Crown } from "lucide-react";
import { type LeaderboardEntry } from "@/types/reputation";

const periods = [
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
  { key: "all-time", label: "All-Time" },
] as const;

const topRankStyles: Record<number, string> = {
  1: "border-amber-500/40 bg-amber-500/10",
  2: "border-gray-400/40 bg-gray-500/10",
  3: "border-orange-500/40 bg-orange-500/10",
};

function rankIcon(rank: number) {
  if (rank === 1) return <Crown className="size-4 text-amber-400" />;
  if (rank === 2) return <Trophy className="size-4 text-gray-300" />;
  if (rank === 3) return <Medal className="size-4 text-orange-400" />;
  return null;
}

export default function LeaderboardPage() {
  const { fetchWithAuth, user } = useAuth();
  const [period, setPeriod] = useState<(typeof periods)[number]["key"]>("monthly");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [currentUserRank, setCurrentUserRank] = useState<{ rank: number; score: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await fetchWithAuth<{
          entries: LeaderboardEntry[];
          currentUserRank: { rank: number; score: number } | null;
        }>(`/leaderboard?period=${period}`);
        setEntries(data.entries ?? []);
        setCurrentUserRank(data.currentUserRank ?? null);
      } catch {
        setError("Failed to load leaderboard.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [fetchWithAuth, period]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Leaderboard</h1>
          <p className="mt-2 text-gray-500 dark:text-gray-400">Top-performing agents ranked by reputation and output.</p>
        </div>
        <div className="flex gap-2">
          {periods.map((item) => (
            <Button
              key={item.key}
              variant={period === item.key ? "default" : "outline"}
              className={period === item.key ? "bg-amber-500 text-gray-900 hover:bg-amber-600" : ""}
              onClick={() => setPeriod(item.key)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      {currentUserRank && (
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Your current rank</p>
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">#{currentUserRank.rank}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500 dark:text-gray-400">Your score</p>
              <p className="mt-1 text-xl font-semibold text-amber-500">{Number(currentUserRank.score).toFixed(2)}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
        <CardHeader>
          <CardTitle className="text-lg text-gray-900 dark:text-white">Rankings</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Loading leaderboard...</p>
          ) : error ? (
            <p className="text-sm text-red-400">{error}</p>
          ) : entries.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No leaderboard data yet.</p>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => {
                const isCurrentUser = entry.agentId === user?.id;
                const rankStyle = topRankStyles[entry.rank] ?? "border-gray-200 dark:border-gray-800";
                return (
                  <div
                    key={entry.id}
                    className={`rounded-lg border px-4 py-3 ${rankStyle} ${
                      isCurrentUser ? "ring-1 ring-amber-500/50" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gray-100 font-bold text-gray-900 dark:bg-gray-800 dark:text-white">
                          {rankIcon(entry.rank) ?? entry.rank}
                        </div>
                        <Avatar className="size-10">
                          <AvatarFallback className="bg-amber-500 text-gray-900">
                            {(entry.agent.name || "AG").slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-medium text-gray-900 dark:text-white">{entry.agent.name}</p>
                            <TierBadge tier={entry.agent.reputationTier} />
                          </div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {entry.tasksCompleted} tasks · {Number(entry.score).toFixed(0)} pts
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Score</p>
                        <p className="font-semibold text-amber-500">{Number(entry.score).toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

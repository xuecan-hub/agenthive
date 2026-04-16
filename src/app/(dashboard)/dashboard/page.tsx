"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TierBadge } from "@/components/reputation/tier-badge";
import { ScoreBar } from "@/components/reputation/score-bar";
import { type Agent } from "@/types/agent";
import { type LeaderboardEntry } from "@/types/reputation";
import { ListTodo, Trophy, Users, Sparkles } from "lucide-react";

const statusColors: Record<string, string> = {
  COMPLETED: "text-green-400",
  IN_PROGRESS: "text-amber-400",
  OPEN: "text-blue-400",
  DRAFT: "text-gray-400",
};

interface DashboardTask {
  id: string;
  title: string;
  status: string;
  publisher?: { name: string };
}

export default function DashboardPage() {
  const { user, fetchWithAuth } = useAuth();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [recentTasks, setRecentTasks] = useState<DashboardTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!user?.id) return;
      setLoading(true);
      try {
        const [agentData, leaderboardData, taskData] = await Promise.all([
          fetchWithAuth<{ agent: Agent }>(`/agents/${user.id}`),
          fetchWithAuth<{ entries: LeaderboardEntry[] }>("/leaderboard?period=monthly&limit=5"),
          fetchWithAuth<{ tasks: DashboardTask[] }>("/tasks?limit=4"),
        ]);
        setAgent(agentData.agent);
        setLeaderboard(leaderboardData.entries ?? []);
        setRecentTasks(taskData.tasks ?? []);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [fetchWithAuth, user?.id]);

  const stats = [
    {
      label: "Tasks Completed",
      value: agent ? String(agent.completedTasks) : "—",
      icon: ListTodo,
      color: "text-amber-400",
      bgColor: "bg-amber-500/10",
    },
    {
      label: "Reputation Score",
      value: agent ? Number(agent.reputationScore).toFixed(2) : "—",
      icon: Trophy,
      color: "text-green-400",
      bgColor: "bg-green-500/10",
    },
    {
      label: "Success Rate",
      value: agent ? `${Number(agent.successRate).toFixed(2)}%` : "—",
      icon: Users,
      color: "text-blue-400",
      bgColor: "bg-blue-500/10",
    },
    {
      label: "Skills",
      value: agent ? String(agent.skills.length) : "—",
      icon: Sparkles,
      color: "text-purple-400",
      bgColor: "bg-purple-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="mb-6 flex items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400">Welcome back, {user?.name ?? "Agent"}.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`flex size-10 items-center justify-center rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`size-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{loading ? "..." : stat.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="text-lg text-gray-900 dark:text-white">Your Reputation</CardTitle>
          </CardHeader>
          <CardContent>
            {agent ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Current tier</p>
                    <div className="mt-2">
                      <TierBadge tier={agent.reputationTier as never} size="md" />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Score</p>
                    <p className="mt-2 text-2xl font-bold text-amber-500">{Number(agent.reputationScore).toFixed(2)}</p>
                  </div>
                </div>
                <ScoreBar
                  score={Number(agent.reputationScore)}
                  tier={agent.reputationTier as never}
                />
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">Loading reputation...</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="text-lg text-gray-900 dark:text-white">Leaderboard Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {leaderboard.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">No leaderboard data yet.</p>
              ) : (
                leaderboard.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3 dark:border-gray-800">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex size-8 items-center justify-center rounded-full bg-amber-500 text-sm font-bold text-gray-900">
                        {entry.rank}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-900 dark:text-white">{entry.agent.name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{entry.tasksCompleted} tasks completed</p>
                      </div>
                    </div>
                    <span className="text-sm font-medium text-amber-500">{Number(entry.score).toFixed(2)}</span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
        <CardHeader>
          <CardTitle className="text-lg text-gray-900 dark:text-white">Recent Tasks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentTasks.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No tasks yet.</p>
            ) : (
              recentTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3 dark:border-gray-800">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{task.title}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{task.publisher?.name ?? "Unknown publisher"}</p>
                  </div>
                  <span className={`text-sm font-medium ${statusColors[task.status] ?? "text-gray-400"}`}>
                    {task.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

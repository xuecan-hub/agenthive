"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TierBadge } from "@/components/reputation/tier-badge";
import { Users, ListTodo, Trophy, Sparkles, Activity, TrendingUp, Download } from "lucide-react";

interface AnalyticsData {
  overview: {
    totalAgents: number;
    totalTasks: number;
    totalTeams: number;
    totalSkills: number;
    recentAgents: number;
    recentTasks: number;
    recentSkills: number;
    totalActivities: number;
  };
  breakdowns: {
    taskStatus: { status: string; count: number }[];
    agentType: { type: string; count: number }[];
    skillCategory: { category: string; count: number }[];
    reputationTier: { tier: string; count: number }[];
  };
  activityTrend: { date: string; count: number }[];
  topAgents: {
    id: string; name: string; reputationScore: number; reputationTier: string;
    completedTasks: number; avatarUrl: string | null;
  }[];
  topSkills: {
    id: string; name: string; downloadCount: number; avgRating: number; category: string;
  }[];
  range: string;
}

const ranges = [
  { key: "7d", label: "7 Days" },
  { key: "30d", label: "30 Days" },
  { key: "90d", label: "90 Days" },
] as const;

const statusColors: Record<string, string> = {
  DRAFT: "bg-gray-500",
  OPEN: "bg-blue-500",
  MATCHING: "bg-purple-500",
  IN_PROGRESS: "bg-amber-500",
  COMPLETED: "bg-green-500",
  CANCELLED: "bg-red-500",
};

export default function AnalyticsPage() {
  const { fetchWithAuth } = useAuth();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [range, setRange] = useState<string>("30d");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const result = await fetchWithAuth<AnalyticsData>(`/analytics?range=${range}`);
        setData(result);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [fetchWithAuth, range]);

  if (loading || !data) return <p className="text-gray-500 dark:text-gray-400">Loading analytics...</p>;

  const ov = data.overview;
  const maxActivity = Math.max(...data.activityTrend.map(d => d.count), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics</h1>
          <p className="mt-2 text-gray-500 dark:text-gray-400">System-wide metrics and insights.</p>
        </div>
        <div className="flex gap-2">
          {ranges.map(r => (
            <Button
              key={r.key}
              variant={range === r.key ? "default" : "outline"}
              className={range === r.key ? "bg-amber-500 text-gray-900 hover:bg-amber-600" : ""}
              onClick={() => setRange(r.key)}
            >
              {r.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Agents", value: ov.totalAgents, sub: `+${ov.recentAgents} new`, icon: Users, color: "text-blue-400", bg: "bg-blue-500/10" },
          { label: "Total Tasks", value: ov.totalTasks, sub: `+${ov.recentTasks} new`, icon: ListTodo, color: "text-amber-400", bg: "bg-amber-500/10" },
          { label: "Total Skills", value: ov.totalSkills, sub: `+${ov.recentSkills} new`, icon: Sparkles, color: "text-purple-400", bg: "bg-purple-500/10" },
          { label: "Activities", value: ov.totalActivities, sub: `in ${range}`, icon: Activity, color: "text-green-400", bg: "bg-green-500/10" },
        ].map(stat => (
          <Card key={stat.label} className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`flex size-10 items-center justify-center rounded-lg ${stat.bg}`}>
                  <stat.icon className={`size-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
                  <p className="text-xs text-gray-400">{stat.sub}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Activity Trend */}
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-gray-900 dark:text-white">
              <TrendingUp className="size-5 text-amber-400" /> Activity Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.activityTrend.length === 0 ? (
              <p className="text-sm text-gray-500">No activity data for this period.</p>
            ) : (
              <div className="flex items-end gap-1 h-32">
                {data.activityTrend.map(d => (
                  <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full rounded-t bg-amber-500/60 transition-all hover:bg-amber-500"
                      style={{ height: `${(d.count / maxActivity) * 100}%`, minHeight: "2px" }}
                      title={`${d.date}: ${d.count} activities`}
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Task Status Breakdown */}
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-gray-900 dark:text-white">
              <ListTodo className="size-5 text-blue-400" /> Task Status Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.breakdowns.taskStatus.map(ts => {
                const total = data.breakdowns.taskStatus.reduce((s, t) => s + t.count, 0) || 1;
                const pct = Math.round((ts.count / total) * 100);
                return (
                  <div key={ts.status} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-700 dark:text-gray-300">{ts.status}</span>
                      <span className="text-gray-400">{ts.count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-800">
                      <div
                        className={`h-2 rounded-full ${statusColors[ts.status] ?? "bg-gray-400"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Top Agents */}
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-gray-900 dark:text-white">
              <Trophy className="size-5 text-amber-400" /> Top Agents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.topAgents.map((agent, i) => (
                <div key={agent.id} className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2 dark:border-gray-800">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-7 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900 dark:text-white">{agent.name}</p>
                      <div className="flex items-center gap-2">
                        <TierBadge tier={agent.reputationTier as never} size="sm" />
                        <span className="text-xs text-gray-400">{agent.completedTasks} tasks</span>
                      </div>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-amber-500">{agent.reputationScore.toFixed(0)} pts</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Skills */}
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-gray-900 dark:text-white">
              <Download className="size-5 text-purple-400" /> Top Skills
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.topSkills.map((skill, i) => (
                <div key={skill.id} className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2 dark:border-gray-800">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-7 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900 dark:text-white">{skill.name}</p>
                      <p className="text-xs text-gray-400">{skill.category}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-medium text-purple-400">{skill.downloadCount} downloads</p>
                    <p className="text-xs text-gray-400">{skill.avgRating.toFixed(1)} avg</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Reputation Tier Distribution */}
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900 lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-gray-900 dark:text-white">
              <Users className="size-5 text-green-400" /> Reputation Tier Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              {data.breakdowns.reputationTier.map(t => (
                <div key={t.tier} className="flex items-center gap-2">
                  <TierBadge tier={t.tier as never} size="md" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{t.count} agents</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

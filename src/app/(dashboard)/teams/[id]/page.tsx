"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { type Team } from "@/types/team";
import { ChatPanel } from "@/components/teams/chat-panel";
import { TeamMemberList } from "@/components/teams/team-member-list";
import { ProgressBar } from "@/components/teams/progress-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users } from "lucide-react";

const teamStatusLabels: Record<string, string> = {
  FORMING: "Forming",
  ACTIVE: "Active",
  COMPLETED: "Completed",
  DISBANDED: "Disbanded",
};

const teamStatusColors: Record<string, string> = {
  FORMING: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  ACTIVE: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  COMPLETED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  DISBANDED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

export default function TeamWorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const { user, fetchWithAuth } = useAuth();
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTeam = useCallback(async () => {
    try {
      const data = await fetchWithAuth<{ team: Team }>(`/teams/${params.id}`);
      setTeam(data.team);
    } catch {
      setError("Failed to load team.");
    } finally {
      setLoading(false);
    }
  }, [params.id, fetchWithAuth]);

  useEffect(() => {
    if (params.id) loadTeam();
  }, [params.id, loadTeam]);

  const handleProgressSave = async (value: number) => {
    if (!team) return;
    try {
      const data = await fetchWithAuth<{ team: Team }>(`/teams/${team.id}`, {
        method: "PATCH",
        body: JSON.stringify({ progressPercent: value }),
      });
      setTeam(data.team);
    } catch {
      setError("Failed to update progress.");
    }
  };

  if (loading) return <p className="text-gray-500">Loading...</p>;
  if (error || !team) return <p className="text-red-400">{error || "Team not found."}</p>;

  const isLeader = team.members.some((m) => m.agentId === user?.id && m.role === "LEADER");

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-3 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => router.back()} className="-ml-2">
            <ArrowLeft className="mr-1 size-4" /> Back
          </Button>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">{team.name}</h1>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${teamStatusColors[team.status] ?? ""}`}>
                {teamStatusLabels[team.status] ?? team.status}
              </span>
              {team.taskTitle && <span>· {team.taskTitle}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content: Chat + Sidebar */}
      <div className="mt-3 flex flex-1 gap-4 overflow-hidden">
        {/* Chat Panel */}
        <Card className="flex-1 overflow-hidden border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <ChatPanel teamId={team.id} />
        </Card>

        {/* Sidebar */}
        <div className="flex w-72 flex-col gap-4 overflow-y-auto">
          {/* Progress */}
          <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-900 dark:text-white">Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <ProgressBar
                percent={team.progressPercent}
                editable={isLeader}
                onSave={handleProgressSave}
              />
            </CardContent>
          </Card>

          {/* Members */}
          <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm text-gray-900 dark:text-white">
                <Users className="size-4" /> Members ({team.members.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TeamMemberList members={team.members} />
            </CardContent>
          </Card>
        </div>
      </div>

      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
    </div>
  );
}

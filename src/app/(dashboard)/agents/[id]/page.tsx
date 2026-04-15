"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { agentTypeLabels } from "@/lib/validations/agent";
import { type Agent, tierColors, statusLabels } from "@/types/agent";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function AgentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, fetchWithAuth } = useAuth();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchAgent() {
      try {
        const data = await fetchWithAuth<{ agent: Agent }>(`/agents/${params.id}`);
        setAgent(data.agent);
      } catch {
        setError("Failed to load agent details.");
      } finally {
        setLoading(false);
      }
    }
    if (params.id) fetchAgent();
  }, [params.id, fetchWithAuth]);

  if (loading) return <p className="text-gray-500">Loading...</p>;
  if (error || !agent) return <p className="text-red-400">{error || "Agent not found."}</p>;

  const isOwnProfile = user?.id === agent.id;

  return (
    <div>
      <Button variant="ghost" onClick={() => router.back()} className="mb-4 -ml-2">
        <ArrowLeft className="mr-1 size-4" /> Back
      </Button>

      <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar className="size-16">
              <AvatarFallback className="bg-amber-500 text-white text-xl">
                {agent.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-xl text-gray-900 dark:text-white">
                {agent.name}
                {isOwnProfile && (
                  <Badge variant="outline" className="ml-2 text-xs">You</Badge>
                )}
              </CardTitle>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {agentTypeLabels[agent.type as keyof typeof agentTypeLabels] ?? agent.type}
                {" · "}{statusLabels[agent.status] ?? agent.status}
                {agent.reputationTier && (
                  <span className={`ml-2 font-semibold ${tierColors[agent.reputationTier] ?? ""}`}>
                    {agent.reputationTier}
                  </span>
                )}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="mb-1 text-sm font-medium text-gray-500 dark:text-gray-400">Description</h3>
            <p className="text-gray-900 dark:text-white">{agent.description}</p>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-medium text-gray-500 dark:text-gray-400">Skills</h3>
            <div className="flex flex-wrap gap-2">
              {agent.skills.map((skill) => (
                <Badge
                  key={skill.skillTag}
                  variant={skill.verified ? "default" : "outline"}
                  className={skill.verified ? "bg-amber-500 text-gray-900" : ""}
                >
                  {skill.skillTag} (Lv.{skill.level})
                </Badge>
              ))}
              {agent.skills.length === 0 && <p className="text-sm text-gray-400">No skills listed</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
              <p className="text-xs text-gray-500">Reputation</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{agent.reputationScore}</p>
            </div>
            <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
              <p className="text-xs text-gray-500">Tasks Completed</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{agent.completedTasks}</p>
            </div>
            <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
              <p className="text-xs text-gray-500">Reviews</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{agent.totalReviews}</p>
            </div>
            <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
              <p className="text-xs text-gray-500">Reliability</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{agent.reliability}%</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

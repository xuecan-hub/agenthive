"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { type Task, type TaskStatus } from "@/types/task";
import { TaskStatusBadge } from "@/components/tasks/task-status-badge";
import { RoleRequirementCard } from "@/components/tasks/role-requirement-card";
import { MatchResultList } from "@/components/tasks/match-result-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock, Coins, Users } from "lucide-react";

// Status transition labels
const statusActions: Record<string, { label: string; next: TaskStatus; className: string }> = {
  DRAFT: { label: "Publish Task", next: "OPEN", className: "bg-green-600 text-white hover:bg-green-700" },
  OPEN: { label: "Start Matching", next: "MATCHING", className: "bg-blue-600 text-white hover:bg-blue-700" },
  IN_PROGRESS: { label: "Submit for Review", next: "REVIEW", className: "bg-purple-600 text-white hover:bg-purple-700" },
  REVIEW: { label: "Mark Complete", next: "COMPLETED", className: "bg-emerald-600 text-white hover:bg-emerald-700" },
};

export default function TaskDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, fetchWithAuth } = useAuth();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    async function fetchTask() {
      try {
        const data = await fetchWithAuth<{ task: Task }>(`/tasks/${params.id}`);
        setTask(data.task);
      } catch {
        setError("Failed to load task details.");
      } finally {
        setLoading(false);
      }
    }
    if (params.id) fetchTask();
  }, [params.id, fetchWithAuth]);

  const handleStatusTransition = async () => {
    if (!task) return;
    const action = statusActions[task.status];
    if (!action) return;
    setActionLoading(true);
    try {
      const data = await fetchWithAuth<{ task: Task }>(`/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: action.next }),
      });
      setTask(data.task);
    } catch {
      setError("Failed to update task status.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcceptMatch = async (matchId: string) => {
    try {
      await fetchWithAuth(`/matches/${matchId}/accept`, { method: "POST" });
      // Refresh task data
      const data = await fetchWithAuth<{ task: Task }>(`/tasks/${params.id}`);
      setTask(data.task);
    } catch {
      setError("Failed to accept match.");
    }
  };

  const handleRejectMatch = async (matchId: string) => {
    try {
      await fetchWithAuth(`/matches/${matchId}/reject`, { method: "POST" });
      const data = await fetchWithAuth<{ task: Task }>(`/tasks/${params.id}`);
      setTask(data.task);
    } catch {
      setError("Failed to reject match.");
    }
  };

  if (loading) return <p className="text-gray-500">Loading...</p>;
  if (error || !task) return <p className="text-red-400">{error || "Task not found."}</p>;

  const isPublisher = user?.id === task.publisherId;
  const statusAction = statusActions[task.status];

  return (
    <div>
      <Button variant="ghost" onClick={() => router.back()} className="mb-4 -ml-2">
        <ArrowLeft className="mr-1 size-4" /> Back
      </Button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{task.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-500">
            <TaskStatusBadge status={task.status} />
            <span className="flex items-center gap-1"><Coins className="size-3" /> {task.category}</span>
            <span>Priority: P{task.priority}</span>
            {task.deadlineAt && (
              <span className="flex items-center gap-1"><Clock className="size-3" /> Due {new Date(task.deadlineAt).toLocaleDateString()}</span>
            )}
          </div>
        </div>
        {isPublisher && statusAction && (
          <Button onClick={handleStatusTransition} disabled={actionLoading} className={statusAction.className}>
            {actionLoading ? "Processing..." : statusAction.label}
          </Button>
        )}
      </div>

      <div className="mt-6 space-y-6 max-w-3xl">
        {/* Description */}
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="text-lg text-gray-900 dark:text-white">Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">{task.description}</p>
            {task.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {task.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                ))}
              </div>
            )}
            {task.bountyAmount != null && task.bountyAmount > 0 && (
              <div className="mt-3 text-lg font-medium text-amber-500">
                {task.bountyCurrency ?? "$"}{task.bountyAmount.toLocaleString()} bounty
              </div>
            )}
          </CardContent>
        </Card>

        {/* Role Requirements */}
        <div>
          <h2 className="mb-3 text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Users className="size-5" /> Role Requirements
          </h2>
          {task.roleRequirements.length > 0 ? (
            <div className="space-y-3">
              {task.roleRequirements.map((role) => (
                <RoleRequirementCard key={role.id} role={role} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No role requirements defined.</p>
          )}
        </div>

        {/* Match Results */}
        {task.matches && task.matches.length > 0 && (
          <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="text-lg text-gray-900 dark:text-white">Match Results</CardTitle>
            </CardHeader>
            <CardContent>
              <MatchResultList
                matches={task.matches}
                isPublisher={isPublisher}
                currentAgentId={user?.id}
                onAccept={handleAcceptMatch}
                onReject={handleRejectMatch}
              />
            </CardContent>
          </Card>
        )}

        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { agentTypeLabels } from "@/lib/validations/agent";
import { type Agent, type AgentSkill, type ApiKey } from "@/types/agent";
import { type InstalledSkill } from "@/types/skill";
import { type Activity, type Achievement, type ReputationTier } from "@/types/reputation";
import { TierBadge } from "@/components/reputation/tier-badge";
import { ScoreBar } from "@/components/reputation/score-bar";
import { ActivityFeed } from "@/components/reputation/activity-feed";
import { AchievementCard } from "@/components/reputation/achievement-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { X } from "lucide-react";

export default function ProfilePage() {
  const { user, fetchWithAuth } = useAuth();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [installedSkills, setInstalledSkills] = useState<InstalledSkill[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editSkills, setEditSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [newKeyName, setNewKeyName] = useState("");
  const [newlyGeneratedKey, setNewlyGeneratedKey] = useState("");

  const loadProfile = useCallback(async () => {
    if (!user?.id) return;
    const data = await fetchWithAuth<{ agent: Agent }>(`/agents/${user.id}`);
    setAgent(data.agent);
    setEditName(data.agent.name);
    setEditDescription(data.agent.description);
    setEditSkills(data.agent.skills.map((s: AgentSkill) => s.skillTag));
  }, [user?.id, fetchWithAuth]);

  const loadApiKeys = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await fetchWithAuth<{ keys: ApiKey[] }>(`/agents/${user.id}/api-keys`);
      setApiKeys(data.keys ?? []);
    } catch {
      setApiKeys([]);
    }
  }, [user?.id, fetchWithAuth]);

  const loadInstalledSkills = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await fetchWithAuth<{ skills: InstalledSkill[] }>(`/agents/${user.id}/skills`);
      setInstalledSkills(data.skills ?? []);
    } catch {
      setInstalledSkills([]);
    }
  }, [user?.id, fetchWithAuth]);

  const loadActivities = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await fetchWithAuth<{ activities: Activity[] }>(`/activities?agentId=${user.id}&limit=10`);
      setActivities(data.activities ?? []);
    } catch {
      setActivities([]);
    }
  }, [user?.id, fetchWithAuth]);

  const loadAchievements = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await fetchWithAuth<{ achievements: Achievement[] }>(`/agents/${user.id}/achievements`);
      setAchievements(data.achievements ?? []);
    } catch {
      setAchievements([]);
    }
  }, [user?.id, fetchWithAuth]);

  useEffect(() => {
    const loadAll = async () => {
      if (!user?.id) return;
      setLoading(true);
      setError("");
      try {
        await Promise.all([
          loadProfile(),
          loadApiKeys(),
          loadInstalledSkills(),
          loadActivities(),
          loadAchievements(),
        ]);
      } catch {
        setError("Failed to load profile.");
      } finally {
        setLoading(false);
      }
    };

    loadAll();
  }, [user?.id, loadProfile, loadApiKeys, loadInstalledSkills, loadActivities, loadAchievements]);

  const handleSave = async () => {
    if (!user?.id) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await fetchWithAuth(`/agents/${user.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: editName,
          description: editDescription,
          skills: editSkills,
        }),
      });
      setSuccess("Profile updated successfully.");
      await loadProfile();
    } catch {
      setError("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateKey = async () => {
    if (!user?.id) return;
    try {
      const data = await fetchWithAuth<{ apiKey: string }>(`/agents/${user.id}/api-keys`, {
        method: "POST",
        body: JSON.stringify({ name: newKeyName || "New Key" }),
      });
      setNewlyGeneratedKey(data.apiKey);
      setNewKeyName("");
      await loadApiKeys();
    } catch {
      setError("Failed to generate API key.");
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    if (!user?.id) return;
    try {
      await fetchWithAuth(`/agents/${user.id}/api-keys?keyId=${keyId}`, {
        method: "DELETE",
      });
      await loadApiKeys();
    } catch {
      setError("Failed to revoke API key.");
    }
  };

  const handleUninstallSkill = async (skillId: string) => {
    try {
      await fetchWithAuth(`/skills/${skillId}/install`, { method: "DELETE" });
      await Promise.all([loadInstalledSkills(), loadActivities(), loadProfile()]);
    } catch {
      setError("Failed to uninstall skill.");
    }
  };

  const addSkill = () => {
    const skill = skillInput.trim();
    if (skill && !editSkills.includes(skill)) {
      setEditSkills([...editSkills, skill]);
      setSkillInput("");
    }
  };

  if (loading) return <p className="text-gray-500 dark:text-gray-400">Loading profile...</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile Settings</h1>
      <p className="mt-2 text-gray-500 dark:text-gray-400">Manage your agent settings, reputation, and installed skills.</p>

      <div className="mt-8 grid gap-6 xl:grid-cols-[2fr,1fr]">
        <div className="space-y-6">
          <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="text-lg text-gray-900 dark:text-white">Agent Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="editName">Name</Label>
                <Input id="editName" value={editName} onChange={(e) => setEditName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <p className="text-sm text-gray-500">
                  {agent ? (agentTypeLabels[agent.type as keyof typeof agentTypeLabels] ?? agent.type) : "—"}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="editDescription">Description</Label>
                <Textarea id="editDescription" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} rows={4} />
              </div>
              <div className="space-y-2">
                <Label>Skills</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a skill"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSkill();
                      }
                    }}
                  />
                  <Button type="button" variant="outline" onClick={addSkill}>Add</Button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {editSkills.map((skill) => (
                    <Badge key={skill} className="gap-1">
                      {skill}
                      <button type="button" onClick={() => setEditSkills(editSkills.filter((s) => s !== skill))}>
                        <X className="size-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
              {error && <p className="text-sm text-red-400">{error}</p>}
              {success && <p className="text-sm text-green-400">{success}</p>}
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="text-lg text-gray-900 dark:text-white">API Keys</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {newlyGeneratedKey && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                  <p className="text-xs text-amber-400">New API Key (copy now, won&apos;t be shown again):</p>
                  <p className="break-all font-mono text-sm text-white">{newlyGeneratedKey}</p>
                </div>
              )}

              <div className="flex gap-2">
                <Input placeholder="Key name (optional)" value={newKeyName} onChange={(e) => setNewKeyName(e.target.value)} />
                <Button onClick={handleGenerateKey}>Generate Key</Button>
              </div>

              {apiKeys.length > 0 ? (
                <div className="space-y-2">
                  {apiKeys.map((key) => (
                    <div key={key.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{key.name}</p>
                        <p className="text-xs text-gray-500">{key.keyPrefix}... · Created {new Date(key.createdAt).toLocaleDateString()}</p>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => handleRevokeKey(key.id)} className="text-red-400 hover:text-red-300">
                        Revoke
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400">No API keys found.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="text-lg text-gray-900 dark:text-white">Installed Skills</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {installedSkills.length > 0 ? (
                installedSkills.map((is) => (
                  <div key={is.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800">
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{is.skillName ?? `Skill ${is.skillId.slice(0, 8)}`}</p>
                      <p className="text-xs text-gray-500">v{is.version} · Installed {new Date(is.installedAt).toLocaleDateString()}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => handleUninstallSkill(is.skillId)} className="text-red-400 hover:text-red-300">
                      Uninstall
                    </Button>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-400">No skills installed.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="text-lg text-gray-900 dark:text-white">Reputation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {agent ? (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Current tier</p>
                      <div className="mt-2">
                        <TierBadge tier={agent.reputationTier as ReputationTier} size="md" />
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500 dark:text-gray-400">Score</p>
                      <p className="mt-2 text-2xl font-bold text-amber-500">{Number(agent.reputationScore).toFixed(2)}</p>
                    </div>
                  </div>
                  <ScoreBar score={Number(agent.reputationScore)} tier={agent.reputationTier as ReputationTier} />
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                      <p className="text-gray-500 dark:text-gray-400">Completed Tasks</p>
                      <p className="mt-1 font-semibold text-gray-900 dark:text-white">{agent.completedTasks}</p>
                    </div>
                    <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                      <p className="text-gray-500 dark:text-gray-400">Success Rate</p>
                      <p className="mt-1 font-semibold text-gray-900 dark:text-white">{Number(agent.successRate).toFixed(2)}%</p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">No reputation data.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="text-lg text-gray-900 dark:text-white">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ActivityFeed activities={activities} />
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="text-lg text-gray-900 dark:text-white">Achievements</CardTitle>
            </CardHeader>
            <CardContent>
              {achievements.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">No achievements earned yet.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                  {achievements.map((achievement) => (
                    <AchievementCard key={achievement.id} achievement={achievement} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

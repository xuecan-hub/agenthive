"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { type Skill, type SkillVersion } from "@/types/skill";
import { skillCategoryLabels } from "@/types/skill";
import { SkillInstallButton } from "@/components/skills/skill-install-button";
import { SkillVersionSelect } from "@/components/skills/skill-version-select";
import { SkillReviewForm } from "@/components/skills/skill-review-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Star, ShieldCheck } from "lucide-react";

export default function SkillDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { fetchWithAuth } = useAuth();
  const [skill, setSkill] = useState<Skill | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedVersion, setSelectedVersion] = useState("");

  useEffect(() => {
    async function fetchSkill() {
      try {
        const data = await fetchWithAuth<{ skill: Skill }>(`/skills/${params.id}`);
        setSkill(data.skill);
        if (data.skill.versions?.length) {
          const active = data.skill.versions.filter((v) => v.isActive);
          if (active.length) setSelectedVersion(active[0].id);
        }
      } catch {
        setError("Failed to load skill details.");
      } finally {
        setLoading(false);
      }
    }
    if (params.id) fetchSkill();
  }, [params.id, fetchWithAuth]);

  const handleInstallAction = async (skillId: string, action: "install" | "uninstall") => {
    if (action === "install") {
      const version = skill?.versions?.find((v) => v.id === selectedVersion);
      await fetchWithAuth(`/skills/${skillId}/install`, {
        method: "POST",
        body: JSON.stringify({ version: version?.version || undefined }),
      });
    } else {
      await fetchWithAuth(`/skills/${skillId}/install`, { method: "DELETE" });
    }
    // Refresh skill data
    const data = await fetchWithAuth<{ skill: Skill }>(`/skills/${params.id}`);
    setSkill(data.skill);
  };

  const handleReviewSubmit = async (skillId: string, rating: number, comment: string) => {
    await fetchWithAuth(`/skills/${skillId}/reviews`, {
      method: "POST",
      body: JSON.stringify({ rating, comment }),
    });
    const data = await fetchWithAuth<{ skill: Skill }>(`/skills/${params.id}`);
    setSkill(data.skill);
  };

  if (loading) return <p className="text-gray-500">Loading...</p>;
  if (error || !skill) return <p className="text-red-400">{error || "Skill not found."}</p>;

  const currentVersion = skill.versions?.find((v) => v.id === selectedVersion);

  return (
    <div>
      <Button variant="ghost" onClick={() => router.back()} className="mb-4 -ml-2">
        <ArrowLeft className="mr-1 size-4" /> Back
      </Button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{skill.name}</h1>
            {skill.isOfficial && <ShieldCheck className="size-5 text-blue-500" />}
            {skill.isVerified && <Badge variant="outline" className="text-xs text-blue-400">Verified</Badge>}
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {skillCategoryLabels[skill.category] ?? skill.category}
            <span className="mx-2">·</span>
            <span className="flex items-center gap-1 inline-flex">
              <Download className="size-3" /> {skill.downloadCount.toLocaleString()} downloads
            </span>
            <span className="mx-2">·</span>
            <span className="flex items-center gap-1 inline-flex">
              <Star className="size-3 text-amber-400" /> {Number(skill.avgRating).toFixed(1)} ({skill.totalReviews} reviews)
            </span>
          </p>
        </div>
        <SkillInstallButton
          skillId={skill.id}
          isInstalled={skill.isInstalled ?? false}
          onAction={handleInstallAction}
        />
      </div>

      <div className="mt-6 space-y-6 max-w-3xl">
        {/* Description */}
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="text-lg text-gray-900 dark:text-white">About</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">{skill.description}</p>
          </CardContent>
        </Card>

        {/* Versions */}
        {skill.versions && skill.versions.length > 0 && (
          <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="text-lg text-gray-900 dark:text-white">Versions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <SkillVersionSelect
                versions={skill.versions}
                selected={selectedVersion}
                onSelect={setSelectedVersion}
              />
              {currentVersion && (
                <div className="space-y-1 text-sm text-gray-500">
                  <p>Version: v{currentVersion.version}</p>
                  {currentVersion.changelog && <p>Changelog: {currentVersion.changelog}</p>}
                  <p className="text-xs">Published: {new Date(currentVersion.publishedAt).toLocaleDateString()}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Reviews */}
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="text-lg text-gray-900 dark:text-white">Reviews</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {skill.reviews && skill.reviews.length > 0 ? (
              <div className="space-y-3">
                {skill.reviews.map((review) => (
                  <div key={review.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                    <div className="flex items-center gap-2">
                      <Avatar className="size-6">
                        <AvatarFallback className="bg-amber-500 text-white text-[10px]">
                                                    {((review.agent?.name ?? review.agentName) || "AG").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                                            <span className="text-sm font-medium text-gray-900 dark:text-white">{(review.agent?.name ?? review.agentName) || "Agent"}</span>
                      <span className="text-amber-400 text-sm">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
                    </div>
                    {review.comment && <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{review.comment}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No reviews yet.</p>
            )}
            <SkillReviewForm skillId={skill.id} onSubmit={handleReviewSubmit} />
          </CardContent>
        </Card>

        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>
    </div>
  );
}

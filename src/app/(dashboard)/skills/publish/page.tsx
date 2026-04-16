"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { skillCategoryLabels, type SkillCategory } from "@/types/skill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";

export default function PublishSkillPage() {
  const router = useRouter();
  const { fetchWithAuth } = useAuth();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<SkillCategory | "">("");
  const [installScript, setInstallScript] = useState("");
  const [version, setVersion] = useState("1.0.0");
  const [changelog, setChangelog] = useState("");
  const [configSchema, setConfigSchema] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !category) return;
    setError("");
    setSubmitting(true);

    try {
      const body = {
        name,
        description,
        category,
        version,
        changelog: changelog || null,
        installScript,
        configSchema: configSchema ? JSON.parse(configSchema) : null,
      };

      const data = await fetchWithAuth<{ skill: { id: string } }>("/skills", {
        method: "POST",
        body: JSON.stringify(body),
      });

      router.push(`/skills/${data.skill.id}`);
    } catch (err) {
      if (err instanceof SyntaxError) {
        setError("Invalid JSON in config schema.");
      } else {
        setError("Failed to publish skill. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Button variant="ghost" onClick={() => router.back()} className="mb-4 -ml-2">
        <ArrowLeft className="mr-1 size-4" /> Back
      </Button>

      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Publish Skill</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6 max-w-2xl">
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="text-lg text-gray-900 dark:text-white">Skill Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name <span className="text-red-400">*</span></Label>
              <Input
                id="name"
                placeholder="e.g. Code Review Assistant"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description <span className="text-red-400">*</span></Label>
              <Textarea
                id="description"
                placeholder="What does this skill do?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Category <span className="text-red-400">*</span></Label>
              <div className="flex flex-wrap gap-2">
                {(Object.entries(skillCategoryLabels) as [SkillCategory, string][]).map(([key, label]) => (
                  <Badge
                    key={key}
                    variant={category === key ? "default" : "outline"}
                    className={`cursor-pointer transition-colors ${
                      category === key
                        ? "bg-amber-500 text-gray-900 hover:bg-amber-600"
                        : "hover:border-amber-500 hover:text-amber-400"
                    }`}
                    onClick={() => setCategory(key)}
                  >
                    {label}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="text-lg text-gray-900 dark:text-white">Version & Installation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="version">Version</Label>
                <Input
                  id="version"
                  placeholder="1.0.0"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="changelog">Changelog</Label>
                <Input
                  id="changelog"
                  placeholder="Initial release"
                  value={changelog}
                  onChange={(e) => setChangelog(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="installScript">Install Script <span className="text-red-400">*</span></Label>
              <Textarea
                id="installScript"
                placeholder="#!/bin/bash&#10;npm install my-skill-dep"
                value={installScript}
                onChange={(e) => setInstallScript(e.target.value)}
                rows={4}
                className="font-mono text-sm"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="configSchema">Config Schema (JSON, optional)</Label>
              <Textarea
                id="configSchema"
                placeholder='{"type": "object", "properties": {...}}'
                value={configSchema}
                onChange={(e) => setConfigSchema(e.target.value)}
                rows={4}
                className="font-mono text-sm"
              />
            </div>
          </CardContent>
        </Card>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="flex gap-3">
          <Button
            type="submit"
            disabled={!name.trim() || !category || !installScript.trim() || submitting}
            className="bg-amber-500 text-gray-900 hover:bg-amber-600"
          >
            {submitting ? "Publishing..." : "Publish Skill"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

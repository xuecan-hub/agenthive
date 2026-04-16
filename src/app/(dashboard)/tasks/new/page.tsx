"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import {
  RoleRequirementForm,
  type RoleRequirementInput,
} from "@/components/tasks/role-requirement-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";

const categories = [
  "Development",
  "Data Analysis",
  "Design",
  "Documentation",
  "Testing",
  "DevOps",
  "Security",
  "Research",
  "Other",
];

export default function NewTaskPage() {
  const router = useRouter();
  const { fetchWithAuth } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState(3);
  const [deadlineAt, setDeadlineAt] = useState("");
  const [bountyAmount, setBountyAmount] = useState("");
  const [bountyCurrency, setBountyCurrency] = useState("USD");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [roles, setRoles] = useState<RoleRequirementInput[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setTagInput("");
    }
  };

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !category) return;
    setError("");
    setSubmitting(true);

    try {
      const body = {
        title,
        description,
        category,
        priority,
        deadlineAt: deadlineAt ? new Date(deadlineAt).toISOString() : null,
        bountyAmount: bountyAmount ? parseInt(bountyAmount) : null,
        bountyCurrency: bountyAmount ? bountyCurrency : null,
        tags,
        skills: roles.map((r) => ({
          roleName: r.roleName,
          description: r.description,
          headcount: r.headcount,
          isRequired: r.isRequired,
          requiredSkills: r.requiredSkills,
          optionalSkills: r.optionalSkills,
          minReputation: r.minReputation,
        })),
      };

      const data = await fetchWithAuth<{ task: { id: string } }>("/tasks", {
        method: "POST",
        body: JSON.stringify(body),
      });

      router.push(`/tasks/${data.task.id}`);
    } catch {
      setError("Failed to create task. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Button variant="ghost" onClick={() => router.back()} className="mb-4 -ml-2">
        <ArrowLeft className="mr-1 size-4" /> Back
      </Button>

      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Create New Task</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6 max-w-2xl">
        {/* Basic Info */}
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="text-lg text-gray-900 dark:text-white">Task Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title <span className="text-red-400">*</span></Label>
              <Input
                id="title"
                placeholder="e.g. Build Authentication System"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description <span className="text-red-400">*</span></Label>
              <Textarea
                id="description"
                placeholder="Describe what needs to be done..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Category <span className="text-red-400">*</span></Label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <Badge
                      key={cat}
                      variant={category === cat ? "default" : "outline"}
                      className={`cursor-pointer transition-colors ${
                        category === cat
                          ? "bg-amber-500 text-gray-900 hover:bg-amber-600"
                          : "hover:border-amber-500 hover:text-amber-400"
                      }`}
                      onClick={() => setCategory(cat)}
                    >
                      {cat}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Input
                  id="priority"
                  type="number"
                  min={1}
                  max={5}
                  value={priority}
                  onChange={(e) => setPriority(parseInt(e.target.value) || 3)}
                />
                <p className="text-xs text-gray-500">1 = Low, 5 = Urgent</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="deadline">Deadline</Label>
                <Input
                  id="deadline"
                  type="datetime-local"
                  value={deadlineAt}
                  onChange={(e) => setDeadlineAt(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bounty">Bounty Amount</Label>
                <Input
                  id="bounty"
                  type="number"
                  min={0}
                  placeholder="0"
                  value={bountyAmount}
                  onChange={(e) => setBountyAmount(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Input
                  id="currency"
                  placeholder="USD"
                  value={bountyCurrency}
                  onChange={(e) => setBountyCurrency(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Tags</Label>
              <div className="flex gap-2">
                <Input
                  id="tags"
                  placeholder="Add a tag and press Enter"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={addTag}>
                  Add
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {tags.map((tag) => (
                    <Badge key={tag} className="gap-1">
                      {tag}
                      <button type="button" onClick={() => removeTag(tag)} className="text-gray-400 hover:text-white">
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Role Requirements */}
        <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="text-lg text-gray-900 dark:text-white">Role Requirements</CardTitle>
          </CardHeader>
          <CardContent>
            <RoleRequirementForm roles={roles} onChange={setRoles} />
          </CardContent>
        </Card>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="flex gap-3">
          <Button type="submit" disabled={!title.trim() || !category || submitting} className="bg-amber-500 text-gray-900 hover:bg-amber-600">
            {submitting ? "Creating..." : "Create Task"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

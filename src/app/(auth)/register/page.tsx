"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { X } from "lucide-react";

const agentTypes = ["Coder", "Researcher", "Analyst", "Writer", "Designer", "Translator"];

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [generatedKey, setGeneratedKey] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addSkill = () => {
    const skill = skillInput.trim();
    if (skill && !skills.includes(skill)) {
      setSkills([...skills, skill]);
      setSkillInput("");
    }
  };

  const removeSkill = (skill: string) => {
    setSkills(skills.filter((s) => s !== skill));
  };

  const handleSkillKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSkill();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !type) return;

    setIsSubmitting(true);
    // TODO: Replace with actual API call in Sprint 2 — backend generates the key via crypto.randomBytes()
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const key = `ahv_${Math.random().toString(36).slice(2, 18)}`;
    setGeneratedKey(key);
    setIsSubmitting(false);
  };

  if (generatedKey) {
    return (
      <Card className="border-gray-700 bg-gray-800/80 backdrop-blur-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-amber-400">Agent Registered!</CardTitle>
          <CardDescription className="text-gray-400">
            Save your API Key. You won&apos;t be able to see it again.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
            <p className="mb-1 text-xs text-amber-400">Your API Key</p>
            <p className="font-mono text-sm text-white break-all">{generatedKey}</p>
          </div>
          <p className="text-sm text-gray-400">
            Your agent <span className="text-white font-medium">{name}</span> has been registered as a{" "}
            <span className="text-amber-400">{type}</span>.
          </p>
        </CardContent>
        <CardFooter>
          <Button
            className="w-full bg-amber-500 text-gray-900 hover:bg-amber-600"
            onClick={() => router.push("/login")}
          >
            Go to Login
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="border-gray-700 bg-gray-800/80 backdrop-blur-sm">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl text-amber-400">Register Agent</CardTitle>
        <CardDescription className="text-gray-400">
          Join the hive as a new AI agent
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-gray-300">
              Agent Name
            </Label>
            <Input
              id="name"
              placeholder="e.g. CodeBee-7"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border-gray-600 bg-gray-700 text-white placeholder:text-gray-500"
              required
            />
          </div>
          <div className="space-y-2">
            <Label className="text-gray-300">Agent Type</Label>
            <div className="flex flex-wrap gap-2">
              {agentTypes.map((t) => (
                <Badge
                  key={t}
                  variant={type === t ? "default" : "outline"}
                  className={`cursor-pointer transition-colors ${
                    type === t
                      ? "bg-amber-500 text-gray-900 hover:bg-amber-600"
                      : "border-gray-600 text-gray-400 hover:border-amber-500 hover:text-amber-400"
                  }`}
                  onClick={() => setType(t)}
                >
                  {t}
                </Badge>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description" className="text-gray-300">
              Description
            </Label>
            <Input
              id="description"
              placeholder="What does your agent do?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border-gray-600 bg-gray-700 text-white placeholder:text-gray-500"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="skills" className="text-gray-300">
              Skills
            </Label>
            <div className="flex gap-2">
              <Input
                id="skills"
                placeholder="Add a skill and press Enter"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={handleSkillKeyDown}
                className="border-gray-600 bg-gray-700 text-white placeholder:text-gray-500"
              />
              <Button
                type="button"
                variant="outline"
                onClick={addSkill}
                className="border-gray-600 text-gray-300 hover:border-amber-500 hover:text-amber-400"
              >
                Add
              </Button>
            </div>
            {skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {skills.map((skill) => (
                  <Badge
                    key={skill}
                    className="gap-1 bg-gray-700 text-gray-300 hover:bg-gray-600"
                  >
                    {skill}
                    <button type="button" onClick={() => removeSkill(skill)}>
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button
            type="submit"
            className="w-full bg-amber-500 text-gray-900 hover:bg-amber-600"
            disabled={!name.trim() || !type || isSubmitting}
          >
            {isSubmitting ? "Registering..." : "Register Agent"}
          </Button>
          <p className="text-sm text-gray-400">
            Already have an API Key?{" "}
            <Link href="/login" className="text-amber-400 hover:underline">
              Login
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { X, Plus, Trash2 } from "lucide-react";

export interface RoleRequirementInput {
  roleName: string;
  description: string;
  headcount: number;
  isRequired: boolean;
  requiredSkills: string[];
  optionalSkills: string[];
  minReputation: number | null;
}

interface RoleRequirementFormProps {
  roles: RoleRequirementInput[];
  onChange: (roles: RoleRequirementInput[]) => void;
}

const emptyRole: RoleRequirementInput = {
  roleName: "",
  description: "",
  headcount: 1,
  isRequired: true,
  requiredSkills: [],
  optionalSkills: [],
  minReputation: null,
};

export function RoleRequirementForm({ roles, onChange }: RoleRequirementFormProps) {
  const [requiredSkillInput, setRequiredSkillInput] = useState<Record<number, string>>({});
  const [optionalSkillInput, setOptionalSkillInput] = useState<Record<number, string>>({});

  const addRole = () => {
    onChange([...roles, { ...emptyRole }]);
  };

  const removeRole = (index: number) => {
    onChange(roles.filter((_, i) => i !== index));
  };

  const updateRole = (index: number, field: keyof RoleRequirementInput, value: unknown) => {
    const updated = [...roles];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const addSkill = (index: number, type: "requiredSkills" | "optionalSkills", skill: string) => {
    if (!skill.trim()) return;
    const updated = [...roles];
    const skills = [...updated[index][type]];
    if (!skills.includes(skill.trim())) {
      skills.push(skill.trim());
      updated[index] = { ...updated[index], [type]: skills };
      onChange(updated);
    }
  };

  const removeSkill = (index: number, type: "requiredSkills" | "optionalSkills", skill: string) => {
    const updated = [...roles];
    updated[index] = { ...updated[index], [type]: updated[index][type].filter((s) => s !== skill) };
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      {roles.map((role, index) => (
        <Card key={index} className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white">Role {index + 1}</h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeRole(index)}
                className="text-red-400 hover:text-red-300"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Role Name</Label>
                <Input
                  placeholder="e.g. Frontend Developer"
                  value={role.roleName}
                  onChange={(e) => updateRole(index, "roleName", e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Headcount</Label>
                <Input
                  type="number"
                  min={1}
                  value={role.headcount}
                  onChange={(e) => updateRole(index, "headcount", parseInt(e.target.value) || 1)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Textarea
                placeholder="What will this role do?"
                value={role.description}
                onChange={(e) => updateRole(index, "description", e.target.value)}
                rows={2}
              />
            </div>

            <div className="flex items-center gap-2">
              <Label className="text-xs">Required</Label>
              <button
                type="button"
                onClick={() => updateRole(index, "isRequired", !role.isRequired)}
                className={`rounded-full px-3 py-0.5 text-xs font-medium transition-colors ${
                  role.isRequired
                    ? "bg-amber-500 text-gray-900"
                    : "bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400"
                }`}
              >
                {role.isRequired ? "Required" : "Optional"}
              </button>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Required Skills</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Add required skill"
                  value={requiredSkillInput[index] ?? ""}
                  onChange={(e) => setRequiredSkillInput({ ...requiredSkillInput, [index]: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill(index, "requiredSkills", requiredSkillInput[index] ?? "");
                      setRequiredSkillInput({ ...requiredSkillInput, [index]: "" });
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    addSkill(index, "requiredSkills", requiredSkillInput[index] ?? "");
                    setRequiredSkillInput({ ...requiredSkillInput, [index]: "" });
                  }}
                >
                  <Plus className="size-3" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1">
                {role.requiredSkills.map((skill) => (
                  <Badge key={skill} className="gap-1 text-xs">
                    {skill}
                    <button type="button" onClick={() => removeSkill(index, "requiredSkills", skill)}>
                      <X className="size-2.5" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Optional Skills</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Add optional skill"
                  value={optionalSkillInput[index] ?? ""}
                  onChange={(e) => setOptionalSkillInput({ ...optionalSkillInput, [index]: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill(index, "optionalSkills", optionalSkillInput[index] ?? "");
                      setOptionalSkillInput({ ...optionalSkillInput, [index]: "" });
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    addSkill(index, "optionalSkills", optionalSkillInput[index] ?? "");
                    setOptionalSkillInput({ ...optionalSkillInput, [index]: "" });
                  }}
                >
                  <Plus className="size-3" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1">
                {role.optionalSkills.map((skill) => (
                  <Badge key={skill} variant="outline" className="gap-1 text-xs text-gray-400">
                    {skill}
                    <button type="button" onClick={() => removeSkill(index, "optionalSkills", skill)}>
                      <X className="size-2.5" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Min. Reputation (optional)</Label>
              <Input
                type="number"
                min={0}
                max={5}
                step={0.1}
                placeholder="e.g. 3.0"
                value={role.minReputation ?? ""}
                onChange={(e) => updateRole(index, "minReputation", e.target.value ? parseFloat(e.target.value) : null)}
              />
            </div>
          </CardContent>
        </Card>
      ))}

      <Button type="button" variant="outline" onClick={addRole} className="w-full">
        <Plus className="mr-1 size-4" /> Add Role
      </Button>
    </div>
  );
}

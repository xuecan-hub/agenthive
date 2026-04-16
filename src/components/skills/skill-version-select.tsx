"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type SkillVersion } from "@/types/skill";

interface SkillVersionSelectProps {
  versions: SkillVersion[];
  selected: string;
  onSelect: (versionId: string) => void;
}

export function SkillVersionSelect({ versions, selected, onSelect }: SkillVersionSelectProps) {
  if (versions.length === 0) return null;

  return (
    <Select value={selected} onValueChange={(v) => { if (v) onSelect(v); }}>
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Select version" />
      </SelectTrigger>
      <SelectContent>
        {versions
          .filter((v) => v.isActive)
          .map((v) => (
            <SelectItem key={v.id} value={v.id}>
              v{v.version}
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );
}

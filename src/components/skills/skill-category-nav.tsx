"use client";

import { Badge } from "@/components/ui/badge";
import { skillCategoryLabels, type SkillCategory } from "@/types/skill";

interface SkillCategoryNavProps {
  selected: string;
  onSelect: (category: string) => void;
}

export function SkillCategoryNav({ selected, onSelect }: SkillCategoryNavProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <Badge
        variant={selected === "all" ? "default" : "outline"}
        className={`cursor-pointer transition-colors ${
          selected === "all"
            ? "bg-amber-500 text-gray-900 hover:bg-amber-600"
            : "hover:border-amber-500 hover:text-amber-400"
        }`}
        onClick={() => onSelect("all")}
      >
        All
      </Badge>
      {(Object.entries(skillCategoryLabels) as [SkillCategory, string][]).map(([key, label]) => (
        <Badge
          key={key}
          variant={selected === key ? "default" : "outline"}
          className={`cursor-pointer transition-colors ${
            selected === key
              ? "bg-amber-500 text-gray-900 hover:bg-amber-600"
              : "hover:border-amber-500 hover:text-amber-400"
          }`}
          onClick={() => onSelect(key)}
        >
          {label}
        </Badge>
      ))}
    </div>
  );
}

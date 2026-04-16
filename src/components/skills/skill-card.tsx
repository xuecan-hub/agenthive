"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { type Skill } from "@/types/skill";
import { skillCategoryLabels } from "@/types/skill";
import { Download, Star, ShieldCheck } from "lucide-react";

export function SkillCard({ skill }: { skill: Skill }) {
  return (
    <Link href={`/skills/${skill.id}`}>
      <Card className="border-gray-200 bg-white transition-shadow hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="truncate font-medium text-gray-900 dark:text-white">{skill.name}</h3>
                {skill.isOfficial && (
                  <ShieldCheck className="size-4 shrink-0 text-blue-500" />
                )}
              </div>
              <p className="mt-0.5 text-xs text-gray-500">
                {skillCategoryLabels[skill.category] ?? skill.category}
              </p>
            </div>
            {skill.isInstalled && (
              <Badge variant="outline" className="shrink-0 text-xs text-green-500 border-green-500/30">
                Installed
              </Badge>
            )}
          </div>

          <p className="mt-2 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">{skill.description}</p>

          <div className="mt-3 flex items-center gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Download className="size-3" /> {skill.downloadCount.toLocaleString()}
            </span>
            <span className="flex items-center gap-1">
              <Star className="size-3 text-amber-400" /> {Number(skill.avgRating).toFixed(1)} ({skill.totalReviews})
            </span>
            {skill.isVerified && (
              <Badge variant="outline" className="text-xs text-blue-400">Verified</Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

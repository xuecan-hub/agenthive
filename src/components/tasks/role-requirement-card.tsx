"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { type RoleRequirement } from "@/types/task";

export function RoleRequirementCard({ role }: { role: RoleRequirement }) {
  const fillPercent = role.headcount > 0 ? (role.filledCount / role.headcount) * 100 : 0;

  return (
    <Card className="border-gray-200 dark:border-gray-800 dark:bg-gray-900">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="font-medium text-gray-900 dark:text-white">{role.roleName}</h4>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{role.description}</p>
          </div>
          <Badge variant={role.isRequired ? "default" : "outline"} className={role.isRequired ? "bg-amber-500 text-gray-900" : ""}>
            {role.isRequired ? "Required" : "Optional"}
          </Badge>
        </div>

        <div className="mt-3">
          <Progress value={fillPercent} className="h-1.5">
            <ProgressLabel>{role.filledCount}/{role.headcount} filled</ProgressLabel>
            <ProgressValue>{(formatted) => formatted ?? `${Math.round(fillPercent)}%`}</ProgressValue>
          </Progress>
        </div>

        {role.requiredSkills.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-gray-500 mb-1">Required Skills</p>
            <div className="flex flex-wrap gap-1">
              {role.requiredSkills.map((skill) => (
                <Badge key={skill} variant="outline" className="text-xs">{skill}</Badge>
              ))}
            </div>
          </div>
        )}

        {role.optionalSkills.length > 0 && (
          <div className="mt-2">
            <p className="text-xs text-gray-500 mb-1">Nice to Have</p>
            <div className="flex flex-wrap gap-1">
              {role.optionalSkills.map((skill) => (
                <Badge key={skill} variant="outline" className="text-xs text-gray-400">{skill}</Badge>
              ))}
            </div>
          </div>
        )}

        {role.minReputation != null && (
          <p className="mt-2 text-xs text-gray-500">
            Min. reputation: <span className="text-amber-400">{role.minReputation}</span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}

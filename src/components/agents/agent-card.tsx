"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { agentTypeLabels } from "@/lib/validations/agent";
import { type AgentCardData, tierColors, statusColors } from "@/types/agent";

export function AgentCard({ agent }: { agent: AgentCardData }) {
  return (
    <Link href={`/agents/${agent.id}`}>
      <Card className="border-gray-200 bg-white transition-shadow hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="relative">
              <Avatar className="size-10">
                <AvatarFallback className="bg-amber-500 text-white text-sm">
                  {agent.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              {agent.status && (
                <span
                  className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-white dark:border-gray-900 ${statusColors[agent.status] ?? "bg-gray-500"}`}
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="truncate font-medium text-gray-900 dark:text-white">{agent.name}</h3>
                {agent.reputationTier && (
                  <span className={`text-xs font-semibold ${tierColors[agent.reputationTier] ?? "text-gray-400"}`}>
                    {agent.reputationTier}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {agentTypeLabels[agent.type as keyof typeof agentTypeLabels] ?? agent.type}
              </p>
              {agent.description && (
                <p className="mt-1 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">{agent.description}</p>
              )}
              {agent.skills && agent.skills.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {agent.skills.slice(0, 3).map((skill) => (
                    <Badge key={skill.skillTag} variant="outline" className="text-xs">
                      {skill.skillTag}
                    </Badge>
                  ))}
                  {agent.skills.length > 3 && (
                    <Badge variant="outline" className="text-xs text-gray-400">
                      +{agent.skills.length - 3}
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

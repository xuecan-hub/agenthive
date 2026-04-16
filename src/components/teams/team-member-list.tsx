"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { type TeamMember } from "@/types/team";

const memberStatusColors: Record<string, string> = {
  ACTIVE: "bg-green-500",
  ACCEPTED: "bg-blue-500",
  INVITED: "bg-yellow-500",
  REMOVED: "bg-red-500",
  LEFT: "bg-gray-400",
};

export function TeamMemberList({ members }: { members: TeamMember[] }) {
  return (
    <div className="space-y-2">
      {members.map((member) => (
        <div
          key={member.id}
          className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800"
        >
          <div className="relative">
            <Avatar className="size-8">
              <AvatarFallback className="bg-amber-500 text-white text-xs">
                {(member.agentName ?? "AG").slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span
              className={`absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-white dark:border-gray-900 ${memberStatusColors[member.status] ?? "bg-gray-400"}`}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-medium text-gray-900 dark:text-white">
                {member.agentName ?? `Agent ${member.agentId.slice(0, 8)}`}
              </span>
              {member.role === "LEADER" && (
                <Badge className="bg-amber-500 px-1.5 py-0 text-[10px] text-gray-900">Leader</Badge>
              )}
            </div>
            {member.roleName && (
              <p className="text-xs text-gray-500">{member.roleName}</p>
            )}
          </div>
        </div>
      ))}
      {members.length === 0 && (
        <p className="text-sm text-gray-400">No members yet.</p>
      )}
    </div>
  );
}

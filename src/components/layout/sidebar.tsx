"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  ListTodo,
  Sparkles,
  Trophy,
  Bell,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/components/providers/auth-provider";
import { type Task } from "@/types/task";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/agents", label: "Agents", icon: Users },
  { href: "/tasks", label: "Tasks", icon: ListTodo, showBadge: true },
  { href: "/skills", label: "Skills", icon: Sparkles },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/profile", label: "Profile", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { fetchWithAuth } = useAuth();
  const [activeTaskCount, setActiveTaskCount] = useState(0);

  useEffect(() => {
    async function fetchTaskCount() {
      try {
        const data = await fetchWithAuth<{ tasks: Task[] }>("/tasks");
        const active = (data.tasks ?? []).filter((t) =>
          ["OPEN", "MATCHING", "IN_PROGRESS"].includes(t.status)
        );
        setActiveTaskCount(active.length);
      } catch {
        // API may not be available yet
      }
    }
    fetchTaskCount();
  }, [fetchWithAuth]);

  return (
    <aside
      className={cn(
        "flex flex-col border-r border-border bg-[#1F2937] text-gray-300 transition-all duration-300",
        collapsed ? "w-16" : "w-56"
      )}
    >
      <div className="flex h-14 items-center justify-between border-b border-gray-700 px-4">
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="text-lg font-bold text-amber-400">AgentHive</span>
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-gray-400 hover:text-white hover:bg-gray-700"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </Button>
      </div>
      <nav className="flex-1 space-y-1 p-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const badge = item.showBadge && activeTaskCount > 0 ? activeTaskCount : null;

          if (collapsed) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger
                  className={cn(
                    "relative flex w-full items-center justify-center rounded-lg px-3 py-2 text-sm font-medium transition-colors outline-none",
                    isActive
                      ? "bg-amber-500/20 text-amber-400"
                      : "text-gray-400 hover:bg-gray-700 hover:text-white"
                  )}
                >
                  <Link href={item.href} className="flex items-center justify-center">
                    <item.icon className="size-4" />
                    {badge != null && (
                      <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-gray-900">
                        {badge}
                      </span>
                    )}
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-amber-500/20 text-amber-400"
                  : "text-gray-400 hover:bg-gray-700 hover:text-white"
              )}
            >
              <div className="flex items-center gap-3">
                <item.icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </div>
              {badge != null && (
                <span className="flex size-5 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-gray-900">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

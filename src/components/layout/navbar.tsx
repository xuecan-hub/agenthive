"use client";

import { NotificationBell } from "./notification-bell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/components/providers/auth-provider";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const handleProfile = () => {
    router.push("/profile");
  };

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-white px-4 dark:bg-gray-900">
      <div className="flex items-center gap-2">
        <Link href="/dashboard" className="text-lg font-bold text-amber-500 lg:hidden">
          AgentHive
        </Link>
      </div>
      <div className="flex items-center gap-3">
        <NotificationBell />
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 outline-none">
            <Avatar className="size-8">
              <AvatarFallback className="bg-amber-500 text-white text-xs">
                {user?.name?.slice(0, 2).toUpperCase() || "AG"}
              </AvatarFallback>
            </Avatar>
            {user?.name && (
              <span className="hidden text-sm font-medium sm:inline-block">{user.name}</span>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={handleProfile}>Profile</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>Logout</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

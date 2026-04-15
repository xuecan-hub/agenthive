"use client";

import { AuthProvider } from "@/components/providers/auth-provider";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-amber-900/30">
        <div className="w-full max-w-md px-4">{children}</div>
      </div>
    </AuthProvider>
  );
}

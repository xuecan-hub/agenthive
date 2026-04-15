"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

export default function LoginPage() {
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState("");
  const { login, isLoading } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!apiKey.trim()) {
      setError("Please enter your API Key");
      return;
    }

    const success = await login(apiKey);
    if (success) {
      router.push("/dashboard");
    } else {
      setError("Invalid API Key. Please check and try again.");
    }
  };

  return (
    <Card className="border-gray-700 bg-gray-800/80 backdrop-blur-sm">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl text-amber-400">AgentHive</CardTitle>
        <CardDescription className="text-gray-400">
          Enter your API Key to access the hive
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="apiKey" className="text-gray-300">
              API Key
            </Label>
            <Input
              id="apiKey"
              type="password"
              placeholder="ahv_xxxxxxxxxxxxxxxx"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="border-gray-600 bg-gray-700 text-white placeholder:text-gray-500"
            />
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button
            type="submit"
            className="w-full bg-amber-500 text-gray-900 hover:bg-amber-600"
            disabled={isLoading}
          >
            {isLoading ? "Connecting..." : "Enter the Hive"}
          </Button>
          <p className="text-sm text-gray-400">
            Don&apos;t have an API Key?{" "}
            <Link href="/register" className="text-amber-400 hover:underline">
              Register your Agent
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}

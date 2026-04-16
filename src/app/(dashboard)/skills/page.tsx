"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/components/providers/auth-provider";
import { SkillCard } from "@/components/skills/skill-card";
import { SkillCategoryNav } from "@/components/skills/skill-category-nav";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { type Skill } from "@/types/skill";
import { Search, Plus } from "lucide-react";

export default function SkillsPage() {
  const { fetchWithAuth } = useAuth();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState("downloadCount");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchSkills = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
        sort: sortBy,
        order: "desc",
      });
      if (category !== "all") params.set("category", category);
      if (debouncedSearch) params.set("search", debouncedSearch);

      const data = await fetchWithAuth<{ skills: Skill[]; pagination: { totalPages: number } }>(
        `/skills?${params.toString()}`
      );
      setSkills(data.skills ?? []);
      setTotalPages(data.pagination?.totalPages ?? 1);
    } catch {
      setError("Failed to load skills. The API may not be available yet.");
    } finally {
      setLoading(false);
    }
  }, [fetchWithAuth, page, sortBy, category, debouncedSearch]);

  useEffect(() => {
    fetchSkills();
  }, [fetchSkills]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Skill Market</h1>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            Discover and acquire skills for your agent.
          </p>
        </div>
        <Link href="/skills/publish">
          <Button className="bg-amber-500 text-gray-900 hover:bg-amber-600">
            <Plus className="mr-1 size-4" /> Publish Skill
          </Button>
        </Link>
      </div>

      <div className="mt-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Search skills..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9"
            />
          </div>
          <Select value={sortBy} onValueChange={(v) => { if (v) { setSortBy(v); setPage(1); } }}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="downloadCount">Most Downloaded</SelectItem>
              <SelectItem value="avgRating">Top Rated</SelectItem>
              <SelectItem value="createdAt">Newest</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <SkillCategoryNav
          selected={category}
          onSelect={(c) => { setCategory(c); setPage(1); }}
        />
      </div>

      <div className="mt-6">
        {loading ? (
          <p className="text-gray-500 dark:text-gray-400">Loading skills...</p>
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : skills.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">No skills found.</p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {skills.map((skill) => (
                <SkillCard key={skill.id} skill={skill} />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="mt-4 flex justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <span className="flex items-center text-sm text-gray-500">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

"use client";

import { useState, use } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckmarkCircle01Icon, CircleIcon, Search01Icon } from "hugeicons-react";
import { ProblemNotes } from "@/app/leetcode/components/problem-notes";
import { toast } from "sonner";

const difficultyColors = {
  Easy: "badge-easy",
  Medium: "badge-medium",
  Hard: "badge-hard",
};

const statusIcons = {
  "not-started": <CircleIcon className="w-4 h-4 text-muted-foreground" />,
  completed: <CheckmarkCircle01Icon className="w-4 h-4 text-foreground" />,
};

export default function StudyPlanDetailPage({
  params,
}: {
  params: Promise<{ planId: string }>;
}) {
  // Unwrap params with React.use() for Next.js 15
  const { planId } = use(params);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [difficultyFilter, setDifficultyFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loadingProblemId, setLoadingProblemId] = useState<string | null>(null);

  // Fetch study plan and problems
  const studyPlans = useQuery(api.studyPlans.getWithProgress, {
    userId: "global",
  });
  const allProblems = useQuery(api.problems.getAll);
  const updateStatus = useMutation(api.problems.updateStatus);

  // Show loading state while data is being fetched
  if (studyPlans === undefined || allProblems === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-foreground/20" />
          <p className="text-sm text-muted-foreground">Loading study plan...</p>
        </div>
      </div>
    );
  }

  const studyPlan = studyPlans.find((p) => p.id === planId);

  if (!studyPlan) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <h2 className="text-lg font-medium mb-2">Study plan not found</h2>
          <p className="text-sm text-muted-foreground">
            This study plan may have been deleted.
          </p>
        </div>
      </div>
    );
  }

  // Get problems for this study plan (allProblems is guaranteed to be defined here)
  const planProblems = (allProblems || []).filter((p) =>
    studyPlan.problemIds.includes(p.id)
  );

  // Apply filters
  const filteredProblems = planProblems.filter((problem) => {
    if (statusFilter !== "all" && problem.status !== statusFilter) return false;
    if (difficultyFilter !== "all" && problem.difficulty !== difficultyFilter)
      return false;
    if (
      searchQuery.trim() !== "" &&
      !problem.title.toLowerCase().includes(searchQuery.toLowerCase().trim())
    )
      return false;
    return true;
  });

  // Calculate stats
  const completedPlanProblems = planProblems.filter(
    (p) => p.status === "completed"
  );
  const stats = {
    total: planProblems.length,
    completed: completedPlanProblems.length,
    completedEasy: completedPlanProblems.filter((p) => p.difficulty === "Easy")
      .length,
    completedMedium: completedPlanProblems.filter(
      (p) => p.difficulty === "Medium"
    ).length,
    completedHard: completedPlanProblems.filter((p) => p.difficulty === "Hard")
      .length,
  };

  const completionRate =
    stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  const handleMarkComplete = async (
    problemId: string,
    currentStatus: string
  ) => {
    setLoadingProblemId(problemId);
    toast.info("Updating problem status...");

    try {
      const newStatus =
        currentStatus === "completed" ? "not-started" : "completed";
      const completedAt =
        newStatus === "completed" ? new Date().toISOString() : undefined;

      await updateStatus({
        userId: "global",
        problemId,
        status: newStatus,
        completedAt,
        lastAttemptedAt: new Date().toISOString(),
      });

      toast.success(
        newStatus === "completed"
          ? "Problem marked as completed!"
          : "Problem unmarked"
      );
    } catch (error) {
      console.error("Failed to update problem status:", error);
      toast.error("Failed to update problem status");
    } finally {
      setLoadingProblemId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-xl font-medium">{studyPlan.name}</h1>
        <p className="text-xs text-muted-foreground">
          Imported {new Date(studyPlan.importedAt).toLocaleDateString()}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Progress
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {stats.completed}
            <span className="text-sm text-muted-foreground ml-1">
              / {stats.total}
            </span>
          </p>
          <div className="w-full bg-muted rounded-full h-1 mt-2">
            <div
              className="bg-foreground h-1 rounded-full transition-all duration-300"
              style={{ width: `${completionRate}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {completionRate}% complete
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Total Problems
          </p>
          <p className={`text-3xl font-light tracking-tight `}>{stats.total}</p>
          <p className="text-xs text-muted-foreground">In this plan</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Easy Completed
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {stats.completedEasy}
          </p>
          <p className="text-xs text-muted-foreground">Easy problems</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Medium Completed
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {stats.completedMedium}
          </p>
          <p className="text-xs text-muted-foreground">Medium problems</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Hard Completed
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {stats.completedHard}
          </p>
          <p className="text-xs text-muted-foreground">Hard problems</p>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Filter Problems
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <Search01Icon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search problems..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent placeholder:text-muted-foreground"
              />
            </div>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="not-started">Not Started</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>

            {/* Difficulty Filter */}
            <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Difficulties</SelectItem>
                <SelectItem value="Easy">Easy</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Hard">Hard</SelectItem>
              </SelectContent>
            </Select>

            {/* Reset Button */}
            <Button
              onClick={() => {
                setStatusFilter("all");
                setDifficultyFilter("all");
                setSearchQuery("");
              }}
              className="btn-ghost btn-sm"
            >
              Reset
            </Button>
          </div>
        </div>
      </div>

      {/* Problems List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Problems ({filteredProblems.length})
          </span>
        </div>

        <div className="rounded-lg border border-border bg-card">
          {filteredProblems.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm text-muted-foreground">
                No problems found matching your filters.
              </p>
            </div>
          ) : (
            <div className="space-y-3 p-3">
              {filteredProblems.map((problem) => (
                <div
                  key={problem.id}
                  className="p-3 rounded-lg border border-border bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3 flex-1">
                      <button
                        onClick={() =>
                          handleMarkComplete(problem.id, problem.status)
                        }
                        disabled={loadingProblemId === problem.id}
                        className="shrink-0 hover:scale-110 transition-transform"
                      >
                        {
                          statusIcons[
                            problem.status as keyof typeof statusIcons
                          ]
                        }
                      </button>
                      <div className="flex-1 min-w-0">
                        <a
                          href={problem.leetcodeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium hover:text-foreground/80 transition-colors"
                        >
                          <span
                            className={
                              problem.status === "completed"
                                ? "line-through text-muted-foreground"
                                : ""
                            }
                          >
                            {problem.title}
                          </span>
                        </a>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          {problem.category}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs ${difficultyColors[problem.difficulty as keyof typeof difficultyColors]}`}
                      >
                        {problem.difficulty}
                      </span>
                    </div>
                  </div>
                  <ProblemNotes
                    problemId={problem.id}
                    initialNotes={problem.notes || ""}
                    className="mt-2"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar01Icon, Clock01Icon, Target01Icon, CheckmarkCircle01Icon, CircleIcon } from "hugeicons-react";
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

interface Problem {
  id: string;
  title: string;
  difficulty: string;
  category: string;
  leetcodeUrl: string;
  completedAt: string;
  status: string;
  number?: number;
}

interface ProblemTableProps {
  problems: Problem[];
  emptyMessage: string;
  onStatusChange: (problemId: string, currentStatus: string) => Promise<void>;
  loadingProblemId: string | null;
}

function ProblemTable({
  problems,
  emptyMessage,
  onStatusChange,
  loadingProblemId,
}: ProblemTableProps) {
  const formatCompletionDate = (completedAt: string) => {
    const date = new Date(completedAt);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getDaysAgo = (completedAt: string) => {
    const completedDate = new Date(completedAt);
    completedDate.setHours(0, 0, 0, 0);

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const daysDiff = Math.floor(
      (now.getTime() - completedDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysDiff === 0) return "Today";
    if (daysDiff === 1) return "Yesterday";
    return `${daysDiff} days ago`;
  };

  if (problems.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center">
        <Target01Icon className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
        <p className="text-sm text-muted-foreground mb-2">
          No problems in this category
        </p>
        <p className="text-xs text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {problems.map((problem) => (
        <div
          key={problem.id}
          className="w-full text-left p-3 transition-all duration-200 border-l-2 border-transparent hover:border-blue-500 hover:bg-muted/20 hover:pl-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 flex-1">
              {/* Status Toggle */}
              <button
                onClick={() => onStatusChange(problem.id, problem.status)}
                disabled={loadingProblemId === problem.id}
                className="shrink-0 hover:scale-110 transition-transform"
              >
                {statusIcons[problem.status as keyof typeof statusIcons]}
              </button>

              {/* Problem Title & Category */}
              <div className="flex-1">
                <a
                  href={problem.leetcodeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium hover:text-foreground/80 transition-colors"
                  title={problem.title}
                >
                  <span
                    className={
                      problem.status === "completed"
                        ? ""
                        : "text-muted-foreground"
                    }
                  >
                    {problem.title}
                  </span>
                </a>
                <div className="text-xs text-muted-foreground">
                  {problem.category}
                </div>
              </div>

              {/* Difficulty */}
              <div className="text-center min-w-[60px]">
                <span
                  className={`text-xs ${difficultyColors[problem.difficulty as keyof typeof difficultyColors]}`}
                >
                  {problem.difficulty}
                </span>
              </div>

              {/* Completion Date */}
              <div className="text-right min-w-[100px]">
                <div className="text-sm">
                  {formatCompletionDate(problem.completedAt)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {getDaysAgo(problem.completedAt)}
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ReviewQueuePage() {
  const categorizedProblems = useQuery(
    api.problems.getCompletedProblemsForReviewQueue
  );
  const [activeTab, setActiveTab] = useState("twentyDays");
  const [loadingProblemId, setLoadingProblemId] = useState<string | null>(null);
  const [mutationPending, setMutationPending] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);

  // Auto-select the first tab with problems only on initial load
  useEffect(() => {
    if (!categorizedProblems || hasInitialized) return;

    // Find the first tab with problems (prioritizing oldest first)
    let defaultTab = "twentyDays";
    if (categorizedProblems.twentyDays.length > 0) {
      defaultTab = "twentyDays";
    } else if (categorizedProblems.tenDays.length > 0) {
      defaultTab = "tenDays";
    } else if (categorizedProblems.fiveDays.length > 0) {
      defaultTab = "fiveDays";
    } else if (categorizedProblems.recent.length > 0) {
      defaultTab = "recent";
    }

    setActiveTab(defaultTab);
    setHasInitialized(true);
  }, [categorizedProblems, hasInitialized]);
  const updateStatusForReview = useMutation(api.problems.updateStatusForReview);

  const handleMarkComplete = async (
    problemId: string,
    currentStatus: string
  ) => {
    setLoadingProblemId(problemId);
    setMutationPending(true);

    try {
      await updateStatusForReview({
        userId: "global",
        problemId,
        status: "completed",
      });

      toast.success("Problem reviewed! Completion date reset to today.");
    } catch (error) {
      console.error("Failed to update problem status:", error);
      toast.error("Failed to update problem status");
    } finally {
      setLoadingProblemId(null);
      setMutationPending(false);
    }
  };

  if (!categorizedProblems) {
    return null;
  }

  const totalProblems =
    categorizedProblems.recent.length +
    categorizedProblems.fiveDays.length +
    categorizedProblems.tenDays.length +
    categorizedProblems.twentyDays.length;

  if (totalProblems === 0) {
    return (
      <div className="space-y-6">
        {/* Main Grid */}
        <div className="grid gap-6">
          {/* Problems Overview */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Spaced Repetition Review
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>
            <div className="rounded-lg border border-border bg-card p-8 text-center">
              <Target01Icon className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="font-medium mb-2">No completed problems yet</h3>
              <p className="text-sm text-muted-foreground">
                Complete some LeetCode problems and they&apos;ll appear here for
                spaced repetition review
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tabCounts = {
    recent: categorizedProblems.recent.length,
    fiveDays: categorizedProblems.fiveDays.length,
    tenDays: categorizedProblems.tenDays.length,
    twentyDays: categorizedProblems.twentyDays.length,
  };

  return (
    <div className="space-y-6">
      {/* Main Grid */}
      <div className="grid gap-6">
        {/* Problems Overview */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Spaced Repetition Review
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-1">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Total Problems
              </p>
              <p className="text-3xl font-light tracking-tight">
                {totalProblems}
              </p>
              <p className="text-xs text-muted-foreground">
                Completed problems organized by completion date
              </p>
            </div>
          </div>
        </div>

        {/* Review Categories */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Review Categories
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="space-y-6"
          >
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger
                value="twentyDays"
                className="flex items-center gap-2"
              >
                20+ days
                {tabCounts.twentyDays > 0 && (
                  <span className="text-xs px-1.5 py-0.5 rounded-full badge-hard">
                    {tabCounts.twentyDays}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="tenDays" className="flex items-center gap-2">
                10-19 days
                {tabCounts.tenDays > 0 && (
                  <span className="text-xs px-1.5 py-0.5 rounded-full badge-hard">
                    {tabCounts.tenDays}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="fiveDays" className="flex items-center gap-2">
                5-9 days
                {tabCounts.fiveDays > 0 && (
                  <span className="text-xs px-1.5 py-0.5 rounded-full badge-hard">
                    {tabCounts.fiveDays}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="recent" className="flex items-center gap-2">
                Recent
                {tabCounts.recent > 0 && (
                  <span className="text-xs px-1.5 py-0.5 rounded-full badge-hard">
                    {tabCounts.recent}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="twentyDays" className="space-y-4">
              <ProblemTable
                problems={categorizedProblems.twentyDays as Problem[]}
                emptyMessage="Problems completed 20+ days ago will appear here"
                onStatusChange={handleMarkComplete}
                loadingProblemId={loadingProblemId}
              />
            </TabsContent>

            <TabsContent value="tenDays" className="space-y-4">
              <ProblemTable
                problems={categorizedProblems.tenDays as Problem[]}
                emptyMessage="Problems completed 10-19 days ago will appear here"
                onStatusChange={handleMarkComplete}
                loadingProblemId={loadingProblemId}
              />
            </TabsContent>

            <TabsContent value="fiveDays" className="space-y-4">
              <ProblemTable
                problems={categorizedProblems.fiveDays as Problem[]}
                emptyMessage="Problems completed 5-9 days ago will appear here"
                onStatusChange={handleMarkComplete}
                loadingProblemId={loadingProblemId}
              />
            </TabsContent>

            <TabsContent value="recent" className="space-y-4">
              <ProblemTable
                problems={categorizedProblems.recent as Problem[]}
                emptyMessage="Complete some problems and they'll appear here within 4 days"
                onStatusChange={handleMarkComplete}
                loadingProblemId={loadingProblemId}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

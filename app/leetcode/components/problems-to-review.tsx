"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar01Icon, Clock01Icon, RefreshIcon, CheckmarkCircle01Icon, CircleIcon } from "hugeicons-react";
import { toast } from "sonner";

const difficultyColors = {
  Easy: "badge-easy",
  Medium: "badge-medium",
  Hard: "badge-hard",
};

const statusIcons = {
  review: <CircleIcon className="w-4 h-4 text-muted-foreground" />,
  reviewed: <CheckmarkCircle01Icon className="w-4 h-4 text-foreground" />,
};

export const ProblemsToReview = () => {
  const [loadingProblemId, setLoadingProblemId] = useState<string | null>(null);

  // Convex query for problems needing review
  const problemsForReview = useQuery(api.problems.getProblemsForReview) || [];
  const updateProblemStatus = useMutation(api.problems.updateStatus);

  const handleReviewComplete = async (problemId: string) => {
    setLoadingProblemId(problemId);
    toast.info("Marking as reviewed...");

    try {
      // Re-mark as completed to update the next review date
      await updateProblemStatus({
        userId: "global",
        problemId,
        status: "completed",
        completedAt: new Date().toISOString(),
        lastAttemptedAt: new Date().toISOString(),
      });

      toast.success("Review completed! Next review in 5 days.");
    } catch (error) {
      console.error("Failed to update review status:", error);
      toast.error("Failed to update review status");
    } finally {
      setLoadingProblemId(null);
    }
  };

  const formatDaysOverdue = (reviewDate: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const review = new Date(reviewDate);
    review.setHours(0, 0, 0, 0);

    const diffTime = today.getTime() - review.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "1 day overdue";
    if (diffDays > 0) return `${diffDays} days overdue`;
    return "Upcoming";
  };

  if (problemsForReview.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-6">
        <div className="text-center py-8">
          <CheckmarkCircle01Icon className="w-8 h-8 mx-auto mb-3 text-foreground" />
          <p className="text-sm text-muted-foreground mb-2">
            No problems need review right now!
          </p>
          <p className="text-xs text-muted-foreground">
            Completed problems will appear here 5 days after completion.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium mb-1">Review Queue</h3>
          <p className="text-xs text-muted-foreground">
            Review problems to reinforce learning
          </p>
        </div>
        <span className={`text-lg font-light `}>
          {problemsForReview.length}
        </span>
      </div>
      <div>
        <div className="space-y-3">
          {problemsForReview.map((problem) => (
            <div
              key={problem.id}
              className="flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:bg-accent/50 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1">
                <button
                  onClick={() => handleReviewComplete(problem.id)}
                  disabled={loadingProblemId === problem.id}
                  className="shrink-0 hover:scale-110 transition-transform"
                >
                  {statusIcons["review"]}
                </button>
                <div className="flex-1 min-w-0">
                  <a
                    href={problem.leetcodeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium hover:text-foreground/80 transition-colors"
                  >
                    {problem.title}
                  </a>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar01Icon className="w-3 h-3" />
                      {formatDaysOverdue(problem.nextReviewDate!)}
                    </span>
                    <span>•</span>
                    <span>{problem.category}</span>
                    {problem.reviewCount > 0 && (
                      <>
                        <span>•</span>
                        <span>{problem.reviewCount} reviews</span>
                      </>
                    )}
                  </div>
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
          ))}
        </div>
      </div>
    </div>
  );
};

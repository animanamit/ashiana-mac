"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import Link from "next/link";
import { Book01Icon, ArrowRight01Icon } from "hugeicons-react";
import { InteractiveHeader } from "../components/interactive-header";

export default function StudyPlansPage() {
  const studyPlans =
    useQuery(api.studyPlans.getWithProgress, { userId: "global" }) || [];
  const allProblems = useQuery(api.problems.getAll) || [];

  if (!studyPlans) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-foreground/20" />
          <p className="text-sm text-muted-foreground">Loading study plans</p>
        </div>
      </div>
    );
  }

  // Calculate progress for each plan
  const plansWithProgress = studyPlans.map((plan) => {
    const planProblems = allProblems.filter((p) =>
      plan.problemIds.includes(p.id)
    );
    const completedCount = planProblems.filter(
      (p) => p.status === "completed"
    ).length;
    const progressPercentage =
      plan.totalProblems > 0
        ? Math.round((completedCount / plan.totalProblems) * 100)
        : 0;

    return {
      ...plan,
      completedCount,
      progressPercentage,
      totalCount: plan.totalProblems,
    };
  });

  return (
    <div className="space-y-6">
      {/* Overall Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Study Plans
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {studyPlans.length}
          </p>
          <p className="text-xs text-muted-foreground">Active plans</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Completed
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {plansWithProgress.reduce(
              (sum, plan) => sum + plan.completedCount,
              0
            )}
          </p>
          <p className="text-xs text-muted-foreground">Problems solved</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Easy Completed
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {
              allProblems.filter(
                (p) => p.status === "completed" && p.difficulty === "Easy"
              ).length
            }
          </p>
          <p className="text-xs text-muted-foreground">Easy problems</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Medium Completed
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {
              allProblems.filter(
                (p) => p.status === "completed" && p.difficulty === "Medium"
              ).length
            }
          </p>
          <p className="text-xs text-muted-foreground">Medium problems</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Hard Completed
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {
              allProblems.filter(
                (p) => p.status === "completed" && p.difficulty === "Hard"
              ).length
            }
          </p>
          <p className="text-xs text-muted-foreground">Hard problems</p>
        </div>
      </div>

      {/* Study Plans Grid */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Your Study Plans
          </span>
          <div className="h-px flex-1 bg-border" />
          <InteractiveHeader />
        </div>

        {plansWithProgress.length === 0 ? (
          <div className="text-center py-12">
            <Book01Icon className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No study plans yet</h3>
            <p className="text-sm text-muted-foreground mb-6">
              Import study plans from the main LeetCode page to get started.
            </p>
            <Link
              href="/leetcode"
              className="inline-flex items-center gap-2 text-sm text-foreground/80 hover:text-foreground hover:underline"
            >
              Go to LeetCode Dashboard <ArrowRight01Icon className="w-3 h-3" />
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {plansWithProgress.map((plan) => (
              <Link
                key={plan.id}
                href={`/leetcode/study-plans/${plan.id}`}
                className="block"
              >
                <div className="w-full text-left p-3 transition-all duration-200 border-l-2 border-transparent hover:border-blue-500 hover:bg-muted/20 hover:pl-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      {/* Plan Name & Import Date */}
                      <div className="flex-1">
                        <div className="text-sm font-medium">
                          {plan.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Imported {new Date(plan.importedAt).toLocaleDateString()}
                        </div>
                      </div>
                      
                      {/* Progress */}
                      <div className="text-center min-w-[80px]">
                        <div className="text-sm font-semibold">
                          {plan.progressPercentage}%
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Progress
                        </div>
                      </div>
                      
                      {/* Completed Count */}
                      <div className="text-center min-w-[80px]">
                        <div className="text-sm font-semibold">
                          {plan.completedCount}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Completed
                        </div>
                      </div>
                      
                      {/* Total Count */}
                      <div className="text-center min-w-[80px]">
                        <div className="text-sm font-semibold">
                          {plan.totalCount}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Total
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

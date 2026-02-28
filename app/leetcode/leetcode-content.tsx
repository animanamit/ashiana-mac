import dynamic from "next/dynamic";
import Link from "next/link";
import { getLeetCodePageData } from "@/lib/server-data";

// Dynamic imports for interactive client components
const SimpleLeetCodeInsights = dynamic(
  () =>
    import("@/components/leetcode/simple-leetcode-insights").then((mod) => ({
      default: mod.SimpleLeetCodeInsights,
    })),
  {
    loading: () => (
      <div className="h-20 bg-muted/20 animate-pulse rounded-lg" />
    ),
  }
);

const LeetCodeActivityChart = dynamic(
  () =>
    import("@/components/leetcode/leetcode-activity-chart-client").then(
      (mod) => ({ default: mod.LeetCodeActivityChart })
    ),
  {
    loading: () => (
      <div className="h-48 bg-muted/20 animate-pulse rounded-lg" />
    ),
  }
);

export async function LeetcodeContent() {
  const { stats } = await getLeetCodePageData();

  const completionRate =
    stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Main Grid */}
      <div className="grid gap-6">
        {/* Overall Stats - Server Rendered */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Overview
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
            <div className="space-y-1">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Total Problems
              </p>
              <p className="text-3xl font-light tracking-tight">
                {stats.total}
              </p>
              <p className="text-xs text-muted-foreground">In database</p>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Completed
              </p>
              <p className="text-3xl font-light tracking-tight">
                {stats.completed}
              </p>
              <div className="w-full bg-muted rounded-full h-1 mt-2">
                <div
                  className="bg-foreground h-1 rounded-full transition-all duration-300"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {completionRate}% solved
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Easy Completed
              </p>
              <p className="text-3xl font-light tracking-tight">
                {stats.completedEasy}
              </p>
              <p className="text-xs text-muted-foreground">Easy problems</p>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Medium Completed
              </p>
              <p className="text-3xl font-light tracking-tight">
                {stats.completedMedium}
              </p>
              <p className="text-xs text-muted-foreground">Medium problems</p>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Hard Completed
              </p>
              <p className="text-3xl font-light tracking-tight">
                {stats.completedHard}
              </p>
              <p className="text-xs text-muted-foreground">Hard problems</p>
            </div>
          </div>
        </div>

        {/* Quick links */}
        <div className="rounded-lg border border-border bg-card/50 p-4">
          <div className="flex gap-4 justify-center">
            <Link
              href="/leetcode/learnings"
              className="text-sm text-blue-600 hover:text-blue-800 underline"
            >
              View Learning Notes
            </Link>
            <span className="text-muted-foreground">•</span>
            <Link
              href="/review-queue"
              className="text-sm text-blue-600 hover:text-blue-800 underline"
            >
              Review Queue
            </Link>
            <span className="text-muted-foreground">•</span>
            <Link
              href="/leetcode/study-plans"
              className="text-sm text-blue-600 hover:text-blue-800 underline"
            >
              Study Plans
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

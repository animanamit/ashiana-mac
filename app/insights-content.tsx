import dynamic from "next/dynamic";
import Link from "next/link";
import { ErrorBoundaryWrapper } from "@/components/ui/error-boundary";
import { Suspense } from "react";
import { getBasicStats, getAllProblems } from "@/lib/server-data";
import { SourceCodeIcon, Book01Icon, Target01Icon, ChartIncreaseIcon, LinkSquare01Icon, FireIcon } from "hugeicons-react";

// Lazy load GitHub contribution graph
const GitHubContributions = dynamic(
  () =>
    import("@/components/github/github-contributions").then((mod) => ({
      default: mod.GitHubContributions,
    })),
  {
    loading: () => (
      <div className="h-32 bg-secondary/50 animate-pulse rounded-lg" />
    ),
  }
);

// Calculate streak from daily activity
function calculateStreak(dailyActivity: Record<string, number>): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const toDateString = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  let streak = 0;
  let checkDate = new Date(today);

  // If today has no activity, start from yesterday
  if ((dailyActivity[toDateString(checkDate)] || 0) === 0) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // Count consecutive active days
  while ((dailyActivity[toDateString(checkDate)] || 0) > 0 && streak < 365) {
    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return streak;
}

// Calculate today's progress
function calculateTodayProgress(problems: any[]): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayString = today.toISOString().split("T")[0];

  return problems.filter(p => {
    if (p.status !== "completed" || !p.completedAt) return false;
    const completedDate = new Date(p.completedAt).toISOString().split("T")[0];
    return completedDate === todayString;
  }).length;
}

export async function InsightsContent() {
  const [stats, problems] = await Promise.all([
    getBasicStats(),
    getAllProblems(),
  ]);

  const streak = stats ? calculateStreak(stats.dailyActivity) : 0;
  const todayCount = calculateTodayProgress(problems);
  const completionRate = stats && stats.easyTotal + stats.mediumTotal + stats.hardTotal > 0
    ? Math.round((stats.totalCompleted / (stats.easyTotal + stats.mediumTotal + stats.hardTotal)) * 100)
    : 0;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Hero Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Today */}
        <div className="group relative overflow-hidden rounded-lg border border-border/60 bg-card p-5 transition-all duration-200 hover:border-[hsl(152_50%_30%)]">
          <div className="absolute top-3 right-3 opacity-10 group-hover:opacity-20 transition-opacity">
            <Target01Icon className="h-8 w-8 text-[hsl(152_50%_50%)]" />
          </div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground font-mono">
            Today
          </p>
          <p className="mt-2 text-3xl font-light tracking-tighter text-[hsl(152_50%_55%)]">
            {todayCount}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            problems solved
          </p>
        </div>

        {/* Streak */}
        <div className="group relative overflow-hidden rounded-lg border border-border/60 bg-card p-5 transition-all duration-200 hover:border-[hsl(30_70%_30%)]">
          <div className="absolute top-3 right-3 opacity-10 group-hover:opacity-20 transition-opacity">
            <FireIcon className="h-8 w-8 text-[hsl(30_70%_55%)]" />
          </div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground font-mono">
            Streak
          </p>
          <p className="mt-2 text-3xl font-light tracking-tighter text-[hsl(30_70%_60%)]">
            {streak}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            day{streak !== 1 ? 's' : ''} active
          </p>
        </div>

        {/* Total Solved */}
        <div className="group relative overflow-hidden rounded-lg border border-border/60 bg-card p-5 transition-all duration-200 hover:border-[hsl(193_65%_30%)]">
          <div className="absolute top-3 right-3 opacity-10 group-hover:opacity-20 transition-opacity">
            <SourceCodeIcon className="h-8 w-8 text-[hsl(193_65%_45%)]" />
          </div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground font-mono">
            Solved
          </p>
          <p className="mt-2 text-3xl font-light tracking-tighter text-[hsl(193_65%_50%)]">
            {stats?.totalCompleted || 0}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            total problems
          </p>
        </div>

        {/* This Week */}
        <div className="group relative overflow-hidden rounded-lg border border-border/60 bg-card p-5 transition-all duration-200 hover:border-[hsl(265_50%_35%)]">
          <div className="absolute top-3 right-3 opacity-10 group-hover:opacity-20 transition-opacity">
            <ChartIncreaseIcon className="h-8 w-8 text-[hsl(265_50%_55%)]" />
          </div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground font-mono">
            This Week
          </p>
          <p className="mt-2 text-3xl font-light tracking-tighter text-[hsl(265_50%_60%)]">
            {stats?.thisWeek || 0}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            problems
          </p>
        </div>
      </div>

      {/* Difficulty Progress */}
      <div className="rounded-lg border border-border/60 bg-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground font-mono">
            Progress by Difficulty
          </h3>
          <span className="text-xs text-muted-foreground font-mono">{completionRate}%</span>
        </div>

        <div className="space-y-4">
          {/* Easy */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[hsl(152_50%_55%)] font-medium text-xs">Easy</span>
              <span className="text-muted-foreground text-xs font-mono">
                {stats?.easyCompleted || 0}/{stats?.easyTotal || 0}
              </span>
            </div>
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-[hsl(152_50%_45%)] rounded-full transition-all duration-500"
                style={{ width: `${stats && stats.easyTotal > 0 ? (stats.easyCompleted / stats.easyTotal) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* Medium */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[hsl(45_65%_55%)] font-medium text-xs">Medium</span>
              <span className="text-muted-foreground text-xs font-mono">
                {stats?.mediumCompleted || 0}/{stats?.mediumTotal || 0}
              </span>
            </div>
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-[hsl(45_65%_48%)] rounded-full transition-all duration-500"
                style={{ width: `${stats && stats.mediumTotal > 0 ? (stats.mediumCompleted / stats.mediumTotal) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* Hard */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[hsl(0_55%_55%)] font-medium text-xs">Hard</span>
              <span className="text-muted-foreground text-xs font-mono">
                {stats?.hardCompleted || 0}/{stats?.hardTotal || 0}
              </span>
            </div>
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-[hsl(0_55%_48%)] rounded-full transition-all duration-500"
                style={{ width: `${stats && stats.hardTotal > 0 ? (stats.hardCompleted / stats.hardTotal) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Link
          href="/leetcode/study-plans"
          className="group flex items-center gap-4 rounded-lg border border-border/60 bg-card p-4 transition-all duration-200 hover:border-border hover:bg-secondary/50"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[hsl(193_65%_42%/0.1)] text-[hsl(193_65%_50%)] group-hover:bg-[hsl(193_65%_42%/0.15)] transition-colors">
            <Book01Icon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">Study Plans</p>
            <p className="text-xs text-muted-foreground">Browse and track progress</p>
          </div>
          <LinkSquare01Icon className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>

        <Link
          href="/review-queue"
          className="group flex items-center gap-4 rounded-lg border border-border/60 bg-card p-4 transition-all duration-200 hover:border-border hover:bg-secondary/50"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[hsl(45_65%_50%/0.1)] text-[hsl(45_65%_55%)] group-hover:bg-[hsl(45_65%_50%/0.15)] transition-colors">
            <Target01Icon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">Review Queue</p>
            <p className="text-xs text-muted-foreground">Problems due for review</p>
          </div>
          <LinkSquare01Icon className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>

        <Link
          href="/leetcode/learnings"
          className="group flex items-center gap-4 rounded-lg border border-border/60 bg-card p-4 transition-all duration-200 hover:border-border hover:bg-secondary/50"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[hsl(265_50%_55%/0.1)] text-[hsl(265_50%_55%)] group-hover:bg-[hsl(265_50%_55%/0.15)] transition-colors">
            <SourceCodeIcon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">Learning Notes</p>
            <p className="text-xs text-muted-foreground">Your saved insights</p>
          </div>
          <LinkSquare01Icon className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>
      </div>

      {/* GitHub Contributions */}
      <div className="space-y-4 hidden md:block">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground font-mono">
            GitHub Contributions 2026
          </span>
          <div className="h-px flex-1 bg-border/50" />
        </div>
        <ErrorBoundaryWrapper componentName="GitHub Contributions">
          <Suspense
            fallback={
              <div className="h-32 bg-secondary/30 animate-pulse rounded-lg" />
            }
          >
            <GitHubContributions />
          </Suspense>
        </ErrorBoundaryWrapper>
      </div>
    </div>
  );
}

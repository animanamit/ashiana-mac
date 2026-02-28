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
      <div className="h-32 bg-muted/20 animate-pulse rounded-lg" />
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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Today */}
        <div className="group relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-emerald-500/5 to-emerald-500/10 p-6 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5">
          <div className="absolute top-3 right-3 opacity-20 group-hover:opacity-40 transition-opacity">
            <Target01Icon className="h-8 w-8 text-emerald-500" />
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Today
          </p>
          <p className="mt-2 text-4xl font-light tracking-tighter text-emerald-600 dark:text-emerald-400">
            {todayCount}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            problems solved
          </p>
        </div>

        {/* Streak */}
        <div className="group relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-orange-500/5 to-orange-500/10 p-6 transition-all hover:border-orange-500/30 hover:shadow-lg hover:shadow-orange-500/5">
          <div className="absolute top-3 right-3 opacity-20 group-hover:opacity-40 transition-opacity">
            <FireIcon className="h-8 w-8 text-orange-500" />
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-orange-600 dark:text-orange-400">
            Streak
          </p>
          <p className="mt-2 text-4xl font-light tracking-tighter text-orange-600 dark:text-orange-400">
            {streak}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            day{streak !== 1 ? 's' : ''} active
          </p>
        </div>

        {/* Total Solved */}
        <div className="group relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-blue-500/5 to-blue-500/10 p-6 transition-all hover:border-blue-500/30 hover:shadow-lg hover:shadow-blue-500/5">
          <div className="absolute top-3 right-3 opacity-20 group-hover:opacity-40 transition-opacity">
            <SourceCodeIcon className="h-8 w-8 text-blue-500" />
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Solved
          </p>
          <p className="mt-2 text-4xl font-light tracking-tighter text-blue-600 dark:text-blue-400">
            {stats?.totalCompleted || 0}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            total problems
          </p>
        </div>

        {/* This Week */}
        <div className="group relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-purple-500/5 to-purple-500/10 p-6 transition-all hover:border-purple-500/30 hover:shadow-lg hover:shadow-purple-500/5">
          <div className="absolute top-3 right-3 opacity-20 group-hover:opacity-40 transition-opacity">
            <ChartIncreaseIcon className="h-8 w-8 text-purple-500" />
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-purple-600 dark:text-purple-400">
            This Week
          </p>
          <p className="mt-2 text-4xl font-light tracking-tighter text-purple-600 dark:text-purple-400">
            {stats?.thisWeek || 0}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            problems
          </p>
        </div>
      </div>

      {/* Difficulty Progress */}
      <div className="rounded-2xl border border-border/50 bg-card/50 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
            Progress by Difficulty
          </h3>
          <span className="text-xs text-muted-foreground">{completionRate}% overall</span>
        </div>
        
        <div className="space-y-4">
          {/* Easy */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">Easy</span>
              <span className="text-muted-foreground">
                {stats?.easyCompleted || 0} / {stats?.easyTotal || 0}
              </span>
            </div>
            <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${stats && stats.easyTotal > 0 ? (stats.easyCompleted / stats.easyTotal) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* Medium */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-amber-600 dark:text-amber-400 font-medium">Medium</span>
              <span className="text-muted-foreground">
                {stats?.mediumCompleted || 0} / {stats?.mediumTotal || 0}
              </span>
            </div>
            <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-500"
                style={{ width: `${stats && stats.mediumTotal > 0 ? (stats.mediumCompleted / stats.mediumTotal) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* Hard */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-rose-600 dark:text-rose-400 font-medium">Hard</span>
              <span className="text-muted-foreground">
                {stats?.hardCompleted || 0} / {stats?.hardTotal || 0}
              </span>
            </div>
            <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-rose-500 to-rose-400 rounded-full transition-all duration-500"
                style={{ width: `${stats && stats.hardTotal > 0 ? (stats.hardCompleted / stats.hardTotal) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link 
          href="/leetcode/study-plans"
          className="group flex items-center gap-4 rounded-2xl border border-border/50 bg-card/50 p-5 transition-all hover:border-foreground/20 hover:bg-card"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 group-hover:bg-blue-500/20 transition-colors">
            <Book01Icon className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="font-medium">Study Plans</p>
            <p className="text-sm text-muted-foreground">Browse and track progress</p>
          </div>
          <LinkSquare01Icon className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>

        <Link 
          href="/review-queue"
          className="group flex items-center gap-4 rounded-2xl border border-border/50 bg-card/50 p-5 transition-all hover:border-foreground/20 hover:bg-card"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 group-hover:bg-amber-500/20 transition-colors">
            <Target01Icon className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="font-medium">Review Queue</p>
            <p className="text-sm text-muted-foreground">Problems due for review</p>
          </div>
          <LinkSquare01Icon className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>

        <Link 
          href="/leetcode/learnings"
          className="group flex items-center gap-4 rounded-2xl border border-border/50 bg-card/50 p-5 transition-all hover:border-foreground/20 hover:bg-card"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 group-hover:bg-purple-500/20 transition-colors">
            <SourceCodeIcon className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="font-medium">Learning Notes</p>
            <p className="text-sm text-muted-foreground">Your saved insights</p>
          </div>
          <LinkSquare01Icon className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>
      </div>

      {/* GitHub Contributions - Keep as client component */}
      <div className="space-y-4 hidden md:block">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            GitHub Contributions 2026
          </span>
          <div className="h-px flex-1 bg-border/50" />
        </div>
        <ErrorBoundaryWrapper componentName="GitHub Contributions">
          <Suspense
            fallback={
              <div className="h-32 bg-muted/20 animate-pulse rounded-lg" />
            }
          >
            <GitHubContributions />
          </Suspense>
        </ErrorBoundaryWrapper>
      </div>
    </div>
  );
}

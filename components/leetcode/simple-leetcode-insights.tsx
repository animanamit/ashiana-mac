import { getBasicStats, getAllProblems } from "@/lib/server-data";
import { LeetcodeProblem } from "@/lib/leetcode-types";

// Helper functions to calculate time-based comparisons for LeetCode problems
function calculateLeetCodeComparisons(problems: LeetcodeProblem[]) {
  const now = new Date();

  // Today's count
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const todayString = today.toISOString().split("T")[0];

  // Weekly comparison - Monday to Sunday
  const currentWeekStart = new Date(now);
  const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
  const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // If Sunday, go back 6 days; otherwise go back (day - 1) days
  currentWeekStart.setDate(now.getDate() - daysFromMonday); // Start of current week (Monday)
  currentWeekStart.setHours(0, 0, 0, 0);

  const lastWeekStart = new Date(currentWeekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);
  const lastWeekEnd = new Date(currentWeekStart);
  lastWeekEnd.setMilliseconds(-1);

  // Monthly comparison
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(
    now.getFullYear(),
    now.getMonth(),
    0,
    23,
    59,
    59,
    999
  );

  let todayCount = 0;
  let currentWeekCount = 0;
  let lastWeekCount = 0;
  let currentMonthCount = 0;
  let lastMonthCount = 0;

  problems.forEach((problem) => {
    if (problem.status === "completed" && problem.completedAt) {
      const date = new Date(problem.completedAt);
      const dateString = date.toISOString().split("T")[0];

      // Today's count
      if (dateString === todayString) {
        todayCount += 1;
      }

      // Weekly counts
      if (date >= currentWeekStart) {
        currentWeekCount += 1;
      } else if (date >= lastWeekStart && date < currentWeekStart) {
        lastWeekCount += 1;
      }

      // Monthly counts
      if (date >= currentMonthStart) {
        currentMonthCount += 1;
      } else if (date >= lastMonthStart && date <= lastMonthEnd) {
        lastMonthCount += 1;
      }
    }
  });

  return {
    today: todayCount,
    weekly: { current: currentWeekCount, last: lastWeekCount },
    monthly: { current: currentMonthCount, last: lastMonthCount },
  };
}

export async function SimpleLeetCodeInsights() {
  const [insights, problems] = await Promise.all([
    getBasicStats(),
    getAllProblems(),
  ]);

  if (!insights) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-foreground/20" />
          <p className="text-sm text-muted-foreground">Loading insights</p>
        </div>
      </div>
    );
  }

  // Calculate weekly and monthly comparisons
  const comparisons = calculateLeetCodeComparisons(problems);

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
      <div className="space-y-1">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Total Solved
        </p>
        <p className="text-2xl font-light tracking-tight">
          {insights.totalCompleted}
        </p>
        <p className="text-xs text-muted-foreground">All difficulties</p>
      </div>

      <div className="space-y-1">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          This Week
        </p>
        <p className="text-2xl font-light tracking-tight">
          {comparisons.weekly.current}
          {comparisons.weekly.current !== comparisons.weekly.last && (
            <span
              className={`text-xs ml-1 ${
                comparisons.weekly.current > comparisons.weekly.last
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {comparisons.weekly.current > comparisons.weekly.last ? "+" : ""}
              {comparisons.weekly.current - comparisons.weekly.last}
            </span>
          )}
        </p>
        <p className="text-xs text-muted-foreground">Current week</p>
      </div>

      <div className="space-y-1">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          This Month
        </p>
        <p className="text-2xl font-light tracking-tight">
          {comparisons.monthly.current}
          {comparisons.monthly.current !== comparisons.monthly.last && (
            <span
              className={`text-xs ml-1 ${
                comparisons.monthly.current > comparisons.monthly.last
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {comparisons.monthly.current > comparisons.monthly.last
                ? "+"
                : ""}
              {comparisons.monthly.current - comparisons.monthly.last}
            </span>
          )}
        </p>
        <p className="text-xs text-muted-foreground">Current month</p>
      </div>

      <div className="space-y-1">
        <p className="text-[10px] font-medium uppercase tracking-wider text-green-600">
          Easy
        </p>
        <p className="text-2xl font-light tracking-tight">
          {insights.easyCompleted}
          <span className="text-sm text-muted-foreground ml-1">
            / {insights.easyTotal}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {Math.round((insights.easyCompleted / insights.easyTotal) * 100)}%
          complete
        </p>
      </div>

      <div className="space-y-1">
        <p className="text-[10px] font-medium uppercase tracking-wider text-yellow-600">
          Medium
        </p>
        <p className="text-2xl font-light tracking-tight">
          {insights.mediumCompleted}
          <span className="text-sm text-muted-foreground ml-1">
            / {insights.mediumTotal}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {Math.round((insights.mediumCompleted / insights.mediumTotal) * 100)}%
          complete
        </p>
      </div>

      <div className="space-y-1">
        <p className="text-[10px] font-medium uppercase tracking-wider text-red-600">
          Hard
        </p>
        <p className="text-2xl font-light tracking-tight">
          {insights.hardCompleted}
          <span className="text-sm text-muted-foreground ml-1">
            / {insights.hardTotal}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {Math.round((insights.hardCompleted / insights.hardTotal) * 100)}%
          complete
        </p>
      </div>
    </div>
  );
}

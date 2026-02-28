"use client";

import { useEffect, useState } from "react";
import {
  ContributionGraph,
  ContributionGraphBlock,
  ContributionGraphCalendar,
  ContributionGraphFooter,
  ContributionGraphLegend,
} from "@/components/ui/kibo-ui/contribution-graph";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ContributionData {
  date: string;
  count: number;
  level: number;
}

interface GitHubResponse {
  total: Record<string, number>;
  contributions: Array<{
    date: string;
    count: number;
    level: number;
  }>;
}

const username = "animanamit";
const targetYear = 2026;

async function fetchGitHubContributions(
  signal?: AbortSignal
): Promise<{ contributions: ContributionData[]; total: number }> {
  try {
    // Check if the request was aborted before starting
    if (signal?.aborted) {
      throw new DOMException("Request was aborted", "AbortError");
    }

    const url = new URL(
      `/v4/${username}`,
      "https://github-contributions-api.jogruber.de"
    );
    url.searchParams.set("y", targetYear.toString());

    const response = await fetch(url, {
      signal,
      next: { revalidate: 60 * 60 * 24 }, // Cache for 24 hours
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch: ${response.status}`);
    }

    const data = (await response.json()) as GitHubResponse;
    const total = data.total[targetYear] || 0;

    // Filter contributions to only include target year data
    const filteredContributions = data.contributions.filter((contribution) => {
      const date = new Date(contribution.date);
      return date.getFullYear() === targetYear;
    });

    return {
      contributions: filteredContributions,
      total,
    };
  } catch (error) {
    // Don't log AbortError as it's expected when cancelling requests
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error; // Re-throw so the calling code can handle it
    }
    console.error("Error fetching GitHub contributions:", error);
    return { contributions: [], total: 0 };
  }
}

// Helper functions to calculate time-based stats
function calculateWeeklyStats(contributions: ContributionData[]) {
  const now = new Date();
  const currentWeekStart = new Date(now);
  // Start of current week (Monday) - getDay() returns 0-6, we want Monday (1) to be start
  const dayOfWeek = now.getDay();
  const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Sunday = 6 days from Monday, others = day - 1
  currentWeekStart.setDate(now.getDate() - daysFromMonday);
  currentWeekStart.setHours(0, 0, 0, 0);

  const lastWeekStart = new Date(currentWeekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);
  const lastWeekEnd = new Date(currentWeekStart);
  lastWeekEnd.setMilliseconds(-1);

  let currentWeekCount = 0;
  let lastWeekCount = 0;

  contributions.forEach((contrib) => {
    const date = new Date(contrib.date);
    if (date >= currentWeekStart) {
      currentWeekCount += contrib.count;
    } else if (date >= lastWeekStart && date < currentWeekStart) {
      lastWeekCount += contrib.count;
    }
  });

  return { currentWeek: currentWeekCount, lastWeek: lastWeekCount };
}

function calculateTodayStats(contributions: ContributionData[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayString = today.toISOString().split("T")[0];

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayString = yesterday.toISOString().split("T")[0];

  let todayCount = 0;
  let yesterdayCount = 0;

  contributions.forEach((contrib) => {
    if (contrib.date === todayString) {
      todayCount = contrib.count;
    } else if (contrib.date === yesterdayString) {
      yesterdayCount = contrib.count;
    }
  });

  return { today: todayCount, yesterday: yesterdayCount };
}

function calculateMonthlyStats(contributions: ContributionData[]) {
  const now = new Date();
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

  let currentMonthCount = 0;
  let lastMonthCount = 0;

  contributions.forEach((contrib) => {
    const date = new Date(contrib.date);
    if (date >= currentMonthStart) {
      currentMonthCount += contrib.count;
    } else if (date >= lastMonthStart && date <= lastMonthEnd) {
      lastMonthCount += contrib.count;
    }
  });

  return { currentMonth: currentMonthCount, lastMonth: lastMonthCount };
}

export function GitHubContributions() {
  const [data, setData] = useState<ContributionData[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [weeklyStats, setWeeklyStats] = useState({
    currentWeek: 0,
    lastWeek: 0,
  });
  const [monthlyStats, setMonthlyStats] = useState({
    currentMonth: 0,
    lastMonth: 0,
  });
  const [todayStats, setTodayStats] = useState({ today: 0, yesterday: 0 });

  useEffect(() => {
    let mounted = true;
    const abortController = new AbortController();

    fetchGitHubContributions(abortController.signal)
      .then(({ contributions, total: totalCount }) => {
        if (mounted) {
          setData(contributions);
          setTotal(totalCount);
          setError(null);

          // Calculate weekly and monthly stats
          const weeklyStats = calculateWeeklyStats(contributions);
          const monthlyStats = calculateMonthlyStats(contributions);
          const todayData = calculateTodayStats(contributions);

          setWeeklyStats(weeklyStats);
          setMonthlyStats(monthlyStats);
          setTodayStats(todayData);
        }
      })
      .catch((err) => {
        if (mounted && err.name !== "AbortError") {
          setError(err.message);
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
      abortController.abort();
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-foreground/20" />
          <p className="text-sm text-muted-foreground">Loading contributions</p>
        </div>
      </div>
    );
  }

  if (error || data.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-6">
        <div className="text-center py-8">
          <p className="text-sm text-muted-foreground">
            {error ? `Error: ${error}` : "No contribution data available"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 overflow-hidden">
      {/* Header Stats Row - matching LeetCode grid layout */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Total
          </p>
          <p className={`text-2xl font-light tracking-tight `}>
            {total.toLocaleString()}
          </p>
          <p className="text-xs text-muted-foreground">&nbsp;</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Today
          </p>
          <p className={`text-2xl font-light tracking-tight `}>
            {todayStats.today}
            {todayStats.today !== todayStats.yesterday && (
              <span
                className={`text-xs ml-1 ${
                  todayStats.today > todayStats.yesterday
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                {todayStats.today > todayStats.yesterday ? "+" : ""}
                {todayStats.today - todayStats.yesterday}
              </span>
            )}
          </p>
          <p className="text-xs text-muted-foreground">&nbsp;</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            This Week
          </p>
          <p className={`text-2xl font-light tracking-tight `}>
            {weeklyStats.currentWeek}
            {weeklyStats.currentWeek !== weeklyStats.lastWeek && (
              <span
                className={`text-xs ml-1 ${
                  weeklyStats.currentWeek > weeklyStats.lastWeek
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                {weeklyStats.currentWeek > weeklyStats.lastWeek ? "+" : ""}
                {weeklyStats.currentWeek - weeklyStats.lastWeek}
              </span>
            )}
          </p>
          <p className="text-xs text-muted-foreground">&nbsp;</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            This Month
          </p>
          <p className={`text-2xl font-light tracking-tight `}>
            {monthlyStats.currentMonth}
            {monthlyStats.currentMonth !== monthlyStats.lastMonth && (
              <span
                className={`text-xs ml-1 ${
                  monthlyStats.currentMonth > monthlyStats.lastMonth
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                {monthlyStats.currentMonth > monthlyStats.lastMonth ? "+" : ""}
                {monthlyStats.currentMonth - monthlyStats.lastMonth}
              </span>
            )}
          </p>
          <p className="text-xs text-muted-foreground">&nbsp;</p>
        </div>

        {/* Empty columns to align with LeetCode metrics */}
        <div></div>
        <div></div>
      </div>

      {/* Contribution Graph */}
      <div className="w-full overflow-hidden">
        <TooltipProvider>
          <ContributionGraph
            data={data}
            blockSize={16}
            blockMargin={6}
            weekStart={1}
            className="w-full"
            style={{ width: "100%" }}
          >
            <ContributionGraphCalendar
              className="w-full"
              style={{ width: "100%" }}
            >
              {({ activity, dayIndex, weekIndex }) => (
                <Tooltip key={`${weekIndex}-${dayIndex}`}>
                  <TooltipTrigger asChild>
                    <ContributionGraphBlock
                      activity={activity}
                      dayIndex={dayIndex}
                      weekIndex={weekIndex}
                      style={{
                        fill: `hsl(var(--contrib-level-${activity.level}))`,
                      }}
                      className="stroke-[0.5px] stroke-border"
                    />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-sm">
                      {activity.count} contribution
                      {activity.count !== 1 ? "s" : ""} on{" "}
                      {new Date(activity.date).toLocaleDateString("en-US", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                  </TooltipContent>
                </Tooltip>
              )}
            </ContributionGraphCalendar>
            <ContributionGraphFooter>
              <ContributionGraphLegend>
                {({ level }) => (
                  <svg height={14} width={14}>
                    <rect
                      className="stroke-[0.5px] stroke-border"
                      style={{
                        fill: `hsl(var(--contrib-level-${level}))`,
                      }}
                      height={14}
                      rx={1}
                      ry={1}
                      width={14}
                    />
                  </svg>
                )}
              </ContributionGraphLegend>
            </ContributionGraphFooter>
          </ContributionGraph>
        </TooltipProvider>
      </div>
    </div>
  );
}

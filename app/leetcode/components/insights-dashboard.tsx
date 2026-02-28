"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ChartIncreaseIcon,
  Calendar01Icon,
  Target01Icon,
  FireIcon,
  Award01Icon,
  RefreshIcon,
  ArrowUp01Icon,
  ArrowDown01Icon,
  AnalyticsUpIcon
} from "hugeicons-react";
import { useState } from "react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis } from "recharts";

const activityChartConfig = {
  count: {
    label: "Problems Solved",
    color: "hsl(193, 65%, 42%)",
  },
} satisfies ChartConfig;

export const InsightsDashboard = () => {
  const [showDetailedStats, setShowDetailedStats] = useState(false);
  const insights = useQuery(api.insights.getInsights);

  if (!insights) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-border border-t-foreground/20 mx-auto"></div>
          <p className="text-center text-muted-foreground mt-4">Loading insights...</p>
        </CardContent>
      </Card>
    );
  }

  // Calculate week-over-week change using proper previous week data
  const weekChange = insights.completedThisWeek - insights.completedPreviousWeek;
  const weekChangePercent = insights.completedPreviousWeek > 0
    ? Math.round((weekChange / insights.completedPreviousWeek) * 100)
    : 0;

  // Format daily activity for chart
  const last7DaysActivity = Object.entries(insights.dailyActivity)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 7)
    .reverse();

  const chartData = last7DaysActivity.map(([date, count]) => {
    const dayName = new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' });
    return {
      date,
      day: dayName,
      count
    };
  });

  return (
    <div className="space-y-6">
      {/* Main Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Target01Icon className="w-4 h-4" />
              This Week
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insights.completedThisWeek}</div>
            <div className="flex items-center gap-1 text-sm">
              {weekChangePercent > 0 ? (
                <>
                  <ArrowUp01Icon className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-400">+{weekChangePercent}%</span>
                </>
              ) : weekChangePercent < 0 ? (
                <>
                  <ArrowDown01Icon className="w-4 h-4 text-rose-400" />
                  <span className="text-rose-400">{weekChangePercent}%</span>
                </>
              ) : (
                <span className="text-muted-foreground">No change</span>
              )}
              <span className="text-muted-foreground">vs last week</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Calendar01Icon className="w-4 h-4" />
              This Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insights.completedThisMonth}</div>
            <div className="text-sm text-muted-foreground">
              Last 30 days: {insights.completedLast30Days}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <FireIcon className="w-4 h-4" />
              Current Streak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insights.currentStreak} days</div>
            <div className="text-sm text-muted-foreground">
              Max: {insights.maxStreak} days
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <RefreshIcon className="w-4 h-4" />
              Reviews
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insights.problemsNeedingReview}</div>
            <div className="text-sm text-muted-foreground">
              Problems to review
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <AnalyticsUpIcon className="w-5 h-5" />
            Last 7 Days Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-32">
            <ChartContainer config={activityChartConfig}>
              <BarChart data={chartData}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} />
                <YAxis hide />
                <ChartTooltip
                  content={<ChartTooltipContent />}
                  labelFormatter={(label) => `${label}`}
                />
                <Bar dataKey="count" fill="hsl(193, 65%, 42%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </div>
        </CardContent>
      </Card>

      {/* Difficulty Breakdown */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-lg flex items-center gap-2">
              <Award01Icon className="w-5 h-5" />
              Progress by Difficulty
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDetailedStats(!showDetailedStats)}
            >
              {showDetailedStats ? "Hide Details" : "Show Details"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(insights.difficultyStats).map(([difficulty, stats]) => {
              const percentage = stats.total > 0
                ? Math.round((stats.completed / stats.total) * 100)
                : 0;

              const difficultyColors = {
                Easy: "bg-emerald-500",
                Medium: "bg-amber-500",
                Hard: "bg-rose-500"
              };

              return (
                <div key={difficulty}>
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{difficulty}</span>
                      <span className="text-sm text-muted-foreground">
                        {stats.completed} / {stats.total}
                      </span>
                    </div>
                    <span className="text-sm font-medium">{percentage}%</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-1.5">
                    <div
                      className={`${difficultyColors[difficulty as keyof typeof difficultyColors]} h-1.5 rounded-full transition-all duration-300`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  {showDetailedStats && (
                    <div className="mt-2 text-sm text-muted-foreground flex gap-4">
                      <span>This week: {stats.completedThisWeek}</span>
                      <span>This month: {stats.completedThisMonth}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Time Period Stats */}
      {showDetailedStats && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <ChartIncreaseIcon className="w-5 h-5" />
              Time Period Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <div className="text-2xl font-bold">{insights.completedToday}</div>
                <div className="text-sm text-muted-foreground">Today</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{insights.completedLast7Days}</div>
                <div className="text-sm text-muted-foreground">Last 7 days</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{insights.completedLast30Days}</div>
                <div className="text-sm text-muted-foreground">Last 30 days</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{insights.completedLast90Days}</div>
                <div className="text-sm text-muted-foreground">Last 90 days</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{insights.totalReviews}</div>
                <div className="text-sm text-muted-foreground">Total reviews</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{insights.averageReviewsPerProblem}</div>
                <div className="text-sm text-muted-foreground">Avg reviews/problem</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Category Breakdown */}
      {showDetailedStats && insights.topCategories.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Top Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {insights.topCategories.slice(0, 5).map((cat) => (
                <div key={cat.category} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{cat.category}</span>
                    <Badge variant="outline" className="text-xs">
                      {cat.completed}/{cat.total}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-secondary rounded-full h-1.5">
                      <div
                        className="bg-[hsl(193_65%_42%)] h-1.5 rounded-full"
                        style={{ width: `${cat.percentage}%` }}
                      />
                    </div>
                    <span className="text-sm text-muted-foreground w-12 text-right">
                      {cat.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

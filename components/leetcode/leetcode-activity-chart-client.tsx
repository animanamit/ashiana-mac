"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis } from "recharts";

const activityChartConfig = {
  easy: {
    label: "Easy",
    color: "hsl(var(--difficulty-easy))",
  },
  medium: {
    label: "Medium",
    color: "hsl(var(--difficulty-medium))",
  },
  hard: {
    label: "Hard",
    color: "hsl(var(--difficulty-hard))",
  },
} satisfies ChartConfig;

export function LeetCodeActivityChart() {
  const insights = useQuery(api.insights.getBasicStats);

  if (!insights) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-foreground/20" />
          <p className="text-sm text-muted-foreground">Loading activity</p>
        </div>
      </div>
    );
  }

  // Format daily activity for chart (last 14 days) with difficulty breakdown
  // Check if we have the new format with difficulty breakdown
  const hasBreakdown =
    insights.dailyActivityByDifficulty !== undefined &&
    Object.keys(insights.dailyActivityByDifficulty).length > 0;

  // Use the appropriate data source
  const activityData = hasBreakdown
    ? insights.dailyActivityByDifficulty
    : insights.dailyActivity;

  // Ensure we have data to display
  if (!activityData || Object.keys(activityData).length === 0) {
    // Create empty data for current week (Monday-Sunday) if no activity
    const emptyData = [];
    const today = new Date();
    const currentDay = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const monday = new Date(today);
    monday.setDate(today.getDate() - (currentDay === 0 ? 6 : currentDay - 1)); // Get Monday of current week

    for (let i = 0; i < 7; i++) {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      emptyData.push({
        date: date.toISOString().split("T")[0],
        day: date.toLocaleDateString("en-US", { weekday: "short" }),
        easy: 0,
        medium: 0,
        hard: 0,
        total: 0,
      });
    }
    return (
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5">
              <div
                className="h-2 w-2 rounded-sm"
                style={{ backgroundColor: "hsl(var(--difficulty-easy))" }}
              />
              <span className="text-muted-foreground">Easy</span>
            </span>
            <span className="flex items-center gap-1.5">
              <div
                className="h-2 w-2 rounded-sm"
                style={{ backgroundColor: "hsl(var(--difficulty-medium))" }}
              />
              <span className="text-muted-foreground">Medium</span>
            </span>
            <span className="flex items-center gap-1.5">
              <div
                className="h-2 w-2 rounded-sm"
                style={{ backgroundColor: "hsl(var(--difficulty-hard))" }}
              />
              <span className="text-muted-foreground">Hard</span>
            </span>
          </div>
        </div>
        <div className="h-48">
          <ChartContainer
            config={activityChartConfig}
            className="w-full h-full"
          >
            <BarChart
              data={emptyData}
              margin={{ top: 10, right: 20, left: 5, bottom: 5 }}
              width={undefined}
              height={undefined}
            >
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                fontSize={10}
                tick={{ fill: "#6b7280" }}
                angle={-45}
                textAnchor="end"
                height={45}
              />
              <YAxis hide />
              <ChartTooltip
                content={<ChartTooltipContent />}
                labelFormatter={(label) => `${label}`}
              />
              <Bar
                dataKey="easy"
                stackId="a"
                fill="hsl(var(--difficulty-easy))"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="medium"
                stackId="a"
                fill="hsl(var(--difficulty-medium))"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="hard"
                stackId="a"
                fill="hsl(var(--difficulty-hard))"
                radius={[2, 2, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </div>
      </div>
    );
  }

  // Filter to current week (Monday-Sunday) and format for chart
  const today = new Date();
  const currentDay = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
  const monday = new Date(today);
  monday.setDate(today.getDate() - (currentDay === 0 ? 6 : currentDay - 1)); // Get Monday of current week

  const chartData = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    const dateString = date.toISOString().split("T")[0];
    const dayName = date.toLocaleDateString("en-US", { weekday: "short" });

    const data = activityData[dateString];

    // Handle both old format (number) and new format (object with difficulty breakdown)
    if (!hasBreakdown || typeof data === "number") {
      // Old format: just a count
      const count = typeof data === "number" ? data : 0;
      chartData.push({
        date: dateString,
        day: dayName,
        easy: count > 0 ? count : 0, // Show all as easy if no breakdown available
        medium: 0,
        hard: 0,
        total: count,
      });
    } else if (data) {
      // New format: breakdown by difficulty
      chartData.push({
        date: dateString,
        day: dayName,
        easy: data.easy || 0,
        medium: data.medium || 0,
        hard: data.hard || 0,
        total: (data.easy || 0) + (data.medium || 0) + (data.hard || 0),
      });
    } else {
      // No data for this day
      chartData.push({
        date: dateString,
        day: dayName,
        easy: 0,
        medium: 0,
        hard: 0,
        total: 0,
      });
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium">Activity</h3>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <div
              className="h-2 w-2 rounded-sm"
              style={{ backgroundColor: "hsl(var(--difficulty-easy))" }}
            />
            <span className="text-muted-foreground">Easy</span>
          </span>
          <span className="flex items-center gap-1.5">
            <div
              className="h-2 w-2 rounded-sm"
              style={{ backgroundColor: "hsl(var(--difficulty-medium))" }}
            />
            <span className="text-muted-foreground">Medium</span>
          </span>
          <span className="flex items-center gap-1.5">
            <div
              className="h-2 w-2 rounded-sm"
              style={{ backgroundColor: "hsl(var(--difficulty-hard))" }}
            />
            <span className="text-muted-foreground">Hard</span>
          </span>
        </div>
      </div>
      <div className="h-48">
        <ChartContainer config={activityChartConfig} className="w-full h-full">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 20, left: 5, bottom: 5 }}
            width={undefined}
            height={undefined}
          >
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              fontSize={10}
              tick={{ fill: "#6b7280" }}
              angle={-45}
              textAnchor="end"
              height={45}
            />
            <YAxis hide />
            <ChartTooltip
              content={<ChartTooltipContent />}
              labelFormatter={(label) => `${label}`}
            />
            <Bar
              dataKey="easy"
              stackId="a"
              fill="hsl(var(--difficulty-easy))"
              radius={[0, 0, 0, 0]}
            />
            <Bar
              dataKey="medium"
              stackId="a"
              fill="hsl(var(--difficulty-medium))"
              radius={[0, 0, 0, 0]}
            />
            <Bar
              dataKey="hard"
              stackId="a"
              fill="hsl(var(--difficulty-hard))"
              radius={[2, 2, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}
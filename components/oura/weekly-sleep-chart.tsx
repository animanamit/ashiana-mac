"use client";

import { useMemo } from "react";
import { Bar, BarChart, XAxis, YAxis, Cell } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import type { SleepSession } from "@/lib/oura-types";

interface WeeklySleepChartProps {
  sleepSessions: SleepSession[];
}

const chartConfig = {
  hours: {
    label: "Sleep",
    color: "#2d5a7b",
  },
} satisfies ChartConfig;

// Format date as YYYY-MM-DD in local timezone (avoids UTC conversion issues)
function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Parse date string as local date (not UTC)
function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// Subtract days from a date string, returns YYYY-MM-DD
function subtractDays(dateStr: string, days: number): string {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() - days);
  return formatLocalDate(date);
}

// Get Monday of the current week
function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Format hours for display
function formatHours(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

export function WeeklySleepChart({ sleepSessions }: WeeklySleepChartProps) {
  const weekData = useMemo(() => {
    const monday = getMonday(new Date());
    const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = formatLocalDate(today);

    // Create map of sleep night date to sleep data
    // Oura records sleep by wake-up day, but we want to show by sleep night
    // e.g., session.day = "2026-01-14" (Tue) means you slept Monday night
    const sleepByNight = new Map<string, SleepSession>();
    sleepSessions.forEach((session) => {
      // Subtract 1 day to get the night the sleep started
      const sleepNightStr = subtractDays(session.day, 1);
      sleepByNight.set(sleepNightStr, session);
    });

    // Build week data Mon-Sun (showing the night you went to sleep)
    return days.map((dayName, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      const dateStr = formatLocalDate(date);
      const session = sleepByNight.get(dateStr);
      const hours = session ? session.total_sleep_duration / 3600 : 0;
      const isFuture = dateStr >= todayStr; // Today's night hasn't happened yet

      return {
        day: dayName,
        date: dateStr,
        hours: isFuture ? 0 : hours,
        seconds: session?.total_sleep_duration || 0,
        isToday: dateStr === todayStr,
        isFuture,
        hasData: !!session && !isFuture,
      };
    });
  }, [sleepSessions]);

  // Calculate average (excluding future days and days without data)
  const avgHours = useMemo(() => {
    const validDays = weekData.filter((d) => d.hasData);
    if (validDays.length === 0) return 0;
    const total = validDays.reduce((sum, d) => sum + d.hours, 0);
    return total / validDays.length;
  }, [weekData]);

  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <div className="flex items-baseline justify-between mb-4">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          This Week
        </h3>
        <div className="text-right">
          <span className="text-2xl font-light tracking-tight">
            {avgHours.toFixed(1)}h
          </span>
          <span className="text-xs text-muted-foreground ml-1">avg/night</span>
        </div>
      </div>

      <ChartContainer config={chartConfig} className="h-[140px] w-full">
        <BarChart
          data={weekData}
          margin={{ top: 8, right: 12, left: 12, bottom: 0 }}
          barCategoryGap="12%"
        >
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            tick={({ x, y, payload }) => {
              const entry = weekData.find((d) => d.day === payload.value);
              const hoursLabel = entry?.isFuture
                ? "—"
                : entry?.hasData
                  ? entry.hours.toFixed(1)
                  : "—";
              return (
                <g transform={`translate(${x},${y})`}>
                  <text
                    x={0}
                    y={0}
                    dy={12}
                    textAnchor="middle"
                    className="fill-muted-foreground"
                    fontSize={11}
                  >
                    {payload.value}
                  </text>
                  <text
                    x={0}
                    y={0}
                    dy={26}
                    textAnchor="middle"
                    className="fill-muted-foreground"
                    fontSize={10}
                  >
                    {hoursLabel}
                  </text>
                </g>
              );
            }}
            height={40}
          />
          <YAxis hide domain={[0, 10]} />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                hideIndicator
                formatter={(value, name, item) => {
                  const data = item.payload;
                  if (data.isFuture) return <span>—</span>;
                  if (!data.hasData)
                    return <span className="text-muted-foreground">No data</span>;
                  return (
                    <span className="font-medium">
                      {formatHours(data.seconds)}
                    </span>
                  );
                }}
              />
            }
          />
          <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
            {weekData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={
                  entry.isFuture
                    ? "transparent"
                    : entry.isToday
                      ? "#4a90c2"
                      : entry.hasData
                        ? "#2d5a7b"
                        : "hsl(var(--muted))"
                }
                stroke={entry.isFuture ? "hsl(var(--border))" : "none"}
                strokeWidth={entry.isFuture ? 1 : 0}
                strokeDasharray={entry.isFuture ? "4 4" : "none"}
              />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  );
}


"use client";

import Link from "next/link";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getOuraDashboardData } from "@/lib/get-oura-data";
import { useTimezone } from "@/lib/timezone-context";
import type { SleepSession } from "@/lib/oura-types";

export const SleepWidget = ({
  isMobile = false,
}: { isMobile?: boolean } = {}) => {
  const { formatTime, formatDateTime } = useTimezone();

  // Query for dashboard data (reuses cache from sleep page)
  const { data: dashboardData } = useSuspenseQuery({
    queryKey: ["oura-dashboard"],
    queryFn: getOuraDashboardData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: (failureCount, error) => {
      // Don't retry on auth errors
      if (error instanceof Error && error.message.includes("Not authenticated")) {
        return false;
      }
      return failureCount < 3;
    },
  });

  const formatSleepHours = (
    totalSleepDurationSeconds: number | null | undefined
  ): string => {
    if (!totalSleepDurationSeconds || isNaN(totalSleepDurationSeconds)) {
      return "No data";
    }
    const hours = Math.floor(totalSleepDurationSeconds / 3600);
    const minutes = Math.floor((totalSleepDurationSeconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  const getReadinessColor = (score: number | null | undefined) => {
    if (!score) return "text-neutral-600";
    if (score >= 85) return "text-green-600";
    if (score >= 70) return "text-yellow-600";
    return "text-red-600";
  };

  const getEfficiencyColor = (efficiency: number | null | undefined) => {
    if (!efficiency) return "text-neutral-600";
    if (efficiency >= 85) return "text-green-600";
    if (efficiency >= 75) return "text-yellow-600";
    return "text-red-600";
  };

  const sleepSessions = dashboardData?.sleepSessions7Days || [];

  if (!sleepSessions || sleepSessions.length === 0) {
    return (
      <Link href="/sleep" className="block">
        <div className="bg-neutral-50 p-6 rounded-lg hover:bg-neutral-100 transition-colors">
          <h3 className="text-lg font-semibold mb-2">Sleep</h3>
          <p className="text-neutral-500 text-sm">
            No recent sleep data available
          </p>
        </div>
      </Link>
    );
  }

  const sortedData = [...sleepSessions].sort(
    (a, b) => new Date(b.day).getTime() - new Date(a.day).getTime()
  );
  const lastNight = sortedData[0];

  // Calculate 7-day averages
  const avgSleepDuration =
    sleepSessions.reduce((sum, night) => sum + (night.total_sleep_duration || 0), 0) /
    sleepSessions.length;
  const avgReadiness =
    sleepSessions.reduce((sum, night) => sum + (night.readiness?.score || 0), 0) /
    sleepSessions.filter(n => n.readiness?.score).length || 0;
  const avgEfficiency =
    sleepSessions.reduce((sum, night) => sum + (night.efficiency || 0), 0) /
    sleepSessions.length;

  const readinessScore = lastNight.readiness?.score || 0;

  if (isMobile) {
    return (
      <Link href="/sleep" className="block">
        <div className="bg-neutral-50 p-4 rounded-lg hover:bg-neutral-100 transition-colors group">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-lg font-semibold">Sleep</h3>
            <div className="text-xl font-bold">
              {formatSleepHours(lastNight.total_sleep_duration)}
            </div>
          </div>

          {/* Key metrics - simplified for mobile */}
          <div className="grid grid-cols-2 gap-3">
            <div className="text-center">
              <div
                className={`text-lg font-bold ${getReadinessColor(readinessScore)}`}
              >
                {readinessScore || "--"}
              </div>
              <div className="text-xs text-neutral-500">Readiness</div>
            </div>
            <div className="text-center">
              <div
                className={`text-lg font-bold ${getEfficiencyColor(lastNight.efficiency)}`}
              >
                {lastNight.efficiency || "--"}%
              </div>
              <div className="text-xs text-neutral-500">Efficiency</div>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link href="/sleep" className="block h-full">
      <div className="bg-neutral-50 p-4 rounded-lg hover:bg-neutral-100 transition-colors group h-full">
        {/* Sleep metrics in grid */}
        <div className="grid grid-cols-2 gap-2 h-full">
          <div className="bg-white p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">😴</span>
              <h3 className="text-sm font-semibold text-neutral-900">
                duration
              </h3>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-neutral-600">total</span>
                <span className="text-base font-bold text-neutral-900">
                  {formatSleepHours(lastNight.total_sleep_duration)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-neutral-600">rem</span>
                <span className="text-base font-bold text-neutral-900">
                  {formatSleepHours(lastNight.rem_sleep_duration)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">📊</span>
              <h3 className="text-sm font-semibold text-neutral-900">scores</h3>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-neutral-600">readiness</span>
                <span
                  className={`text-base font-bold ${getReadinessColor(readinessScore)}`}
                >
                  {readinessScore || "--"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-neutral-600">efficiency</span>
                <span
                  className={`text-base font-bold ${getEfficiencyColor(lastNight.efficiency)}`}
                >
                  {lastNight.efficiency || "--"}%
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">📈</span>
              <h3 className="text-sm font-semibold text-neutral-900">
                7-day avg
              </h3>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-neutral-600">sleep</span>
                <span className="text-base font-bold text-neutral-900">
                  {formatSleepHours(avgSleepDuration)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-neutral-600">readiness</span>
                <span className="text-base font-bold text-neutral-900">
                  {avgReadiness ? Math.round(avgReadiness) : "--"}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">⏰</span>
              <h3 className="text-sm font-semibold text-neutral-900">timing</h3>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-neutral-600">bedtime</span>
                <span className="text-base font-bold text-neutral-900">
                  {formatTime(lastNight.bedtime_start)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-neutral-600">wake up</span>
                <span className="text-base font-bold text-neutral-900">
                  {formatTime(lastNight.bedtime_end)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};

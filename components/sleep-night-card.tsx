"use client";

import { SleepStageChart } from "@/components/oura";
import type { SleepSession } from "@/lib/oura-types";

interface SleepNightCardProps {
  night: SleepSession;
  showDayLabel?: boolean;
}

// Internal formatting functions
const formatTimeInSingapore = (dateString: string) => {
  return new Date(dateString).toLocaleTimeString("en-SG", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Singapore",
  });
};

// Parse date string as local date (not UTC)
const parseLocalDate = (dateStr: string): Date => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

// Format date as YYYY-MM-DD in local timezone
const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Check if a sleep session is a nap (started during daytime 6 AM - 6 PM)
const isNap = (bedtimeStart: string): boolean => {
  const hour = new Date(bedtimeStart).getHours();
  return hour >= 6 && hour < 18; // 6 AM to 6 PM
};

// Oura API returns sleep data keyed by wake-up day
// For night sleep: subtract 1 day (slept Monday night = woke Tuesday = show Monday)
// For naps: use the day as-is (napped Tuesday afternoon = show Tuesday)
const getSleepDate = (ouraDay: string, bedtimeStart: string): string => {
  if (isNap(bedtimeStart)) {
    return ouraDay; // Nap: use the day directly
  }
  // Night sleep: subtract 1 day
  const date = parseLocalDate(ouraDay);
  date.setDate(date.getDate() - 1);
  return formatLocalDate(date);
};

const formatDateInSingapore = (dateString: string) => {
  return parseLocalDate(dateString).toLocaleDateString("en-SG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Singapore",
  });
};

const formatSleepHours = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
};

export const SleepNightCard = ({
  night: sleepData,
  showDayLabel = false
}: SleepNightCardProps) => {
  // Determine if this is a nap or night sleep
  const sleepIsNap = isNap(sleepData.bedtime_start);
  const sleepDate = getSleepDate(sleepData.day, sleepData.bedtime_start);

  const getDayLabel = (dateString: string) => {
    return parseLocalDate(dateString).toLocaleDateString('en-SG', {
      weekday: 'long',
      timeZone: 'Asia/Singapore'
    });
  };

  const readinessScore = sleepData.readiness?.score || 0;
  const remPercent = Math.round((sleepData.rem_sleep_duration / sleepData.total_sleep_duration) * 100);
  const deepPercent = Math.round((sleepData.deep_sleep_duration / sleepData.total_sleep_duration) * 100);

  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-5">
      {/* Header: Date + Nap Badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <p className="text-sm font-medium text-foreground">
            {formatDateInSingapore(sleepDate)}
          </p>
          {sleepIsNap && (
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              Nap
            </span>
          )}
        </div>
        {showDayLabel && (
          <p className="text-sm text-muted-foreground">
            {getDayLabel(sleepDate)}
          </p>
        )}
      </div>

      {/* Main Stats: Duration + Times */}
      <div className="flex justify-between items-end">
        <div>
          <p className="text-4xl font-semibold tracking-tight">
            {formatSleepHours(sleepData.total_sleep_duration)}
          </p>
        </div>
        <div className="text-right space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Bed → Wake</p>
          <p className="text-base font-medium tabular-nums">
            {formatTimeInSingapore(sleepData.bedtime_start)}
            <span className="text-muted-foreground mx-1.5">→</span>
            {formatTimeInSingapore(sleepData.bedtime_end)}
          </p>
        </div>
      </div>

      {/* Sleep Stage Chart */}
      {sleepData.sleep_phase_5_min && (
        <div className="space-y-3">
          <SleepStageChart sleepData={sleepData} />
          <div className="flex gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded" style={{ backgroundColor: '#4a90c2' }} />
              REM {formatSleepHours(sleepData.rem_sleep_duration)}
              <span className="text-xs opacity-70">({remPercent}%)</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded" style={{ backgroundColor: '#2d5a7b' }} />
              Deep {formatSleepHours(sleepData.deep_sleep_duration)}
              <span className="text-xs opacity-70">({deepPercent}%)</span>
            </span>
          </div>
        </div>
      )}

      {/* Secondary Metrics */}
      <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
            Readiness
          </p>
          <p className="text-xl font-medium tabular-nums">
            {readinessScore || "—"}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
            HRV
          </p>
          <p className="text-xl font-medium tabular-nums">
            {sleepData.average_hrv}
            <span className="text-sm text-muted-foreground ml-0.5">ms</span>
          </p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
            Awake
          </p>
          <p className="text-xl font-medium tabular-nums">
            {formatSleepHours(sleepData.awake_time)}
          </p>
        </div>
      </div>
    </div>
  );
};

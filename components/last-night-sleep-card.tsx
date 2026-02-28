"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Copy01Icon, Tick01Icon } from "hugeicons-react";
import { SleepStageChart } from "@/components/oura";
import type { SleepSession } from "@/lib/oura-types";

interface LastNightSleepCardProps {
  night: SleepSession;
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

export const LastNightSleepCard = ({ night: sleepData }: LastNightSleepCardProps) => {
  const [copied, setCopied] = useState(false);

  // Determine if this is a nap or night sleep
  const sleepIsNap = isNap(sleepData.bedtime_start);
  const sleepDate = getSleepDate(sleepData.day, sleepData.bedtime_start);

  const formatSleepDataForChatGPT = () => {
    const dayOfWeek = parseLocalDate(sleepDate).toLocaleDateString("en-SG", {
      weekday: "long",
      timeZone: "Asia/Singapore",
    });

    // Calculate actual sleep onset using latency from API
    const bedtimeStart = new Date(sleepData.bedtime_start);
    const sleepOnsetTime = new Date(bedtimeStart.getTime() + sleepData.latency * 1000);

    // Parse movement_30_sec to count distinct restless periods
    const countDistinctRestlessPeriods = () => {
      const movement = sleepData.movement_30_sec;
      if (!movement) return sleepData.restless_periods ?? 0;
      
      let count = 0;
      let inRestless = false;
      
      for (const char of movement) {
        const isRestless = char === '2' || char === '3' || char === '4';
        if (isRestless && !inRestless) {
          count++;
          inRestless = true;
        } else if (!isRestless) {
          inRestless = false;
        }
      }
      return count;
    };

    const readinessScore = sleepData.readiness?.score || 0;
    const readinessContributors = sleepData.readiness?.contributors || {};
    const temperatureDeviation = sleepData.readiness?.temperature_deviation;
    const temperatureTrendDeviation = sleepData.readiness?.temperature_trend_deviation;
    const heartRateItems = sleepData.heart_rate?.items || [];

    // Better labels for readiness contributors (excluding resting_heart_rate which is confusing)
    const getContributorLabel = (key: string) => {
      const labelMap: Record<string, string> = {
        activity_balance: "Activity Balance",
        body_temperature: "Body Temperature",
        hrv_balance: "HRV Balance",
        previous_day_activity: "Previous Day Activity",
        previous_night: "Previous Night",
        recovery_index: "Recovery Index",
        sleep_balance: "Sleep Balance",
      };
      return labelMap[key] || key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
    };

    // Generate detailed sleep timeline from sleep_phase_5_min
    const generateSleepStageTimeline = () => {
      const phases = sleepData.sleep_phase_5_min;
      if (!phases) return "";

      const stageNames: Record<string, string> = {
        '1': 'Deep',
        '2': 'Light', 
        '3': 'REM',
        '4': 'Awake'
      };

      const timeline: string[] = [];
      let currentStage = phases[0];
      let stageStartIndex = 0;

      for (let i = 1; i <= phases.length; i++) {
        const phase = phases[i];
        // When stage changes or we reach the end
        if (phase !== currentStage || i === phases.length) {
          const startTime = new Date(bedtimeStart.getTime() + stageStartIndex * 5 * 60 * 1000);
          const endTime = new Date(bedtimeStart.getTime() + i * 5 * 60 * 1000);
          const durationMins = (i - stageStartIndex) * 5;
          
          // Only include periods of 10+ minutes for readability
          if (durationMins >= 10) {
            const startStr = startTime.toLocaleTimeString("en-SG", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Asia/Singapore",
            });
            const endStr = endTime.toLocaleTimeString("en-SG", {
              hour: "2-digit",
              minute: "2-digit", 
              timeZone: "Asia/Singapore",
            });
            timeline.push(`  ${startStr}-${endStr}: ${stageNames[currentStage] || 'Unknown'} (${durationMins}min)`);
          }
          
          currentStage = phase;
          stageStartIndex = i;
        }
      }

      return timeline.length > 0 ? "\n" + timeline.join("\n") : "";
    };

    return `SLEEP DATA FOR ${dayOfWeek.toUpperCase()}, ${formatDateInSingapore(sleepDate)}

SLEEP TIMING:
- Went to bed: ${formatTimeInSingapore(sleepData.bedtime_start)}
- Fell asleep: ${formatTimeInSingapore(sleepOnsetTime.toISOString())}
- Woke up: ${formatTimeInSingapore(sleepData.bedtime_end)}
- Total sleep: ${formatSleepHours(sleepData.total_sleep_duration)}
- Time in bed: ${formatSleepHours(sleepData.time_in_bed)}
- Sleep efficiency: ${sleepData.efficiency}%
- Sleep latency: ${Math.round(sleepData.latency / 60)} minutes

SLEEP STAGES:
- Deep sleep: ${formatSleepHours(sleepData.deep_sleep_duration)} (${Math.round(
      (sleepData.deep_sleep_duration / sleepData.total_sleep_duration) * 100
    )}% of total sleep)
- REM sleep: ${formatSleepHours(sleepData.rem_sleep_duration)} (${Math.round(
      (sleepData.rem_sleep_duration / sleepData.total_sleep_duration) * 100
    )}% of total sleep)
- Light sleep: ${formatSleepHours(sleepData.light_sleep_duration)} (${Math.round(
      (sleepData.light_sleep_duration / sleepData.total_sleep_duration) * 100
    )}% of total sleep)
- Total awake time: ${formatSleepHours(sleepData.awake_time)}
- Restless periods: ${countDistinctRestlessPeriods()}

SLEEP STAGE TIMELINE:${generateSleepStageTimeline()}

HEART RATE & HRV:
- Average heart rate: ${sleepData.average_heart_rate} BPM
- Lowest heart rate: ${sleepData.lowest_heart_rate} BPM
- Average HRV: ${sleepData.average_hrv} ms
- Heart rate range: ${sleepData.lowest_heart_rate}-${Math.max(
      ...heartRateItems.filter((hr): hr is number => hr !== null)
    )} BPM

RECOVERY & READINESS:
- Overall readiness score: ${readinessScore}/100

READINESS FACTORS:
${Object.entries(readinessContributors)
  .filter(([key, value]) => value !== null && key !== 'resting_heart_rate')
  .map(([key, value]) => `- ${getContributorLabel(key)}: ${value}/100`)
  .join("\n")}

ADDITIONAL CONTEXT:
- Temperature deviation: ${temperatureDeviation ? temperatureDeviation + "°C" : "Normal"}
- Temperature trend: ${temperatureTrendDeviation ? temperatureTrendDeviation + "°C" : "Stable"}`;
  };

  const handleCopyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(formatSleepDataForChatGPT());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy to clipboard:", err);
    }
  };

  const getDayLabel = (dateString: string) => {
    return parseLocalDate(dateString).toLocaleDateString("en-SG", {
      weekday: "long",
      timeZone: "Asia/Singapore",
    });
  };

  const readinessScore = sleepData.readiness?.score || 0;
  const remPercent = Math.round((sleepData.rem_sleep_duration / sleepData.total_sleep_duration) * 100);
  const deepPercent = Math.round((sleepData.deep_sleep_duration / sleepData.total_sleep_duration) * 100);

  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <p className="text-sm font-medium text-foreground">
            {sleepIsNap ? 'Nap' : 'Last Night'} • {formatDateInSingapore(sleepDate)}
          </p>
          {sleepIsNap && (
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              Nap
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {getDayLabel(sleepDate)}
        </p>
      </div>

      {/* Main Stats: Duration + Times */}
      <div className="flex justify-between items-end">
        <div>
          <p className="text-5xl font-semibold tracking-tight">
            {formatSleepHours(sleepData.total_sleep_duration)}
          </p>
        </div>
        <div className="text-right space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Bed → Wake</p>
          <p className="text-lg font-medium tabular-nums">
            {formatTimeInSingapore(sleepData.bedtime_start)}
            <span className="text-muted-foreground mx-2">→</span>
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

      {/* Secondary Metrics + Copy Button */}
      <div className="flex justify-between items-end pt-4 border-t border-border">
        <div className="grid grid-cols-3 gap-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
              Readiness
            </p>
            <p className="text-2xl font-medium tabular-nums">
              {readinessScore || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
              HRV
            </p>
            <p className="text-2xl font-medium tabular-nums">
              {sleepData.average_hrv}
              <span className="text-sm text-muted-foreground ml-0.5">ms</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
              Awake
            </p>
            <p className="text-2xl font-medium tabular-nums">
              {formatSleepHours(sleepData.awake_time)}
            </p>
          </div>
        </div>
        <Button
          onClick={handleCopyToClipboard}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          {copied ? (
            <>
              <Tick01Icon className="h-3 w-3" />
              Copied!
            </>
          ) : (
            <>
              <Copy01Icon className="h-3 w-3" />
              Copy for AI
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

"use client";

import { useState, useTransition, Suspense, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { getOuraDashboardData } from "@/lib/get-oura-data";
import { Button } from "@/components/ui/button";
import { SleepNightCard } from "@/components/sleep-night-card";
import { LastNightSleepCard } from "@/components/last-night-sleep-card";
import { OuraConnectButton, WeeklySleepChart } from "@/components/oura";
import { Moon01Icon, AlertCircleIcon, Copy01Icon, Tick01Icon } from "hugeicons-react";
import type { SleepSession } from "@/lib/oura-types";

// Formatting utilities for copy functionality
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

const formatSingleNightForAI = (sleepData: SleepSession): string => {
  // Get the actual sleep date (accounting for naps vs night sleep)
  const sleepIsNap = isNap(sleepData.bedtime_start);
  const sleepDate = getSleepDate(sleepData.day, sleepData.bedtime_start);
  const dayOfWeek = parseLocalDate(sleepDate).toLocaleDateString("en-SG", {
    weekday: "long",
    timeZone: "Asia/Singapore",
  });
  const sleepTypeLabel = sleepIsNap ? "NAP" : "NIGHT SLEEP";

  const bedtimeStart = new Date(sleepData.bedtime_start);
  const sleepOnsetTime = new Date(bedtimeStart.getTime() + sleepData.latency * 1000);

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
      if (phase !== currentStage || i === phases.length) {
        const startTime = new Date(bedtimeStart.getTime() + stageStartIndex * 5 * 60 * 1000);
        const endTime = new Date(bedtimeStart.getTime() + i * 5 * 60 * 1000);
        const durationMins = (i - stageStartIndex) * 5;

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

  return `--- ${sleepTypeLabel}: ${dayOfWeek.toUpperCase()}, ${formatDateInSingapore(sleepDate)} ---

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
  )}%)
- REM sleep: ${formatSleepHours(sleepData.rem_sleep_duration)} (${Math.round(
    (sleepData.rem_sleep_duration / sleepData.total_sleep_duration) * 100
  )}%)
- Light sleep: ${formatSleepHours(sleepData.light_sleep_duration)} (${Math.round(
    (sleepData.light_sleep_duration / sleepData.total_sleep_duration) * 100
  )}%)
- Awake time: ${formatSleepHours(sleepData.awake_time)}
- Restless periods: ${countDistinctRestlessPeriods()}

SLEEP STAGE TIMELINE:${generateSleepStageTimeline()}

HEART RATE & HRV:
- Average HR: ${sleepData.average_heart_rate} BPM
- Lowest HR: ${sleepData.lowest_heart_rate} BPM
- Average HRV: ${sleepData.average_hrv} ms

READINESS: ${readinessScore}/100
${Object.entries(readinessContributors)
  .filter(([key, value]) => value !== null && key !== 'resting_heart_rate')
  .map(([key, value]) => `- ${getContributorLabel(key)}: ${value}/100`)
  .join("\n")}

Temperature: ${temperatureDeviation ? temperatureDeviation + "°C deviation" : "Normal"} | Trend: ${temperatureTrendDeviation ? temperatureTrendDeviation + "°C" : "Stable"}`;
};

const formatWeekDataForAI = (sleepSessions: SleepSession[]): string => {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const lastWeekSessions = sleepSessions
    .filter((session) => new Date(session.day) >= sevenDaysAgo)
    .sort((a, b) => new Date(b.day).getTime() - new Date(a.day).getTime());

  if (lastWeekSessions.length === 0) {
    return "No sleep data available for the past 7 days.";
  }

  // Calculate weekly averages
  const avgSleep = lastWeekSessions.reduce((sum, s) => sum + s.total_sleep_duration, 0) / lastWeekSessions.length;
  const avgDeep = lastWeekSessions.reduce((sum, s) => sum + s.deep_sleep_duration, 0) / lastWeekSessions.length;
  const avgRem = lastWeekSessions.reduce((sum, s) => sum + s.rem_sleep_duration, 0) / lastWeekSessions.length;
  const avgHrv = lastWeekSessions.reduce((sum, s) => sum + s.average_hrv, 0) / lastWeekSessions.length;
  const avgReadiness = lastWeekSessions.reduce((sum, s) => sum + (s.readiness?.score || 0), 0) / lastWeekSessions.length;
  const avgEfficiency = lastWeekSessions.reduce((sum, s) => sum + s.efficiency, 0) / lastWeekSessions.length;

  const header = `SLEEP DATA FOR LAST 7 DAYS (${lastWeekSessions.length} nights recorded)
Generated: ${new Date().toLocaleDateString("en-SG", { timeZone: "Asia/Singapore" })}

================================================================================
WEEKLY SUMMARY
================================================================================
- Average sleep: ${formatSleepHours(avgSleep)}
- Average deep sleep: ${formatSleepHours(avgDeep)} (${Math.round((avgDeep / avgSleep) * 100)}%)
- Average REM sleep: ${formatSleepHours(avgRem)} (${Math.round((avgRem / avgSleep) * 100)}%)
- Average HRV: ${Math.round(avgHrv)} ms
- Average readiness: ${Math.round(avgReadiness)}/100
- Average efficiency: ${Math.round(avgEfficiency)}%

================================================================================
DAILY BREAKDOWN
================================================================================

`;

  const dailyData = lastWeekSessions.map(formatSingleNightForAI).join("\n\n");

  return header + dailyData;
};

// Individual view component that loads data with Suspense
function SleepView({ sleepSessions }: { sleepSessions: SleepSession[] }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedWeek, setCopiedWeek] = useState(false);
  const itemsPerPage = 10;

  const handleCopyWeekData = async () => {
    try {
      const formattedData = formatWeekDataForAI(sleepSessions);
      await navigator.clipboard.writeText(formattedData);
      setCopiedWeek(true);
      setTimeout(() => setCopiedWeek(false), 2000);
    } catch (err) {
      console.error("Failed to copy to clipboard:", err);
    }
  };

  if (!sleepSessions || sleepSessions.length === 0) {
    return (
      <div className="text-center py-12">
        <Moon01Icon className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
        <p className="text-muted-foreground">
          No sleep data available for this period
        </p>
      </div>
    );
  }

  const sortedData = [...sleepSessions].sort(
    (a, b) => new Date(b.day).getTime() - new Date(a.day).getTime()
  );
  const lastNight = sortedData[0];
  const totalPages = Math.ceil(sortedData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentPageData = sortedData.slice(startIndex, endIndex);

  return (
    <div className="space-y-8">
      <Button
        onClick={handleCopyWeekData}
        variant="outline"
        className="w-full flex items-center justify-center gap-2"
      >
        {copiedWeek ? (
          <>
            <Tick01Icon className="h-4 w-4" />
            Copied Last Week&apos;s Data!
          </>
        ) : (
          <>
            <Copy01Icon className="h-4 w-4" />
            Copy Last Week&apos;s Data for AI
          </>
        )}
      </Button>
      <WeeklySleepChart sleepSessions={sleepSessions} />
      <LastNightSleepCard night={lastNight} />
      <div className="grid grid-cols-1 gap-4">
        {currentPageData.map((night) => (
          <SleepNightCard key={night.id} night={night} />
        ))}
      </div>
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </Button>
          <span className="flex items-center px-4 text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

// Loading skeleton for Suspense fallback
function SleepSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-48 bg-muted/20 rounded-lg" />
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-32 bg-muted/20 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

// Error display component
function ErrorDisplay({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-4 p-4 bg-destructive/10 rounded-lg">
      <AlertCircleIcon className="text-destructive" />
      <div>
        <h3 className="font-semibold text-sm">Connection Error</h3>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}

// Not connected state component
function NotConnectedState({ onConnect }: { onConnect: () => void }) {
  return (
    <div className="text-center py-12">
      <Moon01Icon className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
      <h2 className="text-xl font-medium mb-2">Connect Your Oura Ring</h2>
      <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
        Link your Oura Ring to see detailed sleep insights, activity trends, and
        wellness data.
      </p>
      <OuraConnectButton onDisconnect={onConnect} />
    </div>
  );
}

// Main content with suspense query
function SleepContent({ onNotConnected }: { onNotConnected: () => void }) {
  const { data: dashboardData } = useSuspenseQuery({
    queryKey: ["oura-dashboard"],
    queryFn: getOuraDashboardData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    // Override global defaults to ensure fresh data (e.g., after afternoon naps)
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    retry: (failureCount, error) => {
      // Don't retry on auth errors
      if (
        error instanceof Error &&
        error.message.includes("Not authenticated")
      ) {
        return false;
      }
      return failureCount < 3;
    },
  });

  const sleepSessions = dashboardData?.sleepSessions7Days || [];

  return <SleepView sleepSessions={sleepSessions} />;
}

// Inner component that uses searchParams
function SleepPageInner() {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Check for OAuth errors in URL
  useEffect(() => {
    const oauthError = searchParams.get("error");
    if (oauthError) {
      setError(oauthError);
      // Clear error from URL
      router.replace("/sleep");
    }
  }, [searchParams, router]);

  // Check if user is connected (has access token)
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const response = await fetch("/api/oura/data");
        setIsConnected(response.ok);
        if (!response.ok && response.status === 401) {
          setIsConnected(false);
        }
      } catch {
        setIsConnected(false);
      }
    };
    checkConnection();
  }, []);

  const handleDisconnect = () => {
    setIsConnected(false);
    queryClient.invalidateQueries({ queryKey: ["oura-dashboard"] });
  };

  // Show loading state while checking connection
  if (isConnected === null) {
    return <SleepSkeleton />;
  }

  // Show error state
  if (error) {
    return (
      <div className="space-y-6">
        <ErrorDisplay message={error} />
        <div className="text-center">
          <OuraConnectButton onDisconnect={handleDisconnect} />
        </div>
      </div>
    );
  }

  // Show not connected state
  if (!isConnected) {
    return <NotConnectedState onConnect={() => setIsConnected(true)} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <OuraConnectButton isConnected={true} onDisconnect={handleDisconnect} />
      </div>

      <Suspense fallback={<SleepSkeleton />}>
        <SleepContent onNotConnected={() => setIsConnected(false)} />
      </Suspense>
    </div>
  );
}

export default function SleepPage() {
  return (
    <Suspense fallback={<SleepSkeleton />}>
      <SleepPageInner />
    </Suspense>
  );
}

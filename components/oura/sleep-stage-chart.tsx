"use client";

import { useMemo } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { SleepSession } from "@/lib/oura-types";

interface SleepStageChartProps {
  sleepData: SleepSession;
}

// Sleep stage colors - matching Oura Ring's app palette
const stageColors = {
  '1': { label: 'Deep', color: '#2d5a7b' },    // Dark blue (bottom of chart)
  '2': { label: 'Light', color: '#5cc8e8' },   // Bright cyan/turquoise
  '3': { label: 'REM', color: '#4a90c2' },     // Medium blue
  '4': { label: 'Awake', color: '#f0ebe3' },   // Off-white/cream
} as const;

interface SleepSegment {
  stage: string;
  startIndex: number;
  endIndex: number;
  startTime: Date;
  endTime: Date;
  durationMins: number;
}

export function SleepStageChart({ sleepData }: SleepStageChartProps) {
  const segments = useMemo(() => {
    const phases = sleepData.sleep_phase_5_min;
    if (!phases) return [];

    const bedtimeStart = new Date(sleepData.bedtime_start);
    const result: SleepSegment[] = [];
    let currentStage = phases[0];
    let stageStartIndex = 0;

    for (let i = 1; i <= phases.length; i++) {
      const phase = phases[i];
      if (phase !== currentStage || i === phases.length) {
        const startTime = new Date(bedtimeStart.getTime() + stageStartIndex * 5 * 60 * 1000);
        const endTime = new Date(bedtimeStart.getTime() + i * 5 * 60 * 1000);
        const durationMins = (i - stageStartIndex) * 5;

        result.push({
          stage: currentStage,
          startIndex: stageStartIndex,
          endIndex: i,
          startTime,
          endTime,
          durationMins,
        });

        currentStage = phase;
        stageStartIndex = i;
      }
    }

    return result;
  }, [sleepData.sleep_phase_5_min, sleepData.bedtime_start]);

  const totalSegments = sleepData.sleep_phase_5_min?.length || 1;

  // Generate time labels
  const timeLabels = useMemo(() => {
    const bedtimeStart = new Date(sleepData.bedtime_start);
    const bedtimeEnd = new Date(sleepData.bedtime_end);
    const totalHours = (bedtimeEnd.getTime() - bedtimeStart.getTime()) / (1000 * 60 * 60);
    const labels: { time: string; position: number }[] = [];

    // Add a label every 2 hours
    for (let h = 0; h <= totalHours; h += 2) {
      const labelTime = new Date(bedtimeStart.getTime() + h * 60 * 60 * 1000);
      const position = (h / totalHours) * 100;
      labels.push({
        time: labelTime.toLocaleTimeString("en-SG", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Singapore",
        }),
        position,
      });
    }

    return labels;
  }, [sleepData.bedtime_start, sleepData.bedtime_end]);

  if (!sleepData.sleep_phase_5_min) {
    return (
      <div className="text-sm text-muted-foreground">
        Sleep stage data not available
      </div>
    );
  }

  // Format time for tooltip display
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-SG", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Singapore",
    });
  };

  return (
    <TooltipProvider>
      <div className="relative">
        {/* Stage bars - stacked horizontally */}
        <div className="h-12 rounded-lg overflow-hidden flex border border-border">
          {segments.map((segment, idx) => {
            const widthPercent = ((segment.endIndex - segment.startIndex) / totalSegments) * 100;
            const stageInfo = stageColors[segment.stage as keyof typeof stageColors];
            
            if (!stageInfo) return null;

            return (
              <Tooltip key={idx}>
                <TooltipTrigger asChild>
                  <div
                    className="h-full cursor-pointer transition-opacity hover:opacity-75"
                    style={{ 
                      width: `${widthPercent}%`,
                      backgroundColor: stageInfo.color,
                    }}
                  />
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium">{stageInfo.label} sleep</span>
                    <span className="text-primary-foreground/80">
                      {formatTime(segment.startTime)} - {formatTime(segment.endTime)}
                    </span>
                    <span className="text-primary-foreground/80">{segment.durationMins} min</span>
                  </div>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        {/* Time labels */}
        <div className="relative h-5 mt-1">
          {timeLabels.map((label, idx) => (
            <span
              key={idx}
              className="absolute text-[10px] text-muted-foreground -translate-x-1/2"
              style={{ left: `${label.position}%` }}
            >
              {label.time}
            </span>
          ))}
        </div>
      </div>
    </TooltipProvider>
  );
}

// Compact version for smaller displays
export function SleepStageChartCompact({ sleepData }: SleepStageChartProps) {
  const segments = useMemo(() => {
    const phases = sleepData.sleep_phase_5_min;
    if (!phases) return [];

    const result: { stage: string; startIndex: number; endIndex: number }[] = [];
    let currentStage = phases[0];
    let stageStartIndex = 0;

    for (let i = 1; i <= phases.length; i++) {
      const phase = phases[i];
      if (phase !== currentStage || i === phases.length) {
        result.push({
          stage: currentStage,
          startIndex: stageStartIndex,
          endIndex: i,
        });
        currentStage = phase;
        stageStartIndex = i;
      }
    }

    return result;
  }, [sleepData.sleep_phase_5_min]);

  const totalSegments = sleepData.sleep_phase_5_min?.length || 1;

  if (!sleepData.sleep_phase_5_min) {
    return null;
  }

  return (
    <div className="h-3 rounded-full overflow-hidden flex">
      {segments.map((segment, idx) => {
        const widthPercent = ((segment.endIndex - segment.startIndex) / totalSegments) * 100;
        const stageInfo = stageColors[segment.stage as keyof typeof stageColors];
        
        if (!stageInfo) return null;

        return (
          <div
            key={idx}
            style={{ 
              width: `${widthPercent}%`,
              backgroundColor: stageInfo.color,
            }}
          />
        );
      })}
    </div>
  );
}


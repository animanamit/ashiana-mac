"use client";

import { cn } from "../../lib/utils";

interface LoadingSkeletonProps {
  className?: string;
  rows?: number;
  showHeader?: boolean;
}

export function LoadingSkeleton({ 
  className, 
  rows = 3, 
  showHeader = false 
}: LoadingSkeletonProps) {
  return (
    <div className={cn("space-y-3", className)}>
      {showHeader && (
        <div className="flex items-center justify-between">
          <div className="h-4 w-32 bg-muted animate-pulse rounded" />
          <div className="h-3 w-20 bg-muted animate-pulse rounded" />
        </div>
      )}
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div 
            key={i} 
            className={cn(
              "h-3 bg-muted animate-pulse rounded",
              i === 0 && "w-full",
              i === 1 && "w-4/5",
              i === 2 && "w-3/5",
              i > 2 && "w-2/3"
            )}
          />
        ))}
      </div>
    </div>
  );
}

interface ChartSkeletonProps {
  className?: string;
  height?: string;
  showLegend?: boolean;
}

export function ChartSkeleton({ 
  className, 
  height = "h-48", 
  showLegend = true 
}: ChartSkeletonProps) {
  return (
    <div className={cn("space-y-4", className)}>
      {/* Chart header */}
      <div className="flex items-center justify-between">
        <div className="h-4 w-24 bg-muted animate-pulse rounded" />
        {showLegend && (
          <div className="flex gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="h-2 w-2 bg-muted animate-pulse rounded-sm" />
                <div className="h-3 w-12 bg-muted animate-pulse rounded" />
              </div>
            ))}
          </div>
        )}
      </div>
      
      {/* Chart area */}
      <div className={cn("bg-muted/20 rounded-lg animate-pulse", height)}>
        <div className="p-4 h-full flex items-end justify-between">
          {/* Bar chart skeleton */}
          {Array.from({ length: 7 }).map((_, i) => (
            <div 
              key={i} 
              className={cn(
                "bg-muted animate-pulse rounded-t-sm w-8",
                i % 3 === 0 && "h-20",
                i % 3 === 1 && "h-12", 
                i % 3 === 2 && "h-16"
              )}
            />
          ))}
        </div>
      </div>
      
      {/* X-axis labels */}
      <div className="flex justify-between px-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-2 w-6 bg-muted animate-pulse rounded" />
        ))}
      </div>
    </div>
  );
}

interface MetricSkeletonProps {
  className?: string;
  columns?: number;
}

export function MetricSkeleton({ 
  className, 
  columns = 6 
}: MetricSkeletonProps) {
  return (
    <div className={cn(`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-${columns} gap-6`, className)}>
      {Array.from({ length: columns }).map((_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-2 w-16 bg-muted animate-pulse rounded" />
          <div className="h-8 w-12 bg-muted animate-pulse rounded" />
          <div className="h-2 w-20 bg-muted animate-pulse rounded" />
        </div>
      ))}
    </div>
  );
}

interface InsightsSkeletonProps {
  className?: string;
}

export function InsightsSkeleton({ className }: InsightsSkeletonProps) {
  return (
    <div className={cn("space-y-6", className)}>
      {/* Metrics skeleton */}
      <MetricSkeleton />
      
      {/* GitHub contributions skeleton */}
      <div className="hidden md:block space-y-3">
        <div className="flex items-center gap-2">
          <div className="h-3 w-32 bg-muted animate-pulse rounded" />
          <div className="h-px flex-1 bg-muted animate-pulse" />
        </div>
        <div className="h-32 bg-muted/20 animate-pulse rounded-lg" />
      </div>
      
      {/* Activity chart skeleton */}
      <div className="hidden md:block space-y-3">
        <div className="flex items-center gap-2">
          <div className="h-3 w-20 bg-muted animate-pulse rounded" />
          <div className="h-px flex-1 bg-muted animate-pulse" />
        </div>
        <ChartSkeleton />
      </div>
    </div>
  );
}

interface ComponentErrorProps {
  error?: Error;
  retry?: () => void;
  componentName?: string;
}

export function ComponentError({ 
  error, 
  retry, 
  componentName = "component" 
}: ComponentErrorProps) {
  return (
    <div className="flex items-center justify-center p-8 border border-dashed border-border rounded-lg">
      <div className="text-center space-y-3">
        <div className="text-sm font-medium text-muted-foreground">
          Failed to load {componentName}
        </div>
        {error && (
          <div className="text-xs text-red-500 max-w-md">
            {error.message}
          </div>
        )}
        {retry && (
          <button 
            onClick={retry}
            className="text-xs px-3 py-1 bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
"use client";

import { cn } from "../../lib/utils";
import { 
  LoadingSkeleton, 
  ChartSkeleton, 
  MetricSkeleton, 
  InsightsSkeleton 
} from "./loading-skeleton";

// Dashboard page skeleton
export function DashboardPageSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-6", className)}>
      <InsightsSkeleton />
    </div>
  );
}

// LeetCode main page skeleton  
export function LeetCodePageSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-6", className)}>
      {/* Header metrics */}
      <MetricSkeleton columns={4} />
      
      {/* Recent problems section */}
      <div className="space-y-4">
        <div className="h-6 w-40 bg-muted animate-pulse rounded" />
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4 border rounded-lg">
              <div className="h-4 w-4 bg-muted animate-pulse rounded" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 bg-muted animate-pulse rounded" />
                <div className="h-3 w-1/2 bg-muted animate-pulse rounded" />
              </div>
              <div className="h-6 w-16 bg-muted animate-pulse rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Study Plans page skeleton
export function StudyPlansPageSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="h-8 w-48 bg-muted animate-pulse rounded" />
        <div className="h-10 w-32 bg-muted animate-pulse rounded" />
      </div>
      
      {/* Study plan cards */}
      <div className="grid gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="border rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-6 w-48 bg-muted animate-pulse rounded" />
              <div className="h-4 w-20 bg-muted animate-pulse rounded-full" />
            </div>
            <div className="h-4 w-3/4 bg-muted animate-pulse rounded" />
            <div className="h-2 w-full bg-muted animate-pulse rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

// Generic page skeleton for other pages
export function GenericPageSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="space-y-2">
        <div className="h-8 w-64 bg-muted animate-pulse rounded" />
        <div className="h-4 w-96 bg-muted animate-pulse rounded" />
      </div>
      
      {/* Content blocks */}
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="border rounded-lg p-6">
            <LoadingSkeleton rows={3} showHeader={true} />
          </div>
        ))}
      </div>
    </div>
  );
}

// Sleep page skeleton
export function SleepPageSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-6", className)}>
      {/* Sleep metrics */}
      <MetricSkeleton columns={4} />
      
      {/* Sleep trend chart */}
      <ChartSkeleton height="h-64" showLegend={false} />
      
      {/* Recent nights */}
      <div className="space-y-4">
        <div className="h-6 w-36 bg-muted animate-pulse rounded" />
        <div className="grid gap-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4 border rounded-lg">
              <div className="space-y-1">
                <div className="h-4 w-20 bg-muted animate-pulse rounded" />
                <div className="h-3 w-16 bg-muted animate-pulse rounded" />
              </div>
              <div className="flex-1 space-y-2">
                <div className="h-2 w-full bg-muted animate-pulse rounded-full" />
                <div className="flex justify-between">
                  <div className="h-3 w-16 bg-muted animate-pulse rounded" />
                  <div className="h-3 w-16 bg-muted animate-pulse rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Page skeleton mapping
export const PAGE_SKELETONS = {
  '/': DashboardPageSkeleton,
  '/leetcode': LeetCodePageSkeleton,
  '/leetcode/study-plans': StudyPlansPageSkeleton,
  '/leetcode/learnings': LeetCodePageSkeleton,
  '/sleep': SleepPageSkeleton,
  '/review-queue': GenericPageSkeleton,
  '/courses': GenericPageSkeleton,
} as const;

// Helper to get appropriate skeleton for a path
export function getPageSkeleton(path: string | null) {
  if (!path) return GenericPageSkeleton;
  
  // Check exact match
  const exactMatch = PAGE_SKELETONS[path as keyof typeof PAGE_SKELETONS];
  if (exactMatch) return exactMatch;
  
  // Check partial matches for dynamic routes
  for (const [key, skeleton] of Object.entries(PAGE_SKELETONS)) {
    if (path.startsWith(key + '/')) {
      return skeleton;
    }
  }
  
  return GenericPageSkeleton;
}

"use client";

import dynamic from 'next/dynamic';
import { MetricSkeleton, ChartSkeleton } from '@/components/ui/loading-skeleton';
import { ErrorBoundaryWrapper } from '@/components/ui/error-boundary';
import { Suspense } from 'react';

// Dynamic import of the heavy chart components
const SimpleLeetCodeInsightsDynamic = dynamic(
  () => import('./simple-leetcode-insights').then(mod => ({ default: mod.SimpleLeetCodeInsights })),
  {
    loading: () => <MetricSkeleton columns={6} className="animate-pulse" />
  }
);

const LeetCodeActivityChartDynamic = dynamic(
  () => import('./leetcode-activity-chart-client').then(mod => ({ default: mod.LeetCodeActivityChart })),
  {
    loading: () => <ChartSkeleton height="h-48" showLegend={true} className="animate-pulse" />
  }
);

// Wrapper components with proper error boundaries
export function SimpleLeetCodeInsights(props: React.ComponentProps<typeof SimpleLeetCodeInsightsDynamic>) {
  return (
    <ErrorBoundaryWrapper componentName="LeetCode Insights">
      <Suspense fallback={<MetricSkeleton columns={6} />}>
        <SimpleLeetCodeInsightsDynamic {...props} />
      </Suspense>
    </ErrorBoundaryWrapper>
  );
}

export function LeetCodeActivityChart(props: React.ComponentProps<typeof LeetCodeActivityChartDynamic>) {
  return (
    <ErrorBoundaryWrapper componentName="LeetCode Activity Chart">
      <Suspense fallback={<ChartSkeleton height="h-48" showLegend={true} />}>
        <LeetCodeActivityChartDynamic {...props} />
      </Suspense>
    </ErrorBoundaryWrapper>
  );
}

// Export both for backwards compatibility
export { SimpleLeetCodeInsightsDynamic, LeetCodeActivityChartDynamic };
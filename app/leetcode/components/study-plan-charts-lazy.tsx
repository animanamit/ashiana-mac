"use client";

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { Card, CardContent, CardHeader } from "../../../components/ui/card";
import { ErrorBoundaryWrapper } from "../../../components/ui/error-boundary";

// Dynamic import of the heavy chart component
const StudyPlanChartsDynamic = dynamic(
  () => import('./study-plan-charts').then(mod => ({ default: mod.StudyPlanCharts })),
  {
    ssr: false, // Disable SSR for client-only chart components
    loading: () => <StudyPlanChartsSkeleton />
  }
);

// Loading skeleton component
function StudyPlanChartsSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-5 w-48 bg-muted animate-pulse rounded" />
      
      {/* Skeleton for study plan cards */}
      {Array.from({ length: 2 }).map((_, planIndex) => (
        <Card key={planIndex} className="w-full">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="h-6 w-40 bg-muted animate-pulse rounded" />
              <div className="h-4 w-24 bg-muted animate-pulse rounded" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Three chart skeletons */}
              {Array.from({ length: 3 }).map((_, chartIndex) => (
                <div key={chartIndex} className="space-y-2">
                  <div className="h-4 w-32 bg-muted animate-pulse rounded" />
                  <div className="h-48 bg-muted/20 animate-pulse rounded-lg" />
                </div>
              ))}
            </div>
            
            {/* Legend skeleton */}
            <div className="mt-4 flex flex-wrap gap-4 justify-center">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-muted animate-pulse rounded" />
                  <div className="w-16 h-3 bg-muted animate-pulse rounded" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// Wrapper component with Suspense
interface StudyPlanChartsProps {
  studyPlans: any[];
  problems: any[];
}

export function StudyPlanCharts({ studyPlans, problems }: StudyPlanChartsProps) {
  return (
    <ErrorBoundaryWrapper componentName="Study Plan Charts">
      <Suspense fallback={<StudyPlanChartsSkeleton />}>
        <StudyPlanChartsDynamic studyPlans={studyPlans} problems={problems} />
      </Suspense>
    </ErrorBoundaryWrapper>
  );
}

// Export for direct use
export { StudyPlanChartsDynamic };
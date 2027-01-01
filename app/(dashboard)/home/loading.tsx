import React from "react";
import {
  ExecutionStatusSkeleton,
  HomeCreditUsageSkeleton,
  PeriodSelectorSkeleton,
  StatsCardsSkeleton,
} from "./_components/HomeSkeletons";

// Same layout as home/page.tsx with every Suspense section in its fallback.
export default function HomeLoading() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true">
      <span className="sr-only" role="status">
        Loading home
      </span>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Home</h1>
          <p className="text-sm text-muted-foreground">
            Workflow runs and credit usage for the selected month
          </p>
        </div>
        <PeriodSelectorSkeleton />
      </div>
      <div className="flex flex-col gap-4">
        <StatsCardsSkeleton />
        <ExecutionStatusSkeleton />
        <HomeCreditUsageSkeleton />
      </div>
    </div>
  );
}

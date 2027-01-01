import React from "react";
import { CirclePlayIcon, CoinsIcon, LucideIcon, WaypointsIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartCardSkeleton } from "../../billing/_components/BillingSkeletons";

// Loading placeholders for the home page. Static labels render as real text;
// only the data-driven values are skeletons.

export function PeriodSelectorSkeleton() {
  // SelectTrigger: h-9 w-[180px] rounded-lg
  return (
    <div aria-busy="true" className="h-9 w-[11.25rem] coarse:h-10">
      <span className="sr-only">Loading periods</span>
      <Skeleton className="h-full w-full rounded-lg" />
    </div>
  );
}

const STAT_CARDS: { title: string; icon: LucideIcon }[] = [
  {
    title: "Workflow executions",
    icon: CirclePlayIcon,
  },
  {
    title: "Phase executions",
    icon: WaypointsIcon,
  },
  {
    title: "Credits consumed",
    icon: CoinsIcon,
  },
];

/** Mirrors StatsCard markup; value line is text-3xl (36px line height). */
export function StatsCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3" aria-busy="true">
      <span className="sr-only">Loading stats</span>
      {STAT_CARDS.map(({ title, icon: Icon }) => (
        <div
          key={title}
          className="flex h-full flex-col gap-2 rounded-xl border bg-card p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 text-sm text-muted-foreground [overflow-wrap:anywhere]">{title}</p>
            <Icon
              aria-hidden
              size={16}
              strokeWidth={1.5}
              className="shrink-0 text-muted-foreground"
            />
          </div>
          <div className="flex h-9 items-center">
            <Skeleton className="h-7 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ExecutionStatusSkeleton() {
  return (
    <ChartCardSkeleton
      title="Workflow executions"
      description="Successful and failed workflow executions per day"
      chartHeightClassName="h-[320px]"
    />
  );
}

export function HomeCreditUsageSkeleton() {
  return (
    <ChartCardSkeleton
      title="Daily credits spent"
      description="Credits used by successful and failed phases each day"
      chartHeightClassName="h-[180px]"
      compact
    />
  );
}

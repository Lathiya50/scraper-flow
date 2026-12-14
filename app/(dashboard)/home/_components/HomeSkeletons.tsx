import React from "react";
import { CirclePlayIcon, CoinsIcon, LucideIcon, WaypointsIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ChartCardSkeleton } from "../../billing/_components/BillingSkeletons";

// Loading placeholders for the home page. Static labels render as real text;
// only the data-driven values are skeletons.

export function PeriodSelectorSkeleton() {
  // SelectTrigger: h-9 w-[180px] rounded-lg
  return (
    <div aria-busy="true" className="h-9 w-[180px]">
      <span className="sr-only">Loading periods</span>
      <Skeleton className="h-full w-full rounded-lg" />
    </div>
  );
}

const STAT_CARDS: { title: string; icon: LucideIcon; iconClassName: string }[] = [
  {
    title: "Workflow executions",
    icon: CirclePlayIcon,
    iconClassName: "text-blue-600 dark:text-blue-400",
  },
  {
    title: "Phase executions",
    icon: WaypointsIcon,
    iconClassName: "text-purple-600 dark:text-purple-400",
  },
  {
    title: "Credits consumed",
    icon: CoinsIcon,
    iconClassName: "text-amber-600 dark:text-amber-400",
  },
];

/** Mirrors StatsCard markup; value line is text-3xl (36px line height). */
export function StatsCardsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-3" aria-busy="true">
      <span className="sr-only">Loading stats</span>
      {STAT_CARDS.map(({ title, icon: Icon, iconClassName }) => (
        <div
          key={title}
          className="flex h-full flex-col gap-2 rounded-xl border bg-card p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">{title}</p>
            <Icon
              aria-hidden
              size={16}
              strokeWidth={1.5}
              className={cn("shrink-0", iconClassName)}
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

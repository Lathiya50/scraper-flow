import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { workflowRowGrid } from "./workflowRowGrid";


// Varied widths so the placeholder reads as a list, not a block
const ROWS = [
  { name: "w-40", schedule: "w-28", lastRun: "w-32", icons: 3 },
  { name: "w-32", schedule: "w-24", lastRun: "w-28", icons: 2 },
  { name: "w-48", schedule: "w-32", lastRun: "w-24", icons: 3 },
  { name: "w-36", schedule: "w-20", lastRun: "w-32", icons: 1 },
  { name: "w-28", schedule: "w-28", lastRun: "w-28", icons: 2 },
];

/**
 * Placeholder for the workflow table. Row heights follow WorkflowCard:
 * name line h-7 (duplicate button) + status line h-4, schedule line h-7 +
 * credits line h-4, action buttons h-8.
 */
export function WorkflowListSkeleton() {
  return (
    <div
      aria-busy="true"
      className="overflow-hidden rounded-xl border bg-card"
    >
      <span className="sr-only" role="status">
        Loading workflows
      </span>
      <div
        aria-hidden
        className="flex items-center justify-between gap-3 border-b px-5 py-3 text-[13px] text-muted-foreground"
      >
        <Skeleton className="h-3 w-20" />
        <span>Schedules run in UTC</span>
      </div>
      <div
        aria-hidden
        className={cn(
          "hidden h-10 border-b px-5 text-xs text-muted-foreground",
          workflowRowGrid
        )}
      >
        <span>Workflow</span>
        <span>Schedule</span>
        <span className="text-right">Runs</span>
        <span>Last run</span>
        <span />
      </div>
      <div className="divide-y" aria-hidden>
        {ROWS.map((row, i) => (
          <div
            key={i}
            className={cn("flex flex-col gap-3 px-5 py-4", workflowRowGrid)}
          >
            {/* Task icons (w-[92px]) + name + status */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex shrink-0 xl:w-[92px] items-center">
                {Array.from({ length: row.icons }).map((_, j) => (
                  <Skeleton
                    key={j}
                    className={cn(
                      "size-6 rounded-md border border-card",
                      j > 0 && "-ml-1"
                    )}
                  />
                ))}
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex h-7 items-center coarse:h-[34px]">
                  <Skeleton className={cn("h-4", row.name)} />
                </div>
                <div className="flex h-4 items-center">
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            </div>

            {/* Schedule + credits per run */}
            <div className="flex min-w-0 flex-col items-start gap-0.5">
              <div className="flex h-7 items-center coarse:h-10">
                <Skeleton className={cn("h-3", row.schedule)} />
              </div>
              <div className="flex h-4 items-center">
                <Skeleton className="h-3 w-24" />
              </div>
            </div>

            {/* Runs (13px line) */}
            <div className="hidden h-5 items-center justify-end xl:flex">
              <Skeleton className="h-3.5 w-6" />
            </div>

            {/* Last run */}
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex h-4 items-center">
                <Skeleton className={cn("h-3", row.lastRun)} />
              </div>
            </div>

            {/* Run / Edit / more */}
            <div className="flex items-center gap-2 xl:justify-end">
              <Skeleton className="h-8 w-[62px] coarse:h-10" />
              <Skeleton className="h-8 w-[66px] coarse:h-10" />
              <Skeleton className="h-8 w-8 coarse:size-10" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

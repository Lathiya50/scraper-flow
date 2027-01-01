import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const ROWS = [
  { name: "w-40", description: "w-56", type: "w-24" },
  { name: "w-32", description: "w-44", type: "w-14" },
  { name: "w-36", description: "w-52", type: "w-16" },
];

/**
 * Placeholder for the credentials table in credentials/page.tsx. Same grid
 * template, row padding (min-h-14 px-5 py-3) and line heights.
 */
export function CredentialListSkeleton() {
  return (
    <div
      aria-busy="true"
      className="overflow-hidden rounded-xl border bg-card"
    >
      <span className="sr-only" role="status">
        Loading credentials
      </span>
      <div
        aria-hidden
        className="hidden h-10 grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_36px] items-center gap-6 border-b px-5 text-xs text-muted-foreground [@media(min-width:48rem)]:grid"
      >
        <span>Name</span>
        <span>Type</span>
        <span>Created</span>
        <span />
      </div>
      <div className="divide-y" aria-hidden>
        {ROWS.map((row, i) => (
          <div
            key={i}
            className="flex min-h-14 items-center gap-6 px-5 py-3 [@media(min-width:48rem)]:grid [@media(min-width:48rem)]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_36px]"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Skeleton className="size-4 shrink-0 rounded" />
              <div className="flex min-w-0 flex-col">
                {/* text-sm name (20px) + text-xs description (16px) */}
                <div className="flex h-5 items-center">
                  <Skeleton className={cn("h-3.5", row.name)} />
                </div>
                <div className="flex h-4 items-center">
                  <Skeleton className={cn("h-3", row.description)} />
                </div>
              </div>
            </div>
            <div className="hidden h-5 items-center [@media(min-width:48rem)]:flex">
              <Skeleton className={cn("h-3.5", row.type)} />
            </div>
            <div className="hidden h-4 items-center [@media(min-width:48rem)]:flex">
              <Skeleton className="h-3 w-20" />
            </div>
            {/* Delete button: ghost h-8 w-8 */}
            <div className="flex h-8 w-8 items-center justify-center coarse:size-10">
              <Skeleton className="size-4 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

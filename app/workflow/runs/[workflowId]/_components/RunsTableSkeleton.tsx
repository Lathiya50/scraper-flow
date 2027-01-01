import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const ROWS = [
  { trigger: "w-24", status: "w-16", duration: "w-10", started: "w-24" },
  { trigger: "w-20", status: "w-20", duration: "w-12", started: "w-20" },
  { trigger: "w-24", status: "w-16", duration: "w-8", started: "w-24" },
  { trigger: "w-20", status: "w-14", duration: "w-10", started: "w-28" },
  { trigger: "w-24", status: "w-16", duration: "w-12", started: "w-24" },
];

/**
 * Placeholder for ExecutionasTable inside the same `container py-6` wrapper
 * the runs page uses. Cell paddings and line heights match the real rows.
 */
export default function RunsTableSkeleton() {
  return (
    <div className="container w-full py-6 max-sm:px-4" aria-busy="true">
      <span className="sr-only" role="status">
        Loading runs
      </span>
      <div className="overflow-hidden rounded-xl border bg-card" aria-hidden>
        <Table className="h-full max-sm:[&_td]:px-2 max-sm:[&_th]:px-2">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-10 text-xs font-normal">Run</TableHead>
              <TableHead className="h-10 text-xs font-normal">Status</TableHead>
              <TableHead className="h-10 text-right text-xs font-normal max-sm:hidden">
                Credits
              </TableHead>
              <TableHead className="h-10 text-right text-xs font-normal">
                Started
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ROWS.map((row, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                <TableCell className="py-3">
                  <div className="flex flex-col gap-0.5">
                    {/* execution id: font-mono text-[13px] */}
                    <div className="flex h-[19.5px] items-center">
                      <Skeleton className="h-3.5 w-[80px] min-[360px]:w-[96px] sm:w-[200px]" />
                    </div>
                    <div className="flex h-4 items-center">
                      <Skeleton className={cn("h-3", row.trigger)} />
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-3">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex h-[19.5px] items-center gap-2">
                      <Skeleton className="size-1.5 rounded-full" />
                      <Skeleton className={cn("h-3.5", row.status)} />
                    </div>
                    <div className="flex h-4 items-center pl-3.5">
                      <Skeleton className={cn("h-3", row.duration)} />
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-3 max-sm:hidden">
                  <Skeleton className="ml-auto h-3.5 w-6" />
                </TableCell>
                <TableCell className="py-3">
                  <Skeleton className={cn("ml-auto h-3.5", row.started)} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

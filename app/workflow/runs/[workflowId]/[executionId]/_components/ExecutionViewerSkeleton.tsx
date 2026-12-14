import React from "react";
import {
  CalendarIcon,
  CircleDashedIcon,
  ClockIcon,
  CoinsIcon,
  LucideIcon,
  WorkflowIcon,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const SUMMARY: { icon: LucideIcon; label: string; value: string }[] = [
  { icon: CircleDashedIcon, label: "Status", value: "w-20" },
  { icon: CalendarIcon, label: "Started", value: "w-24" },
  { icon: ClockIcon, label: "Duration", value: "w-10" },
  { icon: CoinsIcon, label: "Credits", value: "w-6" },
];

const PHASES = ["w-32", "w-40", "w-28", "w-36", "w-24"];

/**
 * Placeholder for ExecutionViewer: the 360px phase panel on the left and the
 * phase detail column (credits/duration, Inputs, Outputs) on the right.
 * Static labels render as real text.
 */
export default function ExecutionViewerSkeleton() {
  return (
    <div className="flex h-full w-full" aria-busy="true">
      <span className="sr-only" role="status">
        Loading run
      </span>
      <aside className="flex w-[360px] min-w-[360px] max-w-[360px] flex-grow flex-col overflow-hidden border-r bg-sidebar">
        <dl className="flex flex-col gap-0.5 px-2 py-3">
          {SUMMARY.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="flex h-9 items-center justify-between px-2 text-[13px]"
            >
              <dt className="flex items-center gap-2 text-muted-foreground">
                <Icon size={14} strokeWidth={1.5} />
                <span>{label}</span>
              </dt>
              <dd className="flex items-center gap-2" aria-hidden>
                <Skeleton className={cn("h-3.5", value)} />
              </dd>
            </div>
          ))}
        </dl>
        <Separator />
        <div className="flex h-10 items-center gap-2 px-4">
          <WorkflowIcon
            size={14}
            strokeWidth={1.5}
            className="text-muted-foreground"
          />
          <span className="text-xs text-muted-foreground">Phases</span>
        </div>
        <div className="flex h-full flex-col gap-0.5 overflow-hidden px-2 pb-4" aria-hidden>
          {PHASES.map((width, i) => (
            <div
              key={i}
              className="flex h-9 w-full shrink-0 items-center gap-3 rounded-lg px-2"
            >
              <span className="flex w-5 shrink-0 justify-end">
                <Skeleton className="h-3 w-2.5" />
              </span>
              <Skeleton className="size-[15px] shrink-0 rounded" />
              <span className="min-w-0 flex-1">
                <Skeleton className={cn("h-3.5", width)} />
              </span>
              <Skeleton className="size-4 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      </aside>
      <div className="flex h-full w-full bg-background">
        <ExecutionDetailSkeleton />
      </div>
    </div>
  );
}

/**
 * Right-hand phase detail column (credits/duration, Inputs, Outputs). Also
 * shown by ExecutionViewer while a phase's details are loading.
 */
export function ExecutionDetailSkeleton() {
  return (
    <div className="container flex max-w-4xl flex-col gap-4 overflow-hidden py-6">
      <dl className="flex items-center gap-6 text-[13px]">
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Credits</dt>
          <dd aria-hidden>
            <Skeleton className="h-3.5 w-4" />
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Duration</dt>
          <dd aria-hidden>
            <Skeleton className="h-3.5 w-8" />
          </dd>
        </div>
      </dl>
      <ParameterCardSkeleton
        title="Inputs"
        subTitle="Inputs used for this phase"
        rows={2}
      />
      <ParameterCardSkeleton
        title="Outputs"
        subTitle="Outputs produced by this phase"
        rows={1}
      />
    </div>
  );
}

function ParameterCardSkeleton({
  title,
  subTitle,
  rows,
}: {
  title: string;
  subTitle: string;
  rows: number;
}) {
  return (
    <Card>
      <CardHeader className="space-y-0.5 border-b px-4 py-3">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <CardDescription className="text-xs">{subTitle}</CardDescription>
      </CardHeader>
      <CardContent className="p-4">
        <div className="flex flex-col gap-2" aria-hidden>
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-center gap-4"
            >
              <Skeleton className={cn("h-3.5", i % 2 ? "w-16" : "w-24")} />
              {/* read-only Input: h-8 rounded-md bg-secondary */}
              <Skeleton className="h-8 w-full rounded-md" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

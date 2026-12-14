"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import TooltipWrapper from "@/components/TooltipWrapper";
import NavigationTabs from "@/app/workflow/_components/topbar/NavigationTabs";
import TaskMenu from "@/app/workflow/_components/TaskMenu";

/**
 * Loading state for the workflow editor. Mirrors Editor.tsx: the Topbar grid
 * (h-14, 1fr/auto/1fr), the Tasks sidebar and the canvas. Only the workflow
 * name, status and the status-dependent action buttons are skeletons; the
 * tabs and the task list need no data, so the real components render.
 */
export default function EditorSkeleton() {
  const router = useRouter();
  const params = useParams<{ workflowId: string }>();
  const workflowId = params?.workflowId ?? "";

  return (
    <div
      className="flex min-h-0 w-full flex-1 flex-col overflow-hidden"
      aria-busy="true"
    >
      <span className="sr-only" role="status">
        Loading editor
      </span>
      <header className="sticky top-0 z-10 grid h-14 w-full shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 border-b bg-sidebar px-3">
        <div className="flex min-w-0 items-center gap-2">
          <TooltipWrapper content="Back">
            <Button
              variant={"ghost"}
              size={"icon"}
              className="h-8 w-8 shrink-0 text-muted-foreground"
              onClick={() => router.back()}
              aria-label="Back"
            >
              <ChevronLeftIcon size={16} strokeWidth={1.5} />
            </Button>
          </TooltipWrapper>
          <div className="min-w-0" aria-hidden>
            {/* title: text-sm leading-5, subtitle: text-[11px] leading-4 */}
            <div className="flex h-5 items-center">
              <Skeleton className="h-3.5 w-36" />
            </div>
            <div className="flex h-4 items-center">
              <Skeleton className="h-2.5 w-12" />
            </div>
          </div>
        </div>
        <NavigationTabs workflowId={workflowId} />
        <div className="flex items-center justify-end gap-2" aria-hidden>
          {/* Save / Publish (outline, sm) + Execute */}
          <Skeleton className="h-8 w-[70px]" />
          <Skeleton className="h-8 w-[84px]" />
          <Skeleton className="h-8 w-[88px]" />
        </div>
      </header>
      <section className="flex min-h-0 flex-1 overflow-hidden">
        <TaskMenu />
        <main className="h-full w-full bg-canvas" />
      </section>
    </div>
  );
}

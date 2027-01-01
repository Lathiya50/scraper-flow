"use client";
import React from "react";
import Link from "next/link";
import { useLiveExecution } from "@/components/context/LiveExecutionContext";
import { WorkflowExecutionStatus } from "@/types/workflow";
import { cn } from "@/lib/utils";
import { ArrowUpRightIcon, XIcon } from "lucide-react";

// Shows the state of a run started from the editor, with a link to its page
function LiveRunStatus({ workflowId }: { workflowId: string }) {
  const live = useLiveExecution();
  if (!live?.executionId) return null;

  const statuses = Object.values(live.nodeStatus);
  const total = statuses.length;
  const done = statuses.filter((s) => s === "done").length;
  const status = live.executionStatus;

  let label = "Starting";
  let dot = "bg-muted-foreground";
  if (status === WorkflowExecutionStatus.RUNNING) {
    label = total ? `Running ${Math.min(done + 1, total)} of ${total}` : "Running";
    dot = "bg-primary animate-pulse";
  } else if (status === WorkflowExecutionStatus.COMPLETED) {
    label = "Completed";
    dot = "bg-success";
  } else if (status === WorkflowExecutionStatus.FAILED) {
    label = "Failed";
    dot = "bg-destructive";
  }

  return (
    <div className="flex items-center gap-1">
      <Link
        href={`/workflow/runs/${workflowId}/${live.executionId}`}
        className="flex h-8 items-center gap-2 whitespace-nowrap rounded-lg border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
        <span className="tabular-nums text-foreground">{label}</span>
        <span className="hidden sm:inline md:max-xl:hidden">View run</span>
        <ArrowUpRightIcon size={12} strokeWidth={1.5} />
      </Link>
      {!live.isActive && (
        <button
          type="button"
          aria-label="Clear run status"
          onClick={live.clear}
          className="flex h-8 w-8 coarse:min-[360px]:w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <XIcon size={14} strokeWidth={1.5} />
        </button>
      )}
    </div>
  );
}

export default LiveRunStatus;

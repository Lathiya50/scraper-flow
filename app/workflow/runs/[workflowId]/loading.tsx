import React from "react";
import RunsLoadingTopbar from "./_components/RunsLoadingTopbar";
import RunsTableSkeleton from "./_components/RunsTableSkeleton";

// Same layout as runs/[workflowId]/page.tsx with the table in its fallback.
export default function Loading() {
  return (
    <div className="min-h-0 w-full flex-1 overflow-auto bg-background">
      <RunsLoadingTopbar title="All runs" subtitle="Run history" />
      <RunsTableSkeleton />
    </div>
  );
}

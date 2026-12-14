import React from "react";
import RunsLoadingTopbar from "../_components/RunsLoadingTopbar";
import ExecutionViewerSkeleton from "./_components/ExecutionViewerSkeleton";

// Same layout as [executionId]/page.tsx with the viewer in its fallback.
export default function Loading() {
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
      <RunsLoadingTopbar title="Run details" subtitleFromExecutionId />
      <section className="flex min-h-0 flex-1 overflow-auto">
        <ExecutionViewerSkeleton />
      </section>
    </div>
  );
}

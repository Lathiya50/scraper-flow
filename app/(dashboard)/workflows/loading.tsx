import React from "react";
import CreateWorkflowDialog from "./_components/CreateWorkflowDialog";
import { WorkflowListSkeleton } from "./_components/WorkflowsSkeleton";

// Same layout as workflows/page.tsx. The create button needs no data, so the
// real dialog trigger renders here.
export default function WorkflowsLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Workflows</h1>
          <p className="text-sm text-muted-foreground">
            Build, schedule and run your scraping workflows
          </p>
        </div>
        <CreateWorkflowDialog />
      </div>
      <WorkflowListSkeleton />
    </div>
  );
}

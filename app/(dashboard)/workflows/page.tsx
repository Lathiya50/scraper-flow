import { GetWorkflowsForUser } from "@/actions/workflows/getWorkflowsForUser";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, WorkflowIcon } from "lucide-react";
import React, { Suspense } from "react";
import CreateWorkflowDialog from "./_components/CreateWorkflowDialog";
import WorkflowCard from "./_components/WorkflowCard";
import { WorkflowListSkeleton } from "./_components/WorkflowsSkeleton";
import { workflowRowGrid } from "./_components/workflowRowGrid";
import { cn } from "@/lib/utils";

// The Run button's server action keeps the run going in waitUntil, so this
// page needs the same limit as app/api/workflows/execute
export const maxDuration = 300; // Vercel Hobby maximum, needs "fluid" in vercel.json

function WorkFlowsPage() {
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
      <Suspense fallback={<WorkflowListSkeleton />}>
        <UserWorkflows />
      </Suspense>
    </div>
  );
}

export default WorkFlowsPage;

async function UserWorkflows() {
  const workflows = await GetWorkflowsForUser();
  if (!workflows) {
    return (
      <Alert variant={"destructive"}>
        <AlertCircle className="size-4" strokeWidth={1.5} />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>Something went wrong. Please try again</AlertDescription>
      </Alert>
    );
  }
  if (workflows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed px-6 py-16 text-center">
        <div className="flex size-10 items-center justify-center rounded-lg bg-secondary">
          <WorkflowIcon size={16} strokeWidth={1.5} className="text-muted-foreground" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="font-medium">No workflows yet</p>
          <p className="text-sm text-muted-foreground">
            Create a workflow to start building your first scraper
          </p>
        </div>
        <CreateWorkflowDialog triggerText="Create workflow" />
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between gap-3 border-b px-5 py-3 text-[13px] text-muted-foreground">
        <span>
          <span className="font-mono tabular-nums">{workflows.length}</span>{" "}
          {workflows.length === 1 ? "workflow" : "workflows"}
        </span>
        <span>Schedules run in UTC</span>
      </div>
      <div
        className={cn(
          "hidden h-10 border-b px-5 text-xs text-muted-foreground",
          workflowRowGrid
        )}
      >
        <span>Workflow</span>
        <span>Schedule</span>
        <span className="text-right">Runs</span>
        <span>Last run</span>
        <span aria-hidden />
      </div>
      <div className="divide-y">
        {workflows.map((workflow) => (
          <WorkflowCard key={workflow.id} workflow={workflow} />
        ))}
      </div>
    </div>
  );
}

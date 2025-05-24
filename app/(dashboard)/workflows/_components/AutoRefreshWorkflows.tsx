"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, InboxIcon, RefreshCwIcon } from "lucide-react";
import WorkflowCard from "./WorkflowCard";
import CreateWorkflowDialog from "./CreateWorkflowDialog";
import { Workflow } from "@prisma/client";
import { Button } from "@/components/ui/button";

async function fetchWorkflows() {
  try {
    const response = await fetch("/api/workflows", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
      },
    });

    if (!response.ok) {
      console.error(
        `[AutoRefresh] API error: ${response.status} ${response.statusText}`
      );
      throw new Error(`Failed to fetch workflows: ${response.status}`);
    }

    const data = await response.json();

    return data;
  } catch (error) {
    console.error("[AutoRefresh] Error fetching workflows:", error);
    throw error;
  }
}

interface AutoRefreshWorkflowsProps {
  initialWorkflows: Workflow[];
  refreshInterval?: number;
}

export default function AutoRefreshWorkflows({
  initialWorkflows,
  refreshInterval = 120000,
}: AutoRefreshWorkflowsProps) {
  const hasCronWorkflows = initialWorkflows.some(
    (workflow) => workflow.cron !== null
  );

  const {
    data: workflows,
    error,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ["workflows"],
    queryFn: fetchWorkflows,
    initialData: initialWorkflows,
    refetchInterval: hasCronWorkflows ? refreshInterval : false,
  });

  if (error) {
    return (
      <Alert variant={"destructive"}>
        <AlertCircle className="size-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          Something went wrong. Please try again.
        </AlertDescription>
      </Alert>
    );
  }

  if (workflows?.length === 0) {
    return (
      <div className="flex flex-col gap-4 h-full items-center justify-center">
        <div className="rounded-full bg-accent size-20 flex items-center justify-center">
          <InboxIcon size={40} className="stroke-primary" />
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <p className="font-bold">No workflow created yet</p>
          <p className="text-sm text-muted-foreground">
            Click the button to create a new workflow. You can set schedules for
            automatic execution.
          </p>
        </div>
        <CreateWorkflowDialog triggerText="Create your first workflow" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end items-center">
        <Button
          variant="outline"
          size="sm"
          className="text-xs"
          onClick={() => refetch()}
          disabled={isRefetching}
        >
          <RefreshCwIcon className="h-3 w-3 mr-1" />
          Refresh now
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {workflows?.map((workflow: Workflow) => (
          <WorkflowCard key={workflow.id} workflow={workflow} />
        ))}
      </div>
    </div>
  );
}

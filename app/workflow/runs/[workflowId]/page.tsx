import React, { Suspense } from "react";
import Topbar from "../../_components/topbar/Topbar";
import { GetWorkflowExecutions } from "@/actions/workflows/getWorkflowExecutions";
import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { InboxIcon } from "lucide-react";
import ExecutionasTable from "./_components/ExecutionasTable";
import RunsTableSkeleton from "./_components/RunsTableSkeleton";

export default function ExecutionPage({
  params,
}: {
  params: {
    workflowId: string;
  };
}) {
  return (
    <div className="min-h-0 w-full flex-1 overflow-auto bg-background">
      <Topbar
        workflowId={params.workflowId}
        hideButtons
        title="All runs"
        subtitle="Run history"
      />
      <main>
        <Suspense fallback={<RunsTableSkeleton />}>
          <ExecutionasTableWrapper workflowId={params.workflowId} />
        </Suspense>
      </main>
    </div>
  );
}

async function ExecutionasTableWrapper({ workflowId }: { workflowId: string }) {
  const executions = await GetWorkflowExecutions(workflowId);
  if (!executions) {
    return <p className="px-6 py-6 text-sm text-muted-foreground">No data</p>;
  }
  if (executions.length === 0) {
    // No runs: tell a new workflow apart from an id that doesn't exist
    const { userId } = await auth();
    const workflow = userId
      ? await prisma.workflow.findFirst({
          where: { id: workflowId, userId },
          select: { id: true },
        })
      : null;
    if (!workflow) notFound();
    return (
      <div className="container w-full py-16">
        <div className="flex h-full w-full flex-col items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border bg-card">
            <InboxIcon
              size={16}
              strokeWidth={1.5}
              className="text-muted-foreground"
            />
          </div>
          <div className="flex flex-col gap-1 text-center">
            <p className="text-sm font-medium">No runs yet</p>
            <p className="text-sm text-muted-foreground">
              Run this workflow from the editor to see it here
            </p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="container w-full py-6 max-sm:px-4">
      <ExecutionasTable workflowId={workflowId} initialData={executions} />
    </div>
  );
}

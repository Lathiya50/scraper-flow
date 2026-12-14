import Topbar from "@/app/workflow/_components/topbar/Topbar";
import React, { Suspense } from "react";
import ExecutionViewerWrapper from "./_components/ExecutionViewerWrapper";
import ExecutionViewerSkeleton from "./_components/ExecutionViewerSkeleton";

export default function ExecutionViewerPage({
  params,
}: {
  params: {
    workflowId: string;
    executionId: string;
  };
}) {
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
      <Topbar
        workflowId={params.workflowId}
        title="Run details"
        subtitle={params.executionId}
        hideButtons
      />
      <section className="flex min-h-0 flex-1 overflow-auto">
        <Suspense fallback={<ExecutionViewerSkeleton />}>
          <ExecutionViewerWrapper executionId={params.executionId} />
        </Suspense>
      </section>
    </div>
  );
}

"use client";
import { Workflow } from "@prisma/client";
import React from "react";
import { ReactFlowProvider } from "@xyflow/react";
import FlowEditor from "./FlowEditor";
import Topbar from "./topbar/Topbar";
import TaskMenu from "./TaskMenu";
import { FlowValidationContextProvider } from "@/components/context/FlowValidationContext";
import { WorkflowStatus } from "@/types/workflow";
import { LiveExecutionProvider } from "@/components/context/LiveExecutionContext";
import { FlowReadOnlyProvider } from "@/components/context/FlowReadOnlyContext";
import { UnsavedChangesProvider } from "@/components/context/UnsavedChangesContext";

interface Props {
  workflow: Workflow;
}
export default function Editor({ workflow }: Props) {
  const isPublished = workflow.status === WorkflowStatus.PUBLISHED;
  return (
    <FlowReadOnlyProvider value={isPublished}>
    <FlowValidationContextProvider>
      <LiveExecutionProvider>
      <ReactFlowProvider>
      <UnsavedChangesProvider
        workflowId={workflow.id}
        definition={workflow.definition}
        readOnly={isPublished}
      >
        <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
          <Topbar
            title={workflow.name}
            subtitle={isPublished ? "Published" : "Draft"}
            workflowId={workflow.id}
            isPublished={isPublished}
          />
          <section className="relative flex min-h-0 flex-1 overflow-hidden">
            {/* Published workflows are read-only: nothing to drag in */}
            {!isPublished && <TaskMenu />}
            <FlowEditor workflow={workflow} isPublished={isPublished} />
          </section>
        </div>
      </UnsavedChangesProvider>
      </ReactFlowProvider>
      </LiveExecutionProvider>
    </FlowValidationContextProvider>
    </FlowReadOnlyProvider>
  );
}

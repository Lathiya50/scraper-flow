import { cn } from "@/lib/utils";
import { WorkflowExecutionStatus } from "@/types/workflow";
import React from "react";

const indicatorColors: Record<WorkflowExecutionStatus, string> = {
  PENDING: "bg-muted-foreground/60",
  RUNNING: "bg-primary",
  FAILED: "bg-destructive",
  COMPLETED: "bg-success",
};
const labelColors: Record<WorkflowExecutionStatus, string> = {
  PENDING: "text-muted-foreground",
  RUNNING: "text-primary",
  FAILED: "text-destructive",
  COMPLETED: "text-success",
};

function ExecutionStatusIndicator({
  status,
}: {
  status: WorkflowExecutionStatus;
}) {
  return (
    <div
      className={cn(
        "h-1.5 w-1.5 shrink-0 rounded-full",
        indicatorColors[status]
      )}
    />
  );
}

export default ExecutionStatusIndicator;

export function ExecutionStatusLabel({
  status,
}: {
  status: WorkflowExecutionStatus;
}) {
  return (
    <span className={cn("capitalize", labelColors[status])}>
      {status.toLowerCase()}
    </span>
  );
}

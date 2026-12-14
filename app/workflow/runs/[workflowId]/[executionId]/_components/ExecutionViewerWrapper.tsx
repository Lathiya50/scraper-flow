import { GetWorkflowExecutionWithPhases } from "@/actions/workflows/getWorkflowExecutionWithPhase";
import ExecutionViewer from "./ExecutionViewer";

const ExecutionViewerWrapper = async ({
  executionId,
}: {
  executionId: string;
}) => {
  const workflowExecution = await GetWorkflowExecutionWithPhases(executionId);
  if (!workflowExecution)
    return <p className="p-6 text-sm text-muted-foreground">Not found</p>;
  return <ExecutionViewer initialData={workflowExecution} />;
};

export default ExecutionViewerWrapper;

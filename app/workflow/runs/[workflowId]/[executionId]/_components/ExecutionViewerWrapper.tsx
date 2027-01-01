import { GetWorkflowExecutionWithPhases } from "@/actions/workflows/getWorkflowExecutionWithPhase";
import { notFound } from "next/navigation";
import ExecutionViewer from "./ExecutionViewer";

const ExecutionViewerWrapper = async ({
  executionId,
}: {
  executionId: string;
}) => {
  const workflowExecution = await GetWorkflowExecutionWithPhases(executionId);
  if (!workflowExecution) notFound();
  return <ExecutionViewer initialData={workflowExecution} />;
};

export default ExecutionViewerWrapper;

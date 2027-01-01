"use server";

import prisma from "@/lib/prisma";
import {
  FlowToExecutionPlan,
  getPlanErrorMessage,
  parseFlowDefinition,
} from "@/lib/workflow/executionPlan";
import { ExecutionWorkflow } from "@/lib/workflow/executionWorkflow";
import {
  failAbandonedExecutions,
  markExecutionFailed,
} from "@/lib/workflow/failExecution";
import {
  ACTIVE_RUNS_MESSAGE,
  createRun,
  planCost,
} from "@/lib/workflow/runLifecycle";
import { ensureUserBalance } from "@/lib/billing/userBalance";
import {
  WorkflowExcetionTrigger,
  WorkflowExecutionPlan,
  WorkflowStatus,
} from "@/types/workflow";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { waitUntil } from "@vercel/functions";

export async function RunWorkflow(form: {
  workflowId: string;
  flowDefinition?: string;
  // The editor stays on the canvas and shows live node status instead of
  // navigating to the run page.
  stayInEditor?: boolean;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("unauthorized");
  const { workflowId, flowDefinition, stayInEditor } = form;
  if (!workflowId) throw new Error("workflowId is required");

  const workflow = await prisma.workflow.findUnique({
    where: { userId, id: workflowId },
  });

  if (!workflow) throw new Error("workflow not found");

  let executionPlan: WorkflowExecutionPlan;
  let workflowDefinition: string;

  if (workflow.status === WorkflowStatus.PUBLISHED) {
    if (!workflow.executionPlan)
      throw new Error("no execution plan found for published workflow");
    executionPlan = JSON.parse(workflow.executionPlan);
    workflowDefinition = workflow.definition;
  } else {
    if (!flowDefinition) {
      throw new Error("flow definition is not defined");
    }
    const flow = parseFlowDefinition(flowDefinition);
    workflowDefinition = flowDefinition;
    const result = FlowToExecutionPlan(flow.nodes, flow.edges);

    if (result.error) throw new Error(getPlanErrorMessage(result.error.type));
    if (!result.executionPlan) throw new Error("no execution plan generated");

    executionPlan = result.executionPlan;
  }

  // A dead run must not hold credits or count against the limit
  await failAbandonedExecutions(userId);

  // Block the run up front instead of starting one that fails on its first
  // phase. Returned, not thrown: thrown messages are hidden in production.
  const requiredCredits = planCost(executionPlan);
  // Users who skipped /setup have no balance row yet: create it with the free
  // starting credits instead of treating them as having 0
  const balance = await ensureUserBalance(userId);
  const available = balance.credits;
  if (available < requiredCredits) {
    return {
      error: `Not enough credits: this workflow needs ${requiredCredits}, you have ${available}`,
    };
  }

  const executionId = await createRun({
    workflowId,
    userId,
    definition: workflowDefinition,
    plan: executionPlan,
    trigger: WorkflowExcetionTrigger.MANUAL,
  });
  if (!executionId) return { error: ACTIVE_RUNS_MESSAGE };
  // run this on background; catch so a failure is not an unhandled rejection.
  // waitUntil keeps the Vercel function alive until the run ends (it would
  // otherwise be frozen once the response is sent); a no-op elsewhere
  waitUntil(
    ExecutionWorkflow(executionId).catch(async (error) => {
      console.error(`Background execution ${executionId} failed:`, error);
      // ExecutionWorkflow already does this; repeated here (no-op if already
      // finished) so the run never stays PENDING and the UI stops polling
      await markExecutionFailed(executionId);
    })
  );
  if (stayInEditor) {
    return { executionId };
  }
  redirect(`/workflow/runs/${workflowId}/${executionId}`);
}

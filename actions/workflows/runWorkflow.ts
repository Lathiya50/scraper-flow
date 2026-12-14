"use server";

import prisma from "@/lib/prisma";
import { FlowToExecutionPlan } from "@/lib/workflow/executionPlan";
import { ExecutionWorkflow } from "@/lib/workflow/executionWorkflow";
import { markExecutionFailed } from "@/lib/workflow/failExecution";
import { ensureUserBalance } from "@/lib/billing/userBalance";
import { TaskRegistry } from "@/lib/workflow/task/registry";
import {
  WorkflowExecutionStatus,
  WorkflowExcetionTrigger,
  WorkflowExecutionPlan,
  ExecutionPhaseStatus,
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
  let workflowDefinition = flowDefinition;

  if (workflow.status === WorkflowStatus.PUBLISHED) {
    if (!workflow.executionPlan)
      throw new Error("no execution plan found for published workflow");
    executionPlan = JSON.parse(workflow.executionPlan);
    workflowDefinition = workflow.definition;
  } else {
    if (!flowDefinition) {
      throw new Error("flow definition is not defined");
    }
    const flow = JSON.parse(flowDefinition);
    const result = FlowToExecutionPlan(flow.nodes, flow.edges);

    if (result.error) throw new Error("flow definition is not valid");
    if (!result.executionPlan) throw new Error("no execution plan generated");

    executionPlan = result.executionPlan;
  }

  // Block the run up front instead of starting one that fails on its first
  // phase. Returned, not thrown: thrown messages are hidden in production.
  const requiredCredits = executionPlan
    .flatMap((phase) => phase.nodes)
    .reduce((sum, node) => sum + TaskRegistry[node.data.type].credits, 0);
  // Users who skipped /setup have no balance row yet: create it with the free
  // starting credits instead of treating them as having 0
  const balance = await ensureUserBalance(userId);
  const available = balance.credits;
  if (available < requiredCredits) {
    return {
      error: `Not enough credits: this workflow needs ${requiredCredits}, you have ${available}`,
    };
  }

  const execution = await prisma.workflowExecution.create({
    data: {
      workflowId,
      userId,
      status: WorkflowExecutionStatus.PENDING,
      startedAt: new Date(),
      trigger: WorkflowExcetionTrigger.MANUAL,
      definition: workflowDefinition,
      phases: {
        create: executionPlan.flatMap((phase) => {
          return phase.nodes.flatMap((node) => {
            return {
              userId,
              status: ExecutionPhaseStatus.CREATED,
              number: phase.phase,
              node: JSON.stringify(node),
              name: TaskRegistry[node.data.type].label,
            };
          });
        }),
      },
    },
    select: {
      id: true,
      phases: true,
    },
  });
  if (!execution) throw new Error("execution not created");
  // run this on background; catch so a failure is not an unhandled rejection.
  // waitUntil keeps the Vercel function alive until the run ends (it would
  // otherwise be frozen once the response is sent); a no-op elsewhere
  waitUntil(
    ExecutionWorkflow(execution.id).catch(async (error) => {
      console.error(`Background execution ${execution.id} failed:`, error);
      // ExecutionWorkflow already does this; repeated here (no-op if already
      // finished) so the run never stays PENDING and the UI stops polling
      await markExecutionFailed(execution.id);
    })
  );
  if (stayInEditor) {
    return { executionId: execution.id };
  }
  redirect(`/workflow/runs/${workflowId}/${execution.id}`);
}

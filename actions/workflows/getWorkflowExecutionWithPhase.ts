"use server";

import prisma from "@/lib/prisma";
import {
  failAbandonedExecutions,
  mayBeAbandoned,
} from "@/lib/workflow/failExecution";
import { auth } from "@clerk/nextjs/server";

// Polled every second while a run is in progress: leaves out everything large.
// A step's inputs, outputs and logs come from GetWorkflowPhaseDetails
export async function GetWorkflowExecutionWithPhases(executionId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("unauthorized");
  let execution = await findExecution(userId, executionId);
  if (execution && mayBeAbandoned(execution)) {
    await failAbandonedExecutions(userId);
    execution = await findExecution(userId, executionId);
  }
  if (!execution) return null;
  return {
    ...execution,
    phases: execution.phases.map((phase) => ({
      ...phase,
      node: withoutInputs(phase.node),
    })),
  };
}

function findExecution(userId: string, id: string) {
  return prisma.workflowExecution.findUnique({
    where: { userId, id },
    select: {
      id: true,
      workflowId: true,
      status: true,
      trigger: true,
      createdAt: true,
      startedAt: true,
      completedAt: true,
      creditsConsumed: true,
      phases: {
        select: {
          id: true,
          status: true,
          number: true,
          node: true,
          name: true,
          startedAt: true,
          completedAt: true,
          creditsConsumed: true,
        },
        orderBy: { number: "asc" },
      },
    },
  });
}

/** The page needs only the node's id and type, not what was typed into it. */
function withoutInputs(node: string): string {
  const { id, data } = JSON.parse(node);
  return JSON.stringify({ id, data: { type: data?.type } });
}

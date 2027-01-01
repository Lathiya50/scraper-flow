"use server";

import prisma from "@/lib/prisma";
import { markExecutionFailed } from "@/lib/workflow/failExecution";
import { WorkflowExecutionStatus } from "@/types/workflow";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

export async function DeleteWorkflow(id: string) {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }
  // Deleting takes the runs with it: stop and refund the active ones first
  const active = await prisma.workflowExecution.findMany({
    where: {
      workflowId: id,
      userId,
      status: {
        in: [WorkflowExecutionStatus.PENDING, WorkflowExecutionStatus.RUNNING],
      },
    },
    select: { id: true },
  });
  for (const run of active) await markExecutionFailed(run.id);
  await prisma.workflow.delete({
    where: {
      id,
      userId,
    },
  });
  revalidatePath("/workflows");
}

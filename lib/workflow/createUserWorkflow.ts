import "server-only";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { WorkflowStatus } from "@/types/workflow";
import { lockForTransaction, TRANSACTION_LIMITS } from "./runLifecycle";

export const MAX_WORKFLOWS = 50;

/** Creates a draft, unless the user is at the limit or already uses the name. */
export async function createUserWorkflow(
  data: Pick<Prisma.WorkflowCreateInput, "userId" | "name" | "description" | "definition">
): Promise<{ id: string; error?: undefined } | { error: string }> {
  return prisma.$transaction(async (tx) => {
    await lockForTransaction(tx, `workflows:${data.userId}`);
    const nameTaken = await tx.workflow.findFirst({
      where: { userId: data.userId, name: data.name },
      select: { id: true },
    });
    if (nameTaken) {
      return { error: `A workflow named "${data.name}" already exists` };
    }
    const count = await tx.workflow.count({ where: { userId: data.userId } });
    if (count >= MAX_WORKFLOWS) {
      return {
        error: `You can have up to ${MAX_WORKFLOWS} workflows. Delete one you no longer need, then try again`,
      };
    }
    const workflow = await tx.workflow.create({
      data: { ...data, status: WorkflowStatus.DRAFT },
      select: { id: true },
    });
    return { id: workflow.id };
  }, TRANSACTION_LIMITS);
}

"use server";

import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

export async function GetWorkflowExecutions(workflowId: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("unauthenticated");
  }
  return prisma.workflowExecution.findMany({
    where: {
      workflowId,
      userId,
    },
    // Without the definition: the runs page polls this list
    select: {
      id: true,
      trigger: true,
      status: true,
      createdAt: true,
      startedAt: true,
      completedAt: true,
      creditsConsumed: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

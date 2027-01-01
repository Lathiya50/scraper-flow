"use server";

import { ensureUserBalance } from "@/lib/billing/userBalance";
import prisma from "@/lib/prisma";
import { WorkflowStatus } from "@/types/workflow";
import { auth } from "@clerk/nextjs/server";

export async function GetWorkflowsForUser() {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }
  const workflows = await prisma.workflow.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "asc",
    },
    include: {
      _count: {
        select: { executionLogs: true },
      },
    },
  });
  const isScheduled = (workflow: (typeof workflows)[number]) =>
    workflow.status === WorkflowStatus.PUBLISHED && workflow.cron !== null;
  const credits = workflows.some(isScheduled)
    ? (await ensureUserBalance(userId)).credits
    : 0;
  return workflows.map((workflow) => ({
    ...workflow,
    // Same test as the scheduler (checkWorkflowCredits): it skips these runs
    scheduleLacksCredits: isScheduled(workflow) && credits < workflow.creditsCost,
  }));
}

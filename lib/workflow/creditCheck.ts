import "server-only";

import prisma from "@/lib/prisma";
import { ensureUserBalance } from "@/lib/billing/userBalance";

/** Cron-only check: can this workflow run given its cost and the owner's balance? */
export async function checkWorkflowCredits(workflowId: string): Promise<{
  canExecute: boolean;
  workflow?: { id: string; userId: string; creditsCost: number; name: string };
  userCredits?: number;
  reason?: string;
}> {
  try {
    const workflow = await prisma.workflow.findUnique({
      where: { id: workflowId },
      select: {
        id: true,
        userId: true,
        creditsCost: true,
        name: true,
      },
    });

    if (!workflow) {
      return {
        canExecute: false,
        reason: "workflow_not_found",
      };
    }

    // Get user's current balance; users who skipped /setup have no row yet
    // and get one with the free starting credits instead of counting as 0
    const balance = await ensureUserBalance(workflow.userId);

    if (balance.credits < workflow.creditsCost) {
      return {
        canExecute: false,
        workflow,
        userCredits: balance.credits,
        reason: "insufficient_credits",
      };
    }

    return {
      canExecute: true,
      workflow,
      userCredits: balance.credits,
    };
  } catch (error) {
    console.error("Error checking workflow credits:", error);
    return {
      canExecute: false,
      reason: "error_checking_credits",
    };
  }
}

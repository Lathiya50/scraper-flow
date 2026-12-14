import "server-only";

import prisma from "@/lib/prisma";
import { ensureUserBalance } from "@/lib/billing/userBalance";

export async function hasEnoughCredits(
  userId: string,
  requiredCredits: number
): Promise<boolean> {
  try {
    // Creates the row with the free starting credits if the user has none
    const balance = await ensureUserBalance(userId);

    if (balance.credits < requiredCredits) {
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error checking credits:", error);
    return false;
  }
}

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

/**
 * Checks the user can afford the whole workflow before any phase runs.
 * Nothing is reserved here: credits are decremented as tasks actually execute.
 */
export async function checkAndReserveWorkflowCredits(
  userId: string,
  workflowId: string,
  totalCreditsRequired: number
): Promise<{
  success: boolean;
  userCredits?: number;
  errorReason?: string;
  reserved?: boolean;
}> {
  try {
    // Creates the balance row with the free starting credits if missing
    const balance = await ensureUserBalance(userId);

    if (balance.credits < totalCreditsRequired) {
      return {
        success: false,
        userCredits: balance.credits,
        errorReason: "insufficient_credits",
      };
    }

    return {
      success: true,
      userCredits: balance.credits,
      reserved: true,
    };
  } catch (error) {
    console.error("Error checking workflow credits:", error);
    return {
      success: false,
      errorReason: "error_checking_credits",
    };
  }
}

export async function logWorkflowCreditFailure(
  workflowId: string,
  userId: string,
  creditsCost: number,
  availableCredits: number
) {
  try {
    console.log(
      `[Credit Failure Log] Workflow ${workflowId} failed due to insufficient credits. Required: ${creditsCost}, Available: ${availableCredits}`
    );
  } catch (error) {
    console.error("Error logging workflow credit failure:", error);
  }
}

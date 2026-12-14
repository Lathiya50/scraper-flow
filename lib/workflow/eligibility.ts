import "server-only";

import prisma from "@/lib/prisma";
import { checkWorkflowCredits } from "./creditCheck";
import { WorkflowExecutionStatus, WorkflowStatus } from "@/types/workflow";

/** Pre-flight checks before a scheduled (cron) workflow runs. */
export async function checkWorkflowEligibility(workflowId: string): Promise<{
  eligible: boolean;
  status: string;
  details: {
    workflow?: {
      id: string;
      name: string;
      creditsCost: number;
      status: string;
    };
    userCredits?: number;
    reason?: string;
    nextScheduledRun?: Date | null;
  };
}> {
  try {
    const workflow = await prisma.workflow.findUnique({
      where: { id: workflowId },
      select: {
        id: true,
        name: true,
        status: true,
        creditsCost: true,
        cron: true,
        nextRunAt: true,
        userId: true,
      },
    });

    if (!workflow) {
      return {
        eligible: false,
        status: "NOT_FOUND",
        details: {
          reason: "Workflow not found",
        },
      };
    }

    if (workflow.status !== WorkflowStatus.PUBLISHED) {
      return {
        eligible: false,
        status: "NOT_PUBLISHED",
        details: {
          workflow: {
            id: workflow.id,
            name: workflow.name,
            creditsCost: workflow.creditsCost,
            status: workflow.status,
          },
          reason: "Workflow is not published",
        },
      };
    }

    if (!workflow.cron) {
      return {
        eligible: false,
        status: "NO_SCHEDULE",
        details: {
          workflow: {
            id: workflow.id,
            name: workflow.name,
            creditsCost: workflow.creditsCost,
            status: workflow.status,
          },
          reason: "Workflow has no schedule",
        },
      };
    }

    const creditCheck = await checkWorkflowCredits(workflowId);

    if (!creditCheck.canExecute) {
      return {
        eligible: false,
        status: "INSUFFICIENT_CREDITS",
        details: {
          workflow: {
            id: workflow.id,
            name: workflow.name,
            creditsCost: workflow.creditsCost,
            status: workflow.status,
          },
          userCredits: creditCheck.userCredits,
          reason: creditCheck.reason || "Insufficient credits",
          nextScheduledRun: workflow.nextRunAt,
        },
      };
    }

    return {
      eligible: true,
      status: "READY",
      details: {
        workflow: {
          id: workflow.id,
          name: workflow.name,
          creditsCost: workflow.creditsCost,
          status: workflow.status,
        },
        userCredits: creditCheck.userCredits,
        nextScheduledRun: workflow.nextRunAt,
      },
    };
  } catch (error) {
    console.error("Error checking workflow eligibility:", error);
    return {
      eligible: false,
      status: "ERROR",
      details: {
        reason: "Error checking workflow eligibility",
      },
    };
  }
}

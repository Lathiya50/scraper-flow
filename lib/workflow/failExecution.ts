import "server-only";
import prisma from "@/lib/prisma";
import {
  ExecutionPhaseStatus,
  WorkflowExecutionStatus,
} from "@/types/workflow";

/**
 * Marks an unfinished execution, its unfinished phases and the workflow's
 * lastRunStatus as FAILED, so a run that broke early is not polled forever.
 * Best-effort (never throws) and idempotent: finished rows are left untouched.
 */
export async function markExecutionFailed(executionId: string) {
  try {
    const now = new Date();
    const updated = await prisma.workflowExecution.updateMany({
      where: {
        id: executionId,
        status: {
          notIn: [
            WorkflowExecutionStatus.COMPLETED,
            WorkflowExecutionStatus.FAILED,
          ],
        },
      },
      data: { status: WorkflowExecutionStatus.FAILED, completedAt: now },
    });

    await prisma.executionPhase.updateMany({
      where: {
        workflowExecutionId: executionId,
        status: {
          notIn: [ExecutionPhaseStatus.COMPLETED, ExecutionPhaseStatus.FAILED],
        },
      },
      data: { status: ExecutionPhaseStatus.FAILED, completedAt: now },
    });

    // Only touch the workflow if this call is what failed the execution, and
    // only if this execution is still the workflow's latest run
    if (updated.count > 0) {
      const execution = await prisma.workflowExecution.findUnique({
        where: { id: executionId },
        select: { workflowId: true },
      });
      if (execution) {
        await prisma.workflow.updateMany({
          where: { id: execution.workflowId, lastRunId: executionId },
          data: { lastRunStatus: WorkflowExecutionStatus.FAILED },
        });
      }
    }
  } catch (error) {
    console.error(`Failed to mark execution ${executionId} as failed:`, error);
  }
}

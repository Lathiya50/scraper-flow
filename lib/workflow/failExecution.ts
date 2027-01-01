import "server-only";
import prisma from "@/lib/prisma";
import { WorkflowExecutionStatus } from "@/types/workflow";
import { settleRun } from "./runLifecycle";

/**
 * Fails an unfinished run and refunds its unused credits, so a run that broke
 * early is not polled forever. Best-effort (never throws) and idempotent.
 */
export async function markExecutionFailed(executionId: string) {
  try {
    await settleRun(executionId, WorkflowExecutionStatus.FAILED);
  } catch (error) {
    console.error(`Failed to mark execution ${executionId} as failed:`, error);
  }
}

const MINUTE = 60 * 1000;
// On Vercel a run ends with the function it runs in (maxDuration, 5 minutes):
// whatever is older is dead. Elsewhere a run may take longer, so it is judged
// by its last step; the slowest, an AI call with retries, takes about 30 minutes
const MAX_RUN_MS_VERCEL = 6 * MINUTE;
const MAX_SILENCE_MS = 45 * MINUTE;

const maxAgeMs = () =>
  process.env.VERCEL ? MAX_RUN_MS_VERCEL : MAX_SILENCE_MS;

/** False for finished runs and for runs too young to have been abandoned. */
export function mayBeAbandoned(run: { status: string; createdAt: Date }) {
  return (
    (run.status === WorkflowExecutionStatus.PENDING ||
      run.status === WorkflowExecutionStatus.RUNNING) &&
    run.createdAt.getTime() < Date.now() - maxAgeMs()
  );
}

/**
 * Fails runs whose process was killed (time limit, server restart): nothing
 * else would ever finish or refund them. Limited to one user's runs if given.
 */
export async function failAbandonedExecutions(userId?: string) {
  try {
    const cutoff = new Date(Date.now() - maxAgeMs());
    const abandoned = await prisma.workflowExecution.findMany({
      where: {
        userId,
        status: {
          in: [WorkflowExecutionStatus.PENDING, WorkflowExecutionStatus.RUNNING],
        },
        createdAt: { lt: cutoff },
        ...(!process.env.VERCEL && {
          phases: {
            none: {
              OR: [
                { startedAt: { gte: cutoff } },
                { completedAt: { gte: cutoff } },
              ],
            },
          },
        }),
      },
      select: { id: true },
      take: 50,
    });
    for (const { id } of abandoned) {
      await markExecutionFailed(id);
    }
  } catch (error) {
    console.error("Failed to clean up abandoned executions:", error);
  }
}

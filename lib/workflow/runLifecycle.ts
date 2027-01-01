import "server-only";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { ensureUserBalance } from "@/lib/billing/userBalance";
import {
  ExecutionPhaseStatus,
  WorkflowExcetionTrigger,
  WorkflowExecutionPlan,
  WorkflowExecutionStatus,
} from "@/types/workflow";
import { TaskRegistry } from "./task/registry";

// Every credit a run takes or gives back goes through this file:
//   createRun   PENDING, nothing taken
//   reserveRun  PENDING -> RUNNING, takes the cost of the whole run
//   startStep   marks a step as used; only used steps are paid for
//   settleRun   -> COMPLETED / FAILED, gives back the steps that never ran
// While a run is active, creditsConsumed on the execution is what was reserved;
// once settled it is what was used. Each change of status is conditional on the
// old one, so a repeated or concurrent call does nothing.

export const MAX_ACTIVE_RUNS = 2;
export const ACTIVE_RUNS_MESSAGE = `You already have ${MAX_ACTIVE_RUNS} runs in progress. Wait for one to finish, then try again`;

const ACTIVE = [WorkflowExecutionStatus.PENDING, WorkflowExecutionStatus.RUNNING];

// The database is remote and callers may queue behind each other for a lock:
// Prisma's default of 5 seconds is too short. 15 is the most Accelerate allows
export const TRANSACTION_LIMITS = { maxWait: 10_000, timeout: 15_000 };

/** Makes callers using the same key take turns until their transaction ends. */
export async function lockForTransaction(
  tx: Prisma.TransactionClient,
  key: string
) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}

export function planCost(plan: WorkflowExecutionPlan): number {
  return plan
    .flatMap((phase) => phase.nodes)
    .reduce((sum, node) => sum + TaskRegistry[node.data.type].credits, 0);
}

/** Creates a PENDING run, or returns null if the user has too many active. */
export async function createRun(run: {
  workflowId: string;
  userId: string;
  definition: string;
  plan: WorkflowExecutionPlan;
  trigger: WorkflowExcetionTrigger;
}): Promise<string | null> {
  return prisma.$transaction(async (tx) => {
    await lockForTransaction(tx, `runs:${run.userId}`);
    const active = await tx.workflowExecution.count({
      where: { userId: run.userId, status: { in: ACTIVE } },
    });
    if (active >= MAX_ACTIVE_RUNS) return null;
    const execution = await tx.workflowExecution.create({
      data: {
        workflowId: run.workflowId,
        userId: run.userId,
        definition: run.definition,
        status: WorkflowExecutionStatus.PENDING,
        startedAt: new Date(),
        trigger: run.trigger,
        phases: {
          create: run.plan.flatMap((phase) =>
            phase.nodes.map((node) => ({
              userId: run.userId,
              status: ExecutionPhaseStatus.CREATED,
              number: phase.phase,
              node: JSON.stringify(node),
              name: TaskRegistry[node.data.type].label,
            }))
          ),
        },
      },
      select: { id: true },
    });
    return execution.id;
  }, TRANSACTION_LIMITS);
}

export async function reserveRun(
  executionId: string,
  userId: string,
  cost: number
): Promise<"reserved" | "insufficient_credits" | "not_pending"> {
  // Creates the row with the free starting credits if the user has none
  await ensureUserBalance(userId);
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.workflowExecution.updateMany({
      where: { id: executionId, status: WorkflowExecutionStatus.PENDING },
      data: {
        status: WorkflowExecutionStatus.RUNNING,
        startedAt: new Date(),
        creditsConsumed: cost,
      },
    });
    if (claimed.count === 0) return "not_pending";
    // Check and take in one statement: parallel runs cannot both pass
    const paid = await tx.userBalance.updateMany({
      where: { userId, credits: { gte: cost } },
      data: { credits: { decrement: cost } },
    });
    if (paid.count === 0) {
      await tx.workflowExecution.updateMany({
        where: { id: executionId },
        data: { status: WorkflowExecutionStatus.PENDING, creditsConsumed: 0 },
      });
      return "insufficient_credits";
    }
    return "reserved";
  }, TRANSACTION_LIMITS);
}

/** Returns false if the run was ended meanwhile: the step must not run then. */
export async function startStep(
  executionId: string,
  phaseId: string,
  cost: number,
  inputs: string
): Promise<boolean> {
  // The first update changes nothing but holds the run's row, so settleRun
  // either counts this step or has already ended the run
  const [, started] = await prisma.$transaction([
    prisma.workflowExecution.updateMany({
      where: { id: executionId, status: WorkflowExecutionStatus.RUNNING },
      data: { status: WorkflowExecutionStatus.RUNNING },
    }),
    prisma.executionPhase.updateMany({
      where: {
        id: phaseId,
        execution: { status: WorkflowExecutionStatus.RUNNING },
      },
      data: {
        status: ExecutionPhaseStatus.RUNNING,
        startedAt: new Date(),
        creditsConsumed: cost,
        inputs,
      },
    }),
  ]);
  return started.count > 0;
}

/** Ends an active run and refunds it. Returns false if it had already ended. */
export async function settleRun(
  executionId: string,
  status: WorkflowExecutionStatus.COMPLETED | WorkflowExecutionStatus.FAILED
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const ended = await tx.workflowExecution.updateMany({
      where: { id: executionId, status: { in: ACTIVE } },
      data: { status, completedAt: now },
    });
    if (ended.count === 0) return false;
    const run = await tx.workflowExecution.findUnique({
      where: { id: executionId },
      select: {
        userId: true,
        workflowId: true,
        creditsConsumed: true,
        phases: { select: { creditsConsumed: true } },
      },
    });
    if (!run) return false;
    const used = run.phases.reduce((sum, p) => sum + (p.creditsConsumed ?? 0), 0);
    const refund = run.creditsConsumed - used;
    if (refund > 0) {
      await tx.userBalance.updateMany({
        where: { userId: run.userId },
        data: { credits: { increment: refund } },
      });
    }
    if (refund !== 0) {
      await tx.workflowExecution.updateMany({
        where: { id: executionId },
        data: { creditsConsumed: used },
      });
    }
    // A step cut off half way; steps that never started are shown as skipped
    await tx.executionPhase.updateMany({
      where: {
        workflowExecutionId: executionId,
        status: ExecutionPhaseStatus.RUNNING,
      },
      data: { status: ExecutionPhaseStatus.FAILED, completedAt: now },
    });
    await tx.workflow.updateMany({
      where: { id: run.workflowId, lastRunId: executionId },
      data: { lastRunStatus: status },
    });
    return true;
  }, TRANSACTION_LIMITS);
}

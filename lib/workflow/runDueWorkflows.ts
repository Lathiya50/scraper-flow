import "server-only";
import { getAppUrl } from "@/lib/helper/appUrl";
import prisma from "@/lib/prisma";
import { parseWorkflowSchedule } from "@/lib/cron/scheduleParser";
import { WorkflowStatus } from "@/types/workflow";
import { checkWorkflowCredits } from "./creditCheck";

export type DueWorkflow = Awaited<ReturnType<typeof findDueWorkflows>>[number];

export function findDueWorkflows(now: Date) {
  return prisma.workflow.findMany({
    select: { id: true, cron: true, nextRunAt: true, userId: true },
    where: {
      status: WorkflowStatus.PUBLISHED,
      cron: { not: null },
      nextRunAt: { lte: now },
    },
    orderBy: { nextRunAt: "asc" },
  });
}

/** Ids of the due workflows by what happened to them. */
export type DueSummary = {
  started: string[];
  // Not enough credits: this slot is skipped, the workflows page says so
  skipped: string[];
  // The owner has too many runs going: still due, tried again on the next poll
  delayed: string[];
  // The execute route could not be reached, refused or crashed
  failed: string[];
};

/**
 * Starts the due workflows. One user's runs go one after another, so each
 * credit check sees the balance left by the previous run; different users' run
 * in parallel. Never throws.
 */
export async function runDueWorkflows(
  workflows: DueWorkflow[]
): Promise<DueSummary> {
  const summary: DueSummary = { started: [], skipped: [], delayed: [], failed: [] };
  const byUser = new Map<string, DueWorkflow[]>();
  for (const workflow of workflows) {
    byUser.set(workflow.userId, [
      ...(byUser.get(workflow.userId) ?? []),
      workflow,
    ]);
  }
  await Promise.all(
    Array.from(byUser.values(), async (userWorkflows) => {
      for (const workflow of userWorkflows) {
        try {
          const outcome = await runDueWorkflow(workflow);
          if (outcome) summary[outcome].push(workflow.id);
          // The later ones are still due too, and must not overtake this one
          if (outcome === "delayed") break;
        } catch (error) {
          console.error(`Scheduled workflow ${workflow.id} failed:`, error);
          summary.failed.push(workflow.id);
        }
      }
    })
  );
  const message = `Scheduled workflows: ${JSON.stringify(summary)}`;
  if (summary.failed.length > 0) console.error(message);
  else console.log(message);
  return summary;
}

async function runDueWorkflow(
  workflow: DueWorkflow
): Promise<keyof DueSummary | null> {
  // Claim this slot before doing anything else: move nextRunAt only if no other
  // poll already did, or overlapping polls would run it twice. An invalid
  // schedule gets null, so it stops being picked up
  const nextRunAt = parseWorkflowSchedule(
    workflow.cron!,
    workflow.nextRunAt
  ).nextRunDate;
  const claim = await prisma.workflow.updateMany({
    // status: unpublished since it was found must not run
    where: {
      id: workflow.id,
      nextRunAt: workflow.nextRunAt,
      status: WorkflowStatus.PUBLISHED,
    },
    data: { nextRunAt },
  });
  if (claim.count === 0) return null;
  if (!nextRunAt) {
    console.error(`Workflow ${workflow.id} has an invalid schedule, stopped`);
    return null;
  }

  const credits = await checkWorkflowCredits(workflow.id);
  if (!credits.canExecute) {
    if (credits.reason === "insufficient_credits") return "skipped";
    throw new Error(credits.reason);
  }

  const status = await triggerWorkflow(workflow.id);
  // 429: too many active runs. 401: wrong API_SECRET or address. Neither
  // started anything, so give the slot back. Any other failure may have
  // started the run, and trying again could run it twice
  if (status === 429 || status === 401) {
    await prisma.workflow.updateMany({
      // Unless the user changed the schedule meanwhile
      where: { id: workflow.id, nextRunAt },
      data: { nextRunAt: workflow.nextRunAt },
    });
  }
  if (status === 429) return "delayed";
  return status >= 200 && status < 300 ? "started" : "failed";
}

/** HTTP status of the execute route once the run has ended, 0 if unreachable. */
async function triggerWorkflow(workflowId: string): Promise<number> {
  try {
    const response = await fetch(
      getAppUrl(`api/workflows/execute?workflowId=${workflowId}`),
      {
        headers: { Authorization: `Bearer ${process.env.API_SECRET!}` },
        cache: "no-store",
      }
    );
    if (!response.ok) {
      console.error(`Workflow ${workflowId}: execute answered ${response.status}`);
    }
    return response.status;
  } catch (error) {
    console.error(`Workflow ${workflowId}: execute could not be reached`, error);
    return 0;
  }
}

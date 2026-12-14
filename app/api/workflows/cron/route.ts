import { getAppUrl } from "@/lib/helper/appUrl";
import prisma from "@/lib/prisma";
import { checkWorkflowCredits } from "@/lib/workflow/creditCheck";
import { WorkflowExecutionStatus, WorkflowStatus } from "@/types/workflow";
import { parseWorkflowSchedule } from "@/lib/cron/scheduleParser";
import { auth } from "@clerk/nextjs/server";
import { timingSafeEqual } from "crypto";

// Waits for the triggered executions; Vercel caps this per plan
export const maxDuration = 60; // Vercel Hobby plan maximum; raise to 300 on Pro

function isValidSecret(secret: string): boolean {
  const expected = process.env.API_SECRET;
  if (!expected) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function isAuthorized(
  req: Request
): Promise<"secret" | "user" | false> {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return isValidSecret(authHeader.slice("Bearer ".length)) && "secret";
  }
  // LocalCronRunner polls from the browser without a secret, and only in
  // development: production callers must send the secret
  if (process.env.NODE_ENV !== "development") return false;
  const { userId } = await auth();
  return !!userId && "user";
}

export async function GET(req: Request, res: Response) {
  const caller = await isAuthorized(req);
  if (!caller) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const now = new Date();
  const workflows = await prisma.workflow.findMany({
    select: {
      id: true,
      cron: true,
      nextRunAt: true,
      userId: true,
      creditsCost: true,
      name: true,
    },
    where: {
      status: WorkflowStatus.PUBLISHED,
      cron: {
        not: null,
      },
      nextRunAt: {
        lte: now,
      },
    },
  });
  const workflowsRun: {
    id: string;
    name: string;
    creditsCost: number;
    userCredits?: number;
  }[] = [];
  const workflowsSkipped: {
    id: string;
    name: string;
    reason?: string;
    required: number;
    available: number;
  }[] = [];
  // One user's runs go one after another so each credit check sees the
  // balance left by the previous run; different users run in parallel
  const workflowsByUser = new Map<string, typeof workflows>();
  for (const workflow of workflows) {
    const userWorkflows = workflowsByUser.get(workflow.userId) ?? [];
    userWorkflows.push(workflow);
    workflowsByUser.set(workflow.userId, userWorkflows);
  }
  const runUserWorkflows = async (userWorkflows: typeof workflows) => {
    for (const workflow of userWorkflows) {
      // Claim this run before doing anything else: advance nextRunAt only if no
      // other cron invocation (another browser tab, Vercel cron) already did.
      // Without this, overlapping polls both see nextRunAt <= now and run it twice.
      const nextRunAt = workflow.cron
        ? await calculateNextRun(workflow.cron, workflow.nextRunAt)
        : null;
      const claim = await prisma.workflow.updateMany({
        // status: unpublished since the findMany above must not run
        where: {
          id: workflow.id,
          nextRunAt: workflow.nextRunAt,
          status: WorkflowStatus.PUBLISHED,
        },
        // An invalid schedule gets nextRunAt = null so it stops being picked
        // up (and run) on every poll
        data: { nextRunAt },
      });
      if (claim.count === 0 || !nextRunAt) {
        continue;
      }

      const creditCheckResult = await checkWorkflowCredits(workflow.id);

      if (creditCheckResult.canExecute) {
        // Only trigger workflow if sufficient credits are available; awaited so
        // this user's next credit check sees the credits this run used
        await triggerWorkflow(workflow.id);
        workflowsRun.push({
          id: workflow.id,
          name: workflow.name,
          creditsCost: workflow.creditsCost,
          userCredits: creditCheckResult.userCredits,
        });
        console.log(
          `Triggered workflow ${workflow.name} (${workflow.id}), credits: ${creditCheckResult.userCredits}/${workflow.creditsCost}`
        );
      } else {
        console.log(
          `Skipping workflow ${workflow.name} (${workflow.id}): ${creditCheckResult.reason}, required: ${workflow.creditsCost}`
        );

        if (
          creditCheckResult.reason === "insufficient_credits" &&
          creditCheckResult.workflow
        ) {
          const { logWorkflowCreditFailure } = await import(
            "@/lib/workflow/creditCheck"
          );
          await logWorkflowCreditFailure(
            creditCheckResult.workflow.id,
            creditCheckResult.workflow.userId,
            creditCheckResult.workflow.creditsCost,
            creditCheckResult.userCredits || 0
          );
        }

        workflowsSkipped.push({
          id: workflow.id,
          name: workflow.name,
          reason: creditCheckResult.reason,
          required: workflow.creditsCost,
          available: creditCheckResult.userCredits || 0,
        });
      }

      // nextRunAt was already advanced when the run was claimed above;
      // lastRunAt is set by the execution itself.
    }
  };
  await Promise.allSettled(
    Array.from(workflowsByUser.values(), runUserWorkflows)
  );
  // In development any signed-in user may poll this route, and it runs every
  // user's due workflows: only the secret holder gets names, ids and balances
  return Response.json(
    {
      workflowsScheduled: workflows.length,
      workflowsRun: workflowsRun.length,
      workflowsSkipped: workflowsSkipped.length,
      ...(caller === "secret" && {
        workflowsRunDetails: workflowsRun,
        skippedDetails: workflowsSkipped,
      }),
      timestamp: now.toISOString(),
    },
    { status: 200 }
  );
}

// Supports both standard cron expressions and simplified interval formats
async function calculateNextRun(
  scheduleExpression: string,
  previousRunAt: Date | null
): Promise<Date | null> {
  const parsedSchedule = parseWorkflowSchedule(
    scheduleExpression,
    previousRunAt
  );

  if (parsedSchedule.isValid && parsedSchedule.nextRunDate) {
    return parsedSchedule.nextRunDate;
  }

  console.error(`Invalid schedule expression: ${scheduleExpression}`);
  return null;
}

// Called only after the credit check has passed
async function triggerWorkflow(workflowId: string) {
  const triggerApiUrl = getAppUrl(
    `api/workflows/execute?workflowId=${workflowId}`
  );

  try {
    console.log(`Triggering workflow ${workflowId} (credit check passed)`);
    const response = await fetch(triggerApiUrl, {
      headers: {
        Authorization: `Bearer ${process.env.API_SECRET!}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(
        `Failed to trigger workflow ${workflowId}: HTTP ${response.status}`
      );
    } else {
      console.log(`Successfully triggered workflow ${workflowId}`);
    }
  } catch (err: any) {
    console.error(
      `Failed to trigger workflow ${workflowId}`,
      "error->",
      err.message
    );
  }
}

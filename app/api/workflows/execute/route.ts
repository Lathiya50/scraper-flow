import prisma from "@/lib/prisma";
import { ExecutionWorkflow } from "@/lib/workflow/executionWorkflow";
import { failAbandonedExecutions } from "@/lib/workflow/failExecution";
import { ACTIVE_RUNS_MESSAGE, createRun } from "@/lib/workflow/runLifecycle";
import { WorkflowExcetionTrigger, WorkflowExecutionPlan } from "@/types/workflow";
import { timingSafeEqual } from "crypto";

// Awaits the whole workflow run
export const maxDuration = 300; // Vercel Hobby maximum, needs "fluid" in vercel.json

function isValidSecret(secret: string): boolean {
  const API_SECRET = process.env.API_SECRET;
  if (!API_SECRET) {
    return false;
  }
  try {
    return timingSafeEqual(Buffer.from(secret), Buffer.from(API_SECRET));
  } catch (error) {
    return false;
  }
}

export async function GET(req: Request, res: Response) {
  const authHeader = req.headers.get("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const select = authHeader.split(" ")[1];
  if (!isValidSecret(select)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const workflowId = searchParams.get("workflowId") as string;
  if (!workflowId) {
    return Response.json({ error: "WorkflowId is required" }, { status: 400 });
  }
  const workflow = await prisma.workflow.findUnique({
    where: {
      id: workflowId,
    },
  });

  if (!workflow) {
    return Response.json({ error: "Workflow not found" }, { status: 404 });
  }
  const executionPlan = JSON.parse(
    workflow.executionPlan!
  ) as WorkflowExecutionPlan;
  if (!executionPlan) {
    return Response.json(
      { error: "Workflow execution plan not found" },
      { status: 404 }
    );
  }

  try {
    // This endpoint is only called by the cron route, which already advanced
    // nextRunAt when it claimed the run: do not recompute or write it here
    const isCronTrigger = workflow.cron !== null;

    // A dead run must not count against the limit
    await failAbandonedExecutions(workflow.userId);
    const executionId = await createRun({
      workflowId,
      userId: workflow.userId,
      definition: workflow.definition,
      plan: executionPlan,
      trigger: isCronTrigger
        ? WorkflowExcetionTrigger.CRON
        : WorkflowExcetionTrigger.MANUAL,
    });
    if (!executionId) {
      // The cron route keeps the workflow due when it gets this status
      return Response.json({ error: ACTIVE_RUNS_MESSAGE }, { status: 429 });
    }
    await ExecutionWorkflow(executionId);
    return new Response(null, { status: 200 });
  } catch (e) {
    console.error("Error executing workflow:", e);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

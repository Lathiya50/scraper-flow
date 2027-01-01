import { failAbandonedExecutions } from "@/lib/workflow/failExecution";
import { findDueWorkflows, runDueWorkflows } from "@/lib/workflow/runDueWorkflows";
import { auth } from "@clerk/nextjs/server";
import { waitUntil } from "@vercel/functions";
import { timingSafeEqual } from "crypto";

// Keeps waiting for the triggered runs after it has answered
export const maxDuration = 300; // Vercel Hobby maximum, needs "fluid" in vercel.json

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
  await failAbandonedExecutions();
  const now = new Date();
  const workflows = await findDueWorkflows(now);
  // Answer now: cron services give up after about 30 seconds and switch off a
  // job that keeps timing out. The outcome of each run is in the server log
  waitUntil(runDueWorkflows(workflows));
  return Response.json(
    { workflowsScheduled: workflows.length, timestamp: now.toISOString() },
    { status: 202 }
  );
}

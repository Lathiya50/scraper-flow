import { prisma, session as user } from "./helpers/mocks";
import { edge, launch, node } from "./helpers/flow";
import { GET as cron } from "@/app/api/workflows/cron/route";
import { GET as execute } from "@/app/api/workflows/execute/route";
import { parseWorkflowSchedule } from "@/lib/cron/scheduleParser";
import { ExecutionWorkflow } from "@/lib/workflow/executionWorkflow";
import { findDueWorkflows, runDueWorkflows } from "@/lib/workflow/runDueWorkflows";
import { TaskType } from "@/types/TaskType";

jest.mock("@/lib/prisma", () => require("./helpers/mocks").prismaModule);
jest.mock("@clerk/nextjs/server", () => require("./helpers/mocks").clerkModule);
jest.mock("@/lib/workflow/executionWorkflow", () => ({ ExecutionWorkflow: jest.fn(async () => {}) }));

const mockBackground: Promise<unknown>[] = [];
jest.mock("@vercel/functions", () => ({ waitUntil: (p: Promise<unknown>) => mockBackground.push(p) }));

// Resolves once the work the route left running in the background is done too
const call = async (route: typeof cron, authorization?: string, query = "") => {
  const response = await route(new Request(`https://app.test/api${query}`, { headers: authorization ? { authorization } : {} }), undefined as any);
  await Promise.all(mockBackground);
  return response;
};
const runDue = async () => runDueWorkflows(await findDueWorkflows(new Date()));
const SECRET = "Bearer test-api-secret";
const PAST = new Date(Date.now() - 60_000);

const schedule = (over: Record<string, unknown> = {}) => {
  const workflow = { id: `wf${prisma.db.workflow.length + 1}`, name: "w", userId: "alice", status: "PUBLISHED", cron: "5m", nextRunAt: PAST, creditsCost: 10, ...over };
  prisma.db.workflow.push(workflow);
  return workflow as Record<string, any>;
};
const triggered = () => fetchMock.mock.calls.map(([url]) => new URL(url).searchParams.get("workflowId"));
let fetchMock: jest.Mock;

beforeEach(() => {
  prisma.reset();
  mockBackground.length = 0;
  user.userId = null;
  prisma.db.userBalance.push({ userId: "alice", credits: 100 });
  fetchMock = jest.fn(async () => new Response(null, { status: 200 }));
  jest.spyOn(globalThis, "fetch").mockImplementation(fetchMock as any);
});

describe.each([["cron", cron], ["execute", execute]])("%s route authorization", (_, route) => {
  it.each([undefined, "Bearer wrong-secret!!", "Bearer ", "Bearer undefined", "test-api-secret", "Basic test-api-secret"])(
    "refuses %s", async (header) => {
      schedule();
      expect((await call(route, header, "?workflowId=wf1")).status).toBe(401);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(ExecutionWorkflow).not.toHaveBeenCalled();
    }
  );

  it("refuses everyone when no secret is configured", async () => {
    const env = jest.replaceProperty(process, "env", { ...process.env, API_SECRET: undefined });
    for (const header of ["Bearer ", "Bearer undefined"]) expect((await call(route, header, "?workflowId=wf1")).status).toBe(401);
    env.restore();
  });
});

describe("cron route", () => {
  it("does not accept a signed-in user in place of the secret outside development", async () => {
    user.userId = "alice";
    const env = jest.replaceProperty(process, "env", { ...process.env, NODE_ENV: "production" });
    expect((await call(cron)).status).toBe(401);
    env.restore();
  });

  it("starts a due workflow with the secret and moves it to its next slot", async () => {
    const workflow = schedule();
    await call(cron, SECRET);
    expect(triggered()).toEqual(["wf1"]);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe(SECRET);
    expect(workflow.nextRunAt.getTime()).toBeGreaterThan(Date.now());
  });

  it("starts each due run once when polls overlap", async () => {
    schedule(); schedule({ userId: "bob", id: "wfb" });
    await Promise.all([call(cron, SECRET), call(cron, SECRET), call(cron, SECRET)]);
    await call(cron, SECRET);
    expect(triggered().sort()).toEqual(["wf1", "wfb"]);
  });

  it("ignores drafts, unscheduled and not yet due workflows", async () => {
    schedule({ status: "DRAFT" }); schedule({ cron: null }); schedule({ nextRunAt: new Date(Date.now() + 60_000) });
    await call(cron, SECRET);
    expect(triggered()).toEqual([]);
  });

  it("switches off an invalid schedule without running it or blocking others", async () => {
    const bad = schedule({ cron: "not a schedule" });
    schedule();
    await call(cron, SECRET);
    expect(triggered()).toEqual(["wf2"]);
    expect(bad.nextRunAt).toBeNull();
  });

  it("skips a run the owner cannot afford, but runs other users' workflows", async () => {
    prisma.db.userBalance[0].credits = 9;
    prisma.db.userBalance.push({ userId: "bob", credits: 10 });
    schedule(); schedule({ userId: "bob" });
    expect(await runDue()).toEqual({ started: ["wf2"], skipped: ["wf1"], delayed: [], failed: [] });
    expect(triggered()).toEqual(["wf2"]);
  });

  it("lets a user's second run see the credits the first one used", async () => {
    prisma.db.userBalance[0].credits = 15;
    schedule(); schedule();
    fetchMock.mockImplementation(async () => { prisma.db.userBalance[0].credits -= 10; return new Response(null); });
    await call(cron, SECRET);
    expect(triggered()).toEqual(["wf1"]);
  });

  it.each([
    ["answers 401", async () => new Response(null, { status: 401 })],
    ["is unreachable", async () => { throw new Error("ECONNREFUSED"); }],
  ])("does not report a workflow as run when the execute route %s", async (_, reply) => {
    schedule();
    fetchMock.mockImplementation(reply);
    expect(await runDue()).toEqual({ started: [], skipped: [], delayed: [], failed: ["wf1"] });
  });

  it("answers 202 without waiting for the runs", async () => {
    schedule();
    let finishRun = () => {};
    fetchMock.mockImplementation(() => new Promise((resolve) => { finishRun = () => resolve(new Response(null)); }));
    const response = await cron(new Request("https://app.test", { headers: { authorization: SECRET } }), undefined as any);
    expect(response.status).toBe(202);
    expect(await response.json()).toMatchObject({ workflowsScheduled: 1 });
    while (fetchMock.mock.calls.length === 0) await new Promise(setImmediate);
    finishRun();
    await Promise.all(mockBackground);
  });

  it("runs one user's workflows one at a time, oldest slot first", async () => {
    schedule({ nextRunAt: new Date(PAST.getTime() + 1000) });
    schedule();
    let running = 0;
    fetchMock.mockImplementation(async () => {
      expect(++running).toBe(1);
      await new Promise((resolve) => setTimeout(resolve, 5));
      running--;
      return new Response(null);
    });
    await call(cron, SECRET);
    expect(triggered()).toEqual(["wf2", "wf1"]);
  });

  it("keeps a run due, and its place in line, while the owner has too many active", async () => {
    const first = schedule({ nextRunAt: new Date(PAST.getTime() - 1000) });
    const second = schedule();
    fetchMock.mockImplementation(async () => new Response(null, { status: 429 }));
    expect(await runDue()).toEqual({ started: [], skipped: [], delayed: ["wf1"], failed: [] });
    expect([first.nextRunAt.getTime(), second.nextRunAt.getTime()]).toEqual([PAST.getTime() - 1000, PAST.getTime()]);
    fetchMock.mockImplementation(async () => new Response(null));
    expect((await runDue()).started).toEqual(["wf1", "wf2"]);
  });

  it("keeps a run due after a 401, but not after a failure that may have started it", async () => {
    const workflow = schedule();
    fetchMock.mockImplementation(async () => new Response(null, { status: 401 }));
    await runDue();
    expect(workflow.nextRunAt).toEqual(PAST);
    fetchMock.mockImplementation(async () => new Response(null, { status: 500 }));
    await runDue();
    expect(workflow.nextRunAt.getTime()).toBeGreaterThan(Date.now());
  });

  it("does not bring back a schedule the user changed while it was delayed", async () => {
    const workflow = schedule();
    const chosen = new Date(Date.now() + 3600_000);
    fetchMock.mockImplementation(async () => { workflow.nextRunAt = chosen; return new Response(null, { status: 429 }); });
    await runDue();
    expect(workflow.nextRunAt).toBe(chosen);
  });
});

describe("execute route", () => {
  it("creates a run for the owner with every planned step", async () => {
    const plan = [{ phase: 1, nodes: [launch()] }, { phase: 2, nodes: [node("html", TaskType.PAGE_TO_HTML)] }];
    schedule({ executionPlan: JSON.stringify(plan), definition: JSON.stringify({ nodes: [], edges: [edge("launch.Web page", "html.Web page")] }) });
    expect((await call(execute, SECRET, "?workflowId=wf1")).status).toBe(200);
    expect(prisma.db.workflowExecution).toEqual([expect.objectContaining({ userId: "alice", trigger: "CRON" })]);
    expect(prisma.db.executionPhase.map((p) => [p.number, p.userId])).toEqual([[1, "alice"], [2, "alice"]]);
    expect(ExecutionWorkflow).toHaveBeenCalledWith(prisma.db.workflowExecution[0].id);
  });

  it("answers 429 and creates nothing while the owner has two active runs", async () => {
    schedule({ executionPlan: JSON.stringify([{ phase: 1, nodes: [launch()] }]), definition: "{}" });
    for (const id of ["a", "b"]) prisma.db.workflowExecution.push({ id, userId: "alice", workflowId: "x", status: "RUNNING", createdAt: new Date() });
    expect((await call(execute, SECRET, "?workflowId=wf1")).status).toBe(429);
    expect(prisma.db.workflowExecution).toHaveLength(2);
    expect(ExecutionWorkflow).not.toHaveBeenCalled();
  });

  it("answers 400, 404 and 404 for a missing id, unknown id and a workflow unpublished meanwhile", async () => {
    schedule({ executionPlan: null });
    const statuses = [];
    for (const query of ["", "?workflowId=nope", "?workflowId=wf1"]) statuses.push((await call(execute, SECRET, query)).status);
    expect(statuses).toEqual([400, 404, 404]);
    expect(prisma.db.workflowExecution).toHaveLength(0);
  });
});

describe("parseWorkflowSchedule", () => {
  beforeEach(() => { jest.useFakeTimers({ now: new Date("2027-01-01T10:02:30Z") }); });
  afterEach(() => { jest.useRealTimers(); });
  const next = (expression: string, previous?: Date) => parseWorkflowSchedule(expression, previous).nextRunDate?.toISOString();

  it.each([
    ["*/5 * * * *", "2027-01-01T10:05:00.000Z"],
    ["0 9 * * 1", "2027-01-04T09:00:00.000Z"],
    ["5m", "2027-01-01T10:07:30.000Z"],
    ["60s", "2027-01-01T10:03:30.000Z"],
    ["2h", "2027-01-01T12:02:30.000Z"],
    ["1d", "2027-01-02T10:02:30.000Z"],
  ])("%s next runs at %s (UTC)", (expression, expected) => expect(next(expression)).toBe(expected));

  it.each(["", "5", "0m", "30s", "-5m", "5 minutes", "*/10 * * * * *", "61 * * * *", "0 0 31 2 *", "99999999999d", "hello"])(
    "rejects %p", (expression) => expect(parseWorkflowSchedule(expression)).toMatchObject({ isValid: false, nextRunDate: null })
  );

  it("keeps an interval on its grid and skips missed slots", () => {
    expect(next("5m", new Date("2027-01-01T10:00:00Z"))).toBe("2027-01-01T10:05:00.000Z");
    expect(next("5m", new Date("2027-01-01T07:00:00Z"))).toBe("2027-01-01T10:05:00.000Z");
  });
});

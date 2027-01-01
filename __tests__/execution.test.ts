import { prisma, session as user, RedirectError } from "./helpers/mocks";
import { edge, launch, node } from "./helpers/flow";
import { ExecutionWorkflow } from "@/lib/workflow/executionWorkflow";
import { failAbandonedExecutions, markExecutionFailed } from "@/lib/workflow/failExecution";
import { FlowToExecutionPlan } from "@/lib/workflow/executionPlan";
import { ExecutorRegistry } from "@/lib/workflow/executor/registry";
import { ConditionalLogicExecutor } from "@/lib/workflow/executor/ConditionalLogicExecutor";
import { settleRun } from "@/lib/workflow/runLifecycle";
import { GetWorkflowExecutionWithPhases } from "@/actions/workflows/getWorkflowExecutionWithPhase";
import { GetWorkflowsForUser } from "@/actions/workflows/getWorkflowsForUser";
import { DeleteWorkflow } from "@/actions/workflows/deleteWorkflow";
import { RunWorkflow } from "@/actions/workflows/runWorkflow";
import { symmetricEncrypt } from "@/lib/encryption";
import { AppNode } from "@/types/appNode";
import { TaskType } from "@/types/TaskType";
import { Edge } from "@xyflow/react";
import { WorkflowExecutionStatus } from "@/types/workflow";

jest.mock("@/lib/prisma", () => require("./helpers/mocks").prismaModule);
jest.mock("@clerk/nextjs/server", () => require("./helpers/mocks").clerkModule);
jest.mock("next/navigation", () => require("./helpers/mocks").navigationModule);
jest.mock("next/cache", () => ({ revalidatePath: () => {} }));
const background: Promise<unknown>[] = [];
jest.mock("@vercel/functions", () => ({ waitUntil: (p: Promise<unknown>) => background.push(p) }));
// Steps are replaced so no browser starts; the engine around them is real
jest.mock("@/lib/workflow/executor/registry", () => ({ ExecutorRegistry: {} }));

const registry = ExecutorRegistry as unknown as Record<string, jest.Mock>;
const closeBrowser = jest.fn(async () => {});

// launch (5) -> html (2) -> text (2) = 9 credits
const nodes = () => [
  launch(),
  node("html", TaskType.PAGE_TO_HTML),
  node("text", TaskType.EXTRACT_TEXT_FROM_ELEMENT, { Selector: "h1" }),
];
const edges = [edge("launch.Web page", "html.Web page"), edge("html.Html", "text.Html")];
const COST = 9;

const createRun = (flowNodes: AppNode[] = nodes(), flowEdges: Edge[] = edges, userId = "alice") => {
  const { executionPlan, error } = FlowToExecutionPlan(flowNodes, flowEdges);
  if (!executionPlan) throw new Error(`bad test flow: ${JSON.stringify(error)}`);
  const id = `run${prisma.db.workflowExecution.length + 1}`;
  prisma.db.workflowExecution.push({
    id, workflowId: "wf", userId, status: "PENDING", creditsConsumed: 0, createdAt: new Date(),
    definition: JSON.stringify({ nodes: flowNodes, edges: flowEdges }),
  });
  // Stored backwards: order must come from the plan, not from the database
  for (const phase of [...executionPlan].reverse())
    for (const n of phase.nodes)
      prisma.db.executionPhase.push({ id: `${id}-${n.id}`, workflowExecutionId: id, userId, number: phase.phase, node: JSON.stringify(n), name: n.id, status: "CREATED" });
  return id;
};
const run = (id: string) => prisma.db.workflowExecution.find((e) => e.id === id)!;
const phase = (id: string) => prisma.db.executionPhase.find((p) => p.id === id)!;
const credits = () => prisma.db.userBalance[0].credits;

beforeEach(() => {
  prisma.reset();
  background.length = 0;
  user.userId = "alice";
  prisma.db.userBalance.push({ userId: "alice", credits: 100 });
  prisma.db.workflow.push({ id: "wf", userId: "alice", status: "DRAFT", definition: "{}", executionPlan: null, lastRunId: null });
  registry.LAUNCH_BROWSER = jest.fn(async (env) => { env.setBrowser({ close: closeBrowser }); return true; });
  registry.PAGE_TO_HTML = jest.fn(async (env) => { env.setOutput("Html", "<h1>Hi</h1>"); return true; });
  registry.EXTRACT_TEXT_FROM_ELEMENT = jest.fn(async () => true);
  registry.CONDITIONAL_LOGIC = jest.fn(ConditionalLogicExecutor as any);
  registry.EXTRACT_DATA_WITH_AI = jest.fn(async () => true);
});

describe("running a workflow", () => {
  it("runs steps in order, hands outputs on, and charges what it reports", async () => {
    let received: unknown;
    registry.EXTRACT_TEXT_FROM_ELEMENT.mockImplementation(async (env) => { received = env.getInput("Html"); return true; });
    const id = createRun();
    await ExecutionWorkflow(id);
    expect(received).toBe("<h1>Hi</h1>");
    expect(run(id)).toMatchObject({ status: "COMPLETED", creditsConsumed: COST });
    expect(credits()).toBe(100 - COST);
    expect(closeBrowser).toHaveBeenCalled();
  });

  it.each([
    ["returns false", async () => false],
    ["throws", async () => { throw new Error("boom"); }],
  ])("stops at a step that %s, does not charge later steps, closes the browser", async (_, step) => {
    registry.PAGE_TO_HTML.mockImplementation(step);
    const id = createRun();
    await ExecutionWorkflow(id);
    expect(run(id)).toMatchObject({ status: "FAILED", creditsConsumed: 7 });
    expect(credits()).toBe(93);
    expect(registry.EXTRACT_TEXT_FROM_ELEMENT).not.toHaveBeenCalled();
    expect(phase(`${id}-html`).status).toBe("FAILED");
    expect(closeBrowser).toHaveBeenCalled();
  });

  it("runs and charges nothing when the balance cannot cover the whole run", async () => {
    prisma.db.userBalance[0].credits = COST - 1;
    const id = createRun();
    await ExecutionWorkflow(id);
    expect(registry.LAUNCH_BROWSER).not.toHaveBeenCalled();
    expect(credits()).toBe(COST - 1);
    expect(run(id).status).toBe("FAILED");
  });

  it("ends successfully and uncharged for later steps when a condition is false", async () => {
    const flow = [...nodes(), node("if", TaskType.CONDITIONAL_LOGIC, { Operator: "contains", "Value 2": "absent" })];
    const id = createRun(flow, [edges[0], edge("html.Html", "if.Value 1"), edge("if.Value", "text.Html")]);
    await ExecutionWorkflow(id);
    expect(run(id)).toMatchObject({ status: "COMPLETED", creditsConsumed: 9 }); // 5 + 2 + 2
    expect(registry.EXTRACT_TEXT_FROM_ELEMENT).not.toHaveBeenCalled();
    expect(credits()).toBe(91);
  });

  it("does not stay RUNNING when the database fails half way", async () => {
    const id = createRun();
    jest.spyOn(prisma.executionPhase, "update").mockRejectedValueOnce(new Error("db down"));
    await ExecutionWorkflow(id).catch(() => {});
    expect(run(id).status).toBe("FAILED");
  });
});

describe("concurrent runs", () => {
  it("never spend more than the balance", async () => {
    prisma.db.userBalance[0].credits = COST * 2;
    const ids = [createRun(), createRun(), createRun(), createRun()];
    await Promise.all(ids.map((id) => ExecutionWorkflow(id)));
    expect(credits()).toBeGreaterThanOrEqual(0);
    const spent = ids.reduce((sum, id) => sum + run(id).creditsConsumed, 0);
    expect(spent).toBe(COST * 2 - credits());
  });

  it("with credits for exactly one of two runs, complete one and do not charge the other", async () => {
    // 13 credits each: both could pay for their first step, neither for the rest
    const text = (id: string) => node(id, TaskType.EXTRACT_TEXT_FROM_ELEMENT, { Selector: id });
    const long = () => createRun(
      [...nodes(), text("h2"), text("h3")],
      [...edges, edge("html.Html", "h2.Html"), edge("html.Html", "h3.Html")]
    );
    prisma.db.userBalance[0].credits = 13;
    const ids = [long(), long()];
    await Promise.all(ids.map((id) => ExecutionWorkflow(id)));
    const results = ids.map((id) => [run(id).status, run(id).creditsConsumed]).sort();
    expect(results).toEqual([["COMPLETED", 13], ["FAILED", 0]]);
  });
});

describe("reserving and refunding", () => {
  // Stops inside the second step: 5 + 2 used, the third step's 2 not
  const untilSecondStep = async () => {
    const id = createRun();
    let resume = () => {};
    const reached = new Promise<void>((arrived) => {
      registry.PAGE_TO_HTML.mockImplementation(() => new Promise<boolean>((resolve) => { resume = () => resolve(true); arrived(); }));
    });
    const finished = ExecutionWorkflow(id);
    await reached;
    return { id, resume, finished };
  };

  it("holds the whole cost while running", async () => {
    const { resume, finished } = await untilSecondStep();
    expect(credits()).toBe(100 - COST);
    resume();
    await finished;
    expect(credits()).toBe(100 - COST);
  });

  it("refunds a killed run once, however often and by whomever it is ended", async () => {
    const { id, resume, finished } = await untilSecondStep();
    await Promise.all([markExecutionFailed(id), markExecutionFailed(id), settleRun(id, WorkflowExecutionStatus.COMPLETED)]);
    expect(credits()).toBe(93);
    expect(run(id).creditsConsumed).toBe(7);
    const ended = run(id).status;
    // The process was alive after all: it must neither go on nor refund again
    resume();
    await finished;
    expect(registry.EXTRACT_TEXT_FROM_ELEMENT).not.toHaveBeenCalled();
    expect([run(id).status, credits()]).toEqual([ended, 93]);
  });

  it("refunds nothing for a run that never reserved", async () => {
    await markExecutionFailed(createRun());
    expect(credits()).toBe(100);
  });

  it("does not run or charge the same run twice", async () => {
    const id = createRun();
    await Promise.all([ExecutionWorkflow(id), ExecutionWorkflow(id)]);
    await ExecutionWorkflow(id);
    expect(registry.LAUNCH_BROWSER).toHaveBeenCalledTimes(1);
    expect([run(id).status, credits()]).toEqual(["COMPLETED", 100 - COST]);
  });

  it("refunds an active run whose workflow is deleted", async () => {
    const { resume, finished } = await untilSecondStep();
    await DeleteWorkflow("wf");
    expect(credits()).toBe(93);
    resume();
    await finished;
  });
});

describe("what is stored of a step", () => {
  const stored = (id: string) => JSON.parse(phase(id).outputs);
  const logsOf = (id: string) => prisma.db.executionLog.filter((l) => l.executionPhaseId === id).map((l) => l.message);

  it("leaves out an output over 4 MB and says so, while the next step gets it whole", async () => {
    let received = "";
    registry.PAGE_TO_HTML.mockImplementation(async (env) => { env.setOutput("Html", "x".repeat(4_100_000)); env.setOutput("Title", "kept"); return true; });
    registry.EXTRACT_TEXT_FROM_ELEMENT.mockImplementation(async (env) => { received = env.getInput("Html"); return true; });
    const id = createRun();
    await ExecutionWorkflow(id);
    expect(run(id).status).toBe("COMPLETED");
    expect(received).toHaveLength(4_100_000);
    expect(stored(`${id}-html`)).toEqual({ Title: "kept" });
    expect(logsOf(`${id}-html`).join()).toMatch(/"Html" was not saved.*4\.1 MB/);
    expect(phase(`${id}-text`).inputs.length).toBeLessThan(1000);
  });

  it("keeps one step under the 4.5 MB a response may have", async () => {
    registry.PAGE_TO_HTML.mockImplementation(async (env) => {
      for (const name of ["Html", "B", "C"]) env.setOutput(name, "é".repeat(900_000));
      for (let i = 0; i < 1000; i++) env.log.info("y".repeat(5000));
      env.log.error("the reason");
      return true;
    });
    const id = createRun();
    await ExecutionWorkflow(id);
    const { inputs, outputs } = phase(`${id}-html`);
    expect(Buffer.byteLength(inputs + outputs + logsOf(`${id}-html`).join())).toBeLessThan(4_500_000);
    expect(Object.keys(stored(`${id}-html`))).toEqual(["Html", "B"]);
    expect(logsOf(`${id}-html`).join()).toContain("the reason");
  });
});

describe("credentials in a run", () => {
  const aiFlow = () => createRun(
    [...nodes(), node("ai", TaskType.EXTRACT_DATA_WITH_AI, { Credentials: "cred1", Prompt: "title" })],
    [...edges, edge("text.Extracted text", "ai.Content")]
  );
  const store = (userId: string) =>
    prisma.db.credential.push({ id: "cred1", userId, name: "key", type: "api_key", value: symmetricEncrypt(JSON.stringify({ apiKey: "sk-very-secret" })) });
  let received: string | undefined;
  beforeEach(() => {
    received = undefined;
    registry.EXTRACT_TEXT_FROM_ELEMENT.mockImplementation(async (env) => { env.setOutput("Extracted text", "Hi"); return true; });
    registry.EXTRACT_DATA_WITH_AI.mockImplementation(async (env) => { received = env.getInput("Credentials"); return true; });
  });

  it("reach the step but are never written to the run history", async () => {
    store("alice");
    await ExecutionWorkflow(aiFlow());
    expect(received).toContain("sk-very-secret");
    expect(JSON.stringify([prisma.db.executionPhase, prisma.db.executionLog])).not.toContain("sk-very-secret");
  });

  it("of another user are not usable, even with a known id", async () => {
    store("bob");
    await ExecutionWorkflow(aiFlow());
    expect(registry.EXTRACT_DATA_WITH_AI).toHaveBeenCalled();
    expect(received).toBeUndefined();
  });
});

describe("RunWorkflow", () => {
  const definition = () => JSON.stringify({ nodes: nodes(), edges });
  const start = (over = {}) => RunWorkflow({ workflowId: "wf", flowDefinition: definition(), stayInEditor: true, ...over });

  it("runs a draft and finishes in the background", async () => {
    const result = await start();
    await Promise.all(background);
    expect(run(result!.executionId!)).toMatchObject({ status: "COMPLETED", userId: "alice" });
  });

  it("refuses another user's workflow", async () => {
    user.userId = "bob";
    await expect(start()).rejects.toThrow();
    expect(prisma.db.workflowExecution).toHaveLength(0);
  });

  it("does not start a run the user cannot afford", async () => {
    prisma.db.userBalance[0].credits = 8;
    expect(await start()).toEqual({ error: expect.stringContaining("Not enough credits") });
    expect(prisma.db.workflowExecution).toHaveLength(0);
  });

  it("runs the published version, ignoring a flow sent by the browser", async () => {
    Object.assign(prisma.db.workflow[0], {
      status: "PUBLISHED", definition: definition(),
      executionPlan: JSON.stringify(FlowToExecutionPlan(nodes(), edges).executionPlan),
    });
    await start({ flowDefinition: JSON.stringify({ nodes: [launch("other")], edges: [] }) });
    await Promise.all(background);
    expect(prisma.db.executionPhase.map((p) => p.name)).toHaveLength(3);
  });

  it("allows two active runs at a time, even when many are requested together", async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    registry.LAUNCH_BROWSER.mockImplementation(async () => { await gate; return true; });
    const results = await Promise.all([start(), start(), start(), start(), start()]);
    expect(results.filter((r) => r && "executionId" in r)).toHaveLength(2);
    expect(results.filter((r) => r?.error?.includes("2 runs in progress"))).toHaveLength(3);
    release();
    await Promise.all(background);
    expect(await start()).toHaveProperty("executionId");
    await Promise.all(background);
  });

  it("is not blocked by another user's runs or by dead ones", async () => {
    const old = new Date(Date.now() - 3 * 3600_000);
    createRun(undefined, undefined, "bob"); createRun(undefined, undefined, "bob");
    for (const id of [createRun(), createRun()]) Object.assign(run(id), { status: "RUNNING", createdAt: old });
    expect(await start()).toHaveProperty("executionId");
    await Promise.all(background);
  });

  it("refuses an oversized flow", async () => {
    await expect(start({ flowDefinition: JSON.stringify({ nodes: Array.from({ length: 101 }, (_, i) => launch(`n${i}`)), edges: [] }) })).rejects.toThrow();
    expect(prisma.db.workflowExecution).toHaveLength(0);
  });

  it("opens the run page when started from the list", async () => {
    await expect(start({ stayInEditor: false })).rejects.toBeInstanceOf(RedirectError);
    await Promise.all(background);
  });
});

describe("failAbandonedExecutions", () => {
  it("fails runs whose process died, keeps long runs that still make progress", async () => {
    const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000);
    const [dead, alive] = [createRun(), createRun()];
    for (const id of [dead, alive]) Object.assign(run(id), { status: "RUNNING", createdAt: hoursAgo(5) });
    Object.assign(phase(`${dead}-launch`), { status: "RUNNING", startedAt: hoursAgo(5) });
    Object.assign(phase(`${alive}-html`), { status: "RUNNING", startedAt: hoursAgo(0.1) });
    await failAbandonedExecutions();
    expect([run(dead).status, run(alive).status]).toEqual(["FAILED", "RUNNING"]);
  });

  it("on Vercel, where a run cannot outlive its 5 minutes, needs only 6", async () => {
    const env = jest.replaceProperty(process, "env", { ...process.env, VERCEL: "1" });
    const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);
    const [dead, alive] = [createRun(), createRun()];
    Object.assign(run(dead), { status: "RUNNING", createdAt: minutesAgo(7), creditsConsumed: COST });
    Object.assign(phase(`${dead}-launch`), { status: "RUNNING", startedAt: minutesAgo(3), creditsConsumed: 5 });
    Object.assign(run(alive), { status: "RUNNING", createdAt: minutesAgo(4) });
    await failAbandonedExecutions();
    env.restore();
    expect([run(dead).status, run(alive).status]).toEqual(["FAILED", "RUNNING"]);
    expect(credits()).toBe(104);
  });
});

describe("what the pages load", () => {
  it("polls a run without inputs, outputs or typed values, and ends a dead one", async () => {
    const id = createRun();
    await ExecutionWorkflow(id);
    const text = JSON.stringify(await GetWorkflowExecutionWithPhases(id));
    for (const secret of ["example.com", "<h1>", "definition", "Selector"]) expect(text).not.toContain(secret);
    expect(text).toContain("LAUNCH_BROWSER");

    const dead = createRun();
    Object.assign(run(dead), { status: "RUNNING", createdAt: new Date(Date.now() - 3 * 3600_000) });
    expect((await GetWorkflowExecutionWithPhases(dead))?.status).toBe("FAILED");
  });

  it("marks a schedule as paused exactly while credits are short", async () => {
    Object.assign(prisma.db.workflow[0], { status: "PUBLISHED", cron: "5m", creditsCost: 101 });
    expect((await GetWorkflowsForUser())[0].scheduleLacksCredits).toBe(true);
    prisma.db.userBalance[0].credits = 101;
    expect((await GetWorkflowsForUser())[0].scheduleLacksCredits).toBe(false);
    Object.assign(prisma.db.workflow[0], { cron: null, creditsCost: 500 });
    expect((await GetWorkflowsForUser())[0].scheduleLacksCredits).toBe(false);
  });
});

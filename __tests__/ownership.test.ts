import { prisma, session as user } from "./helpers/mocks";
import { launch } from "./helpers/flow";
import { stripe } from "@/lib/stripe/stripe";
import { CreateWorkFlow } from "@/actions/workflows/createWorkflow";
import { UpdateWorkflow } from "@/actions/workflows/updateWorkflow";
import { UpdateWorkflowCron } from "@/actions/workflows/updateWorkflowCron";
import { RemoveWorkflowSchedule } from "@/actions/workflows/removeWorkflowSchedule";
import { PublishWorkflow } from "@/actions/workflows/PublishWorkflow";
import { UnpublishWorkflow } from "@/actions/workflows/UnpublishWorkflow";
import { DeleteWorkflow } from "@/actions/workflows/deleteWorkflow";
import { DuplicateWorkflow } from "@/actions/workflows/duplicateWorkflow";
import { checkWorkflowRunEligibility } from "@/actions/workflows/checkWorkflowRunEligibility";
import { GetWorkflowsForUser } from "@/actions/workflows/getWorkflowsForUser";
import { GetWorkflowExecutions } from "@/actions/workflows/getWorkflowExecutions";
import { GetWorkflowExecutionWithPhases } from "@/actions/workflows/getWorkflowExecutionWithPhase";
import { GetWorkflowPhaseDetails } from "@/actions/workflows/getWorkflowPhaseDetails";
import { CreateCredential } from "@/actions/credentials/createCredential";
import { DeleteCredential } from "@/actions/credentials/deleteCredential";
import { GetCredentialsForUser } from "@/actions/credentials/getCredentialsForUser";
import { GetUserPurchaseHistory } from "@/actions/billing/getUserPurchaseHistory";
import { GetStatsCardsValues } from "@/actions/analytics/getStatsCardsValues";
import { GetWorkflowExecutionsStats } from "@/actions/analytics/getWorkflowExecutionsStats";
import { GetCreditUsageInPeriod } from "@/actions/analytics/getCreditUsageInPeriod";
import { DownloadInvoice } from "@/app/(dashboard)/billing/downloadInvoice";

jest.mock("@/lib/prisma", () => require("./helpers/mocks").prismaModule);
jest.mock("@clerk/nextjs/server", () => require("./helpers/mocks").clerkModule);
jest.mock("next/navigation", () => require("./helpers/mocks").navigationModule);
jest.mock("next/cache", () => ({ revalidatePath: () => {} }));

const flowDefinition = JSON.stringify({ nodes: [launch()], edges: [] });
const period = { year: 2026, month: 11 };
const inPeriod = new Date(2026, 11, 15);

// Everything here belongs to bob
beforeEach(() => {
  prisma.reset();
  prisma.db.workflow.push(
    { id: "draft", userId: "bob", name: "bob draft", status: "DRAFT", definition: flowDefinition, cron: "5m", nextRunAt: inPeriod },
    { id: "live", userId: "bob", name: "bob live", status: "PUBLISHED", definition: flowDefinition, cron: "5m", nextRunAt: inPeriod, creditsCost: 5 }
  );
  prisma.db.workflowExecution.push({ id: "run", workflowId: "live", userId: "bob", status: "COMPLETED", creditsConsumed: 5, startedAt: inPeriod, createdAt: inPeriod });
  prisma.db.executionPhase.push({ id: "phase", workflowExecutionId: "run", userId: "bob", number: 1, node: JSON.stringify(launch()), status: "COMPLETED", outputs: "secret", creditsConsumed: 5, startedAt: inPeriod });
  prisma.db.credential.push({ id: "cred", userId: "bob", name: "gmail", type: "custom", value: "encrypted" });
  prisma.db.userPurchase.push({ id: "purchase", userId: "bob", stripeId: "cs_bob", date: inPeriod });
});

const writes: [string, () => Promise<unknown>][] = [
  ["UpdateWorkflow", () => UpdateWorkflow({ id: "draft", definition: flowDefinition })],
  ["UpdateWorkflowCron", () => UpdateWorkflowCron({ id: "live", cron: "1h" })],
  ["RemoveWorkflowSchedule", () => RemoveWorkflowSchedule("live")],
  ["PublishWorkflow", () => PublishWorkflow({ id: "draft", flowDefinition })],
  ["UnpublishWorkflow", () => UnpublishWorkflow("live")],
  ["DeleteWorkflow", () => DeleteWorkflow("draft")],
  ["DuplicateWorkflow", () => DuplicateWorkflow({ workflowId: "draft", name: "stolen" })],
  ["DeleteCredential", () => DeleteCredential("gmail")],
  ["checkWorkflowRunEligibility", () => checkWorkflowRunEligibility("live")],
  ["DownloadInvoice", () => DownloadInvoice("purchase")],
];
const reads: [string, () => Promise<unknown>, unknown][] = [
  ["GetWorkflowsForUser", () => GetWorkflowsForUser(), []],
  ["GetWorkflowExecutions", () => GetWorkflowExecutions("live"), []],
  ["GetWorkflowExecutionWithPhases", () => GetWorkflowExecutionWithPhases("run"), null],
  ["GetWorkflowPhaseDetails", () => GetWorkflowPhaseDetails("phase"), null],
  ["GetCredentialsForUser", () => GetCredentialsForUser(), []],
  ["GetUserPurchaseHistory", () => GetUserPurchaseHistory(), []],
  ["GetStatsCardsValues", () => GetStatsCardsValues(period), { workflowExecutions: 0, creditsConsumed: 0, phasesExecutions: 0 }],
];
const sum = (days: { success: number; failed: number }[]) => days.reduce((n, d) => n + d.success + d.failed, 0);

describe("another signed-in user", () => {
  beforeEach(() => { user.userId = "mallory"; });

  it.each(writes)("cannot use %s on rows they do not own", async (_, action) => {
    const retrieve = jest.spyOn(stripe.checkout.sessions, "retrieve");
    const before = structuredClone(prisma.db);
    await expect(action()).rejects.toThrow();
    expect(prisma.db).toEqual(before);
    expect(retrieve).not.toHaveBeenCalled();
  });

  it.each(reads)("gets nothing from %s", async (_, action, empty) => {
    expect(await action()).toEqual(empty);
  });

  it("sees none of it in the charts", async () => {
    expect(sum(await GetWorkflowExecutionsStats(period))).toBe(0);
    expect(sum(await GetCreditUsageInPeriod(period))).toBe(0);
  });
});

describe("a signed-out visitor", () => {
  beforeEach(() => { user.userId = null; });
  it.each([...writes, ...reads.map(([name, action]) => [name, action] as [string, () => Promise<unknown>])])(
    "cannot call %s", async (_, action) => {
      const before = structuredClone(prisma.db);
      await expect(action()).rejects.toThrow();
      expect(prisma.db).toEqual(before);
    }
  );
});

// Guards the tests above against passing because an action is simply broken
describe("the owner", () => {
  beforeEach(() => { user.userId = "bob"; });
  it.each(writes)("can use %s", async (_, action) => {
    jest.spyOn(stripe.checkout.sessions, "retrieve").mockResolvedValue({ invoice: null } as any);
    await expect(action()).resolves.not.toThrow();
  });
  it("cannot save an oversized or malformed draft", async () => {
    for (const definition of ["{}", JSON.stringify({ nodes: [], edges: [], x: "x".repeat(300_000) })])
      await expect(UpdateWorkflow({ id: "draft", definition })).rejects.toThrow();
    expect(prisma.db.workflow.find((w) => w.id === "draft")!.definition).toBe(flowDefinition);
  });
  it("can read their own data", async () => {
    for (const [, action, empty] of reads) expect(await action()).not.toEqual(empty);
    expect(sum(await GetWorkflowExecutionsStats(period))).toBe(1);
    expect(sum(await GetCreditUsageInPeriod(period))).toBe(5);
  });
  it("never receives a credential's stored value in the list", async () => {
    expect(JSON.stringify(await GetCredentialsForUser())).not.toContain("encrypted");
  });
});

describe("creating", () => {
  beforeEach(() => { user.userId = "mallory"; });
  it("a workflow ignores an owner, status or cost sent by the browser", async () => {
    await CreateWorkFlow({ name: "mine", userId: "bob", status: "PUBLISHED", creditsCost: -50 } as any).catch(() => {}); // redirects
    expect(prisma.db.workflow.at(-1)).toMatchObject({ name: "mine", userId: "mallory", status: "DRAFT", creditsCost: 0 });
  });
  it("more than 50 workflows is refused, also when requests arrive together", async () => {
    for (let i = 0; i < 48; i++) prisma.db.workflow.push({ id: `m${i}`, userId: "mallory", name: `m${i}`, status: "DRAFT", definition: flowDefinition });
    const results = await Promise.all(["a", "b", "c", "d"].map((name) => DuplicateWorkflow({ workflowId: "m0", name })));
    expect(results.filter((r) => r?.error?.includes("up to 50 workflows"))).toHaveLength(2);
    expect(await CreateWorkFlow({ name: "e" })).toEqual({ error: expect.stringContaining("up to 50 workflows") });
    expect(prisma.db.workflow.filter((w) => w.userId === "mallory")).toHaveLength(50);
  });
  it("two workflows with one name at the same time keeps one", async () => {
    await Promise.allSettled([CreateWorkFlow({ name: "same" }), CreateWorkFlow({ name: "same" })]);
    expect(prisma.db.workflow.filter((w) => w.name === "same")).toHaveLength(1);
  });
  it("a credential stores it encrypted, for the signed-in user", async () => {
    await CreateCredential({ name: "k", userId: "bob", credentialData: { type: "custom", data: { value: "plain-secret" } } } as any);
    const row = prisma.db.credential.at(-1)!;
    expect(row).toMatchObject({ name: "k", userId: "mallory" });
    expect(row.value).not.toContain("plain-secret");
  });
});

describe("publishing", () => {
  beforeEach(() => { user.userId = "bob"; });
  it("works out the cost and moves a stale schedule into the future", async () => {
    await PublishWorkflow({ id: "draft", flowDefinition });
    const row = prisma.db.workflow.find((w) => w.id === "draft")!;
    expect(row).toMatchObject({ status: "PUBLISHED", creditsCost: 5 });
    expect(row.nextRunAt.getTime()).toBeGreaterThan(Date.now());
  });
  it("refuses a flow that cannot run, and edits to a live workflow", async () => {
    await expect(PublishWorkflow({ id: "draft", flowDefinition: '{"nodes":[],"edges":[]}' })).rejects.toThrow();
    await expect(UpdateWorkflow({ id: "live", definition: flowDefinition })).rejects.toThrow();
  });
});

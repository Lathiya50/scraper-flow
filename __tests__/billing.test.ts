import Stripe from "stripe";
import { prisma, session as user } from "./helpers/mocks";
import { stripe } from "@/lib/stripe/stripe";
import { POST } from "@/app/api/webhooks/stripe/route";
import { ConfirmCheckout } from "@/actions/billing/confirmCheckout";
import { PurchaseCredits } from "@/actions/billing/purchaseCredits";
import { PackId } from "@/types/billing";

jest.mock("@/lib/prisma", () => require("./helpers/mocks").prismaModule);
jest.mock("@clerk/nextjs/server", () => require("./helpers/mocks").clerkModule);
let mockRequestHeaders = new Headers();
jest.mock("next/headers", () => ({ headers: () => mockRequestHeaders }));

const checkout = (over: Record<string, unknown> = {}) =>
  ({
    id: "cs_test_1",
    object: "checkout.session",
    status: "complete",
    payment_status: "paid",
    amount_total: 999,
    currency: "usd",
    metadata: { userId: "alice", packId: PackId.SMALL },
    ...over,
  }) as unknown as Stripe.Checkout.Session;

// Signed and verified by the real Stripe library
const webhook = (
  object: unknown,
  { type = "checkout.session.completed", secret = "whsec_fake", tamper = (s: string) => s } = {}
) => {
  const payload = JSON.stringify({ id: "evt_1", object: "event", type, data: { object } });
  mockRequestHeaders = new Headers({
    "stripe-signature": stripe.webhooks.generateTestHeaderString({ payload, secret }),
  });
  const body = tamper(payload);
  return POST(new Request("https://app.test/api/webhooks/stripe", { method: "POST", body }), undefined as any);
};

const stripeReturns = (value: Stripe.Checkout.Session | Error) =>
  jest.spyOn(stripe.checkout.sessions, "retrieve").mockImplementation((async () => {
    if (value instanceof Error) throw value;
    return value;
  }) as any);

const credits = (userId = "alice") => prisma.db.userBalance.find((b) => b.userId === userId)?.credits;

beforeEach(() => {
  prisma.reset();
  prisma.db.userBalance.push({ userId: "alice", credits: 100 });
  user.userId = "alice";
});

describe("Stripe webhook", () => {
  it("adds the pack's credits and records the purchase", async () => {
    expect((await webhook(checkout())).status).toBe(200);
    expect(credits()).toBe(1100);
    expect(prisma.db.userPurchase).toEqual([
      expect.objectContaining({ userId: "alice", stripeId: "cs_test_1", amount: 999, currency: "usd" }),
    ]);
  });

  it.each([
    ["signed with another secret", { secret: "whsec_attacker" }],
    ["changed after signing", { tamper: (s: string) => s.replace("SMALL", "LARGE") }],
  ])("refuses an event %s", async (_, options) => {
    expect((await webhook(checkout(), options)).status).toBe(400);
    expect(credits()).toBe(100);
  });

  it("refuses an event without a signature", async () => {
    mockRequestHeaders = new Headers();
    const request = new Request("https://app.test", { method: "POST", body: JSON.stringify({ type: "checkout.session.completed", data: { object: checkout() } }) });
    expect((await POST(request, undefined as any)).status).toBe(400);
    expect(credits()).toBe(100);
  });

  it("credits an asynchronous payment only once the money arrives", async () => {
    await webhook(checkout({ payment_status: "unpaid" }));
    expect(credits()).toBe(100);
    await webhook(checkout(), { type: "checkout.session.async_payment_succeeded" });
    expect(credits()).toBe(1100);
  });

  it("acknowledges checkouts of other products without crediting anyone", async () => {
    expect((await webhook(checkout({ metadata: {} }))).status).toBe(200);
    expect(prisma.db.userPurchase).toHaveLength(0);
  });

  it("asks Stripe to retry when the database fails, and the retry credits once", async () => {
    const create = jest.spyOn(prisma.userPurchase, "create").mockRejectedValueOnce(new Error("db down"));
    expect((await webhook(checkout())).status).toBeGreaterThanOrEqual(400);
    expect(credits()).toBe(100);
    create.mockRestore();
    expect((await webhook(checkout())).status).toBe(200);
    expect(credits()).toBe(1100);
  });
});

describe("credits are granted exactly once", () => {
  it("when the webhook and the billing page fire together, repeatedly", async () => {
    stripeReturns(checkout());
    // Same timestamp and body, so the shared signature header fits every call
    await Promise.all([
      webhook(checkout()), ConfirmCheckout("cs_test_1"), webhook(checkout()), ConfirmCheckout("cs_test_1"),
    ]);
    await webhook(checkout());
    await ConfirmCheckout("cs_test_1");
    expect(credits()).toBe(1100);
    expect(prisma.db.userPurchase).toHaveLength(1);
  });

  it("but two different purchases both count", async () => {
    await webhook(checkout());
    await webhook(checkout({ id: "cs_test_2" }));
    expect(credits()).toBe(2100);
  });
});

describe("ConfirmCheckout", () => {
  it("credits a paid session and reports the amount", async () => {
    stripeReturns(checkout());
    expect(await ConfirmCheckout("cs_test_1")).toEqual({ status: "credited", credits: 1000 });
    expect(credits()).toBe(1100);
  });

  it.each([
    ["another user's session", { metadata: { userId: "bob", packId: PackId.SMALL } }, "not_found"],
    ["an expired session", { status: "expired", payment_status: "unpaid" }, "not_found"],
    ["an open session", { status: "open", payment_status: "unpaid" }, "unconfirmed"],
    ["an unpaid session", { payment_status: "unpaid" }, "pending"],
    ["an unknown pack", { metadata: { userId: "alice", packId: "FREE_MONEY" } }, "not_found"],
  ])("grants nothing for %s", async (_, over, status) => {
    stripeReturns(checkout(over));
    expect(await ConfirmCheckout("cs_test_1")).toEqual({ status });
    expect(credits()).toBe(100);
    expect(prisma.db.userPurchase).toHaveLength(0);
  });

  it("does not send malformed ids to Stripe", async () => {
    const retrieve = stripeReturns(checkout());
    for (const id of ["../customers", "cs_test_1/line_items", "", { id: "cs_test_1" }]) {
      expect(await ConfirmCheckout(id as string)).toEqual({ status: "not_found" });
    }
    expect(retrieve).not.toHaveBeenCalled();
  });

  it("tells a missing session apart from Stripe being unreachable", async () => {
    stripeReturns(new Stripe.errors.StripeInvalidRequestError({ type: "invalid_request_error", code: "resource_missing", message: "none" } as any));
    expect(await ConfirmCheckout("cs_test_1")).toEqual({ status: "not_found" });
    stripeReturns(new Error("timeout"));
    expect(await ConfirmCheckout("cs_test_1")).toEqual({ status: "unconfirmed" });
  });

  it("requires a signed-in user", async () => {
    user.userId = null;
    await expect(ConfirmCheckout("cs_test_1")).rejects.toThrow();
  });
});

describe("PurchaseCredits", () => {
  it("ties the checkout to the signed-in user, pack and configured price", async () => {
    const create = jest.spyOn(stripe.checkout.sessions, "create").mockResolvedValue({ url: "https://stripe.test/pay" } as any);
    expect(await PurchaseCredits(PackId.MEDIUM)).toBe("https://stripe.test/pay");
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      metadata: { userId: "alice", packId: PackId.MEDIUM },
      line_items: [{ price: "price_medium", quantity: 1 }],
    }));
  });

  it("refuses unknown packs and signed-out users", async () => {
    const create = jest.spyOn(stripe.checkout.sessions, "create");
    await expect(PurchaseCredits("HUGE" as PackId)).rejects.toThrow();
    user.userId = null;
    await expect(PurchaseCredits(PackId.SMALL)).rejects.toThrow();
    expect(create).not.toHaveBeenCalled();
  });
});

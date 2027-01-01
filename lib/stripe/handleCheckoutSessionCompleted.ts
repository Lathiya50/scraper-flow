import "server-only";
import Stripe from "stripe";
import { getCreditsPack, PackId } from "@/types/billing";
import prisma from "@/lib/prisma";

export async function HandleCheckoutSessionCompleted(
  event: Stripe.Checkout.Session
) {
  console.log("Handling checkout session completed event");
  // A checkout this app didn't create (Payment Link, another product on the
  // same Stripe account) has no userId/packId. Ignore it: throwing would make
  // the webhook return 400 and Stripe would retry it for days.
  const userId = event.metadata?.userId;
  const packId = event.metadata?.packId;
  const purchasePack = packId ? getCreditsPack(packId as PackId) : undefined;
  if (!userId || !purchasePack) {
    console.warn(
      `Checkout session ${event.id} is not a ScraperFlow credit purchase, ignoring`
    );
    return;
  }
  // Async payment methods fire checkout.session.completed while still
  // "unpaid"; credits are granted on checkout.session.async_payment_succeeded.
  // "no_payment_required" (100% coupon, zero total) is credited right away.
  if (event.payment_status === "unpaid") {
    console.log(
      `Checkout session ${event.id} not paid yet (${event.payment_status}), skipping`
    );
    return;
  }

  // Only credit a given checkout session once: Stripe retries webhooks, and the
  // billing page confirms the same session. The lock (released when the
  // transaction ends) makes concurrent calls for one session take turns, so the
  // later one sees the purchase. Serializable isolation would reject them
  // instead, along with purchases that overlap a workflow spending credits.
  const credited = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${event.id}, 0))`;
    const existing = await tx.userPurchase.findFirst({
      where: { stripeId: event.id },
      select: { id: true },
    });
    if (existing) {
      return false;
    }
    await tx.userBalance.upsert({
      where: { userId },
      create: {
        userId,
        credits: purchasePack.credits,
      },
      update: {
        credits: {
          increment: purchasePack.credits,
        },
      },
    });

    await tx.userPurchase.create({
      data: {
        userId,
        stripeId: event.id,
        description: `${purchasePack.name} - ${purchasePack.credits} credits`,
        amount: event.amount_total ?? 0,
        currency: event.currency ?? "usd",
      },
    });
    return true;
  });
  if (!credited) {
    console.log(`Checkout session ${event.id} already processed, skipping`);
    return;
  }
  console.log("Checkout session completed event handled successfully");
}

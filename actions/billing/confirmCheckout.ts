"use server";

import { HandleCheckoutSessionCompleted } from "@/lib/stripe/handleCheckoutSessionCompleted";
import { stripe } from "@/lib/stripe/stripe";
import { getCreditsPack, PackId } from "@/types/billing";
import { auth } from "@clerk/nextjs/server";
import Stripe from "stripe";

export type ConfirmCheckoutResult =
  | { status: "credited"; credits: number }
  // Stripe is still waiting for the money
  | { status: "pending" }
  // Could not tell, worth asking again
  | { status: "unconfirmed" }
  | { status: "not_found" };

// Called when Stripe sends the user back to the billing page. Adds the credits
// right away instead of depending only on the webhook; whichever comes second
// finds the session already processed and does nothing.
export async function ConfirmCheckout(
  sessionId: string
): Promise<ConfirmCheckoutResult> {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("unauthorized");
  }
  if (typeof sessionId !== "string" || !/^cs_\w+$/.test(sessionId)) {
    return { status: "not_found" };
  }
  try {
    // The id comes from the URL: trust only what Stripe says about it
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const pack = getCreditsPack(session.metadata?.packId as PackId);
    // An expired session was never paid and never will be
    if (
      session.metadata?.userId !== userId ||
      !pack ||
      session.status === "expired"
    ) {
      return { status: "not_found" };
    }
    if (session.status !== "complete") {
      return { status: "unconfirmed" };
    }
    if (session.payment_status === "unpaid") {
      return { status: "pending" };
    }
    await HandleCheckoutSessionCompleted(session);
    return { status: "credited", credits: pack.credits };
  } catch (error) {
    if (
      error instanceof Stripe.errors.StripeError &&
      error.code === "resource_missing"
    ) {
      return { status: "not_found" };
    }
    console.error("Failed to confirm checkout", error);
    return { status: "unconfirmed" };
  }
}

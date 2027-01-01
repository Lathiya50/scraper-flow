"use server";

import { getAppUrl } from "@/lib/helper/appUrl";
import { stripe } from "@/lib/stripe/stripe";
import { getCreditsPack, PackId } from "@/types/billing";
import { auth } from "@clerk/nextjs/server";

// Returns the address of the Stripe checkout page for the client to open
export const PurchaseCredits = async (packId: PackId) => {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("unauthorized");
  }
  const selectedPack = getCreditsPack(packId);
  if (!selectedPack) {
    throw new Error("Invalid pack ");
  }
  const priceId = selectedPack.priceId;
  if (!priceId) {
    throw new Error("Price is not configured for this pack");
  }
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    invoice_creation: {
      enabled: true,
    },
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    metadata: {
      userId,
      packId,
    },
    // Stripe fills in the id; the billing page uses it to confirm the payment
    success_url: getAppUrl("billing?session_id={CHECKOUT_SESSION_ID}"),
    cancel_url: getAppUrl("billing?checkout=cancelled"),
  });

  if (!session.url) {
    throw new Error("Cannot create stripe session");
  }

  return session.url;
};

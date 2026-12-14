"use server";

import { ensureUserBalance } from "@/lib/billing/userBalance";
import { auth } from "@clerk/nextjs/server";

export async function GetAvailableCredits() {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("User not found");
  }
  // Creates the free starting balance if the user never went through /setup,
  // instead of returning -1 and leaving them unable to run anything.
  const balance = await ensureUserBalance(userId);
  return balance.credits;
}

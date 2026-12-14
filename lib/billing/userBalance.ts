import "server-only";
import prisma from "@/lib/prisma";

/** Free credits every new user starts with. */
export const INITIAL_FREE_CREDITS = 100;

/**
 * Returns the user's balance row, creating it with the free starting credits if
 * missing. /setup can be skipped, so balance reads go through here.
 */
export async function ensureUserBalance(userId: string) {
  return prisma.userBalance.upsert({
    where: { userId },
    create: { userId, credits: INITIAL_FREE_CREDITS },
    update: {},
  });
}

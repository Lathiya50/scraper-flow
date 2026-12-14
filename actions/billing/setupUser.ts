import { ensureUserBalance } from "@/lib/billing/userBalance";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

// Called by app/setup/page.tsx, where Clerk sends users right after sign-up
// (signUpForceRedirectUrl on ClerkProvider in components/providers/ClerkShell.tsx).
export async function SetupUser() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  await ensureUserBalance(userId);

  redirect("/home");
}

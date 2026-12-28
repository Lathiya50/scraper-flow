import type { Metadata } from "next";
import { INITIAL_FREE_CREDITS } from "@/lib/billing/userBalance";
import { ClerkLoaded, ClerkLoading, SignUp } from "@clerk/nextjs";
import AuthCardSkeleton from "../../_components/AuthCardSkeleton";

export const metadata: Metadata = {
  title: "Sign up",
  description: `Create a free ScraperFlow account with ${INITIAL_FREE_CREDITS} credits and build your first visual web scraping workflow.`,
  alternates: { canonical: "/sign-up" },
  // Thin, script-rendered form pages: keep them out of search results
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <>
      <ClerkLoading>
        {/* Sign-up card is a little taller than sign-in */}
        <AuthCardSkeleton className="h-[520px]" />
      </ClerkLoading>
      <ClerkLoaded>
        <SignUp />
        <p className="mt-4 text-center font-mono text-xs tabular-nums text-muted-foreground">
          {INITIAL_FREE_CREDITS} free credits · no card needed
        </p>
      </ClerkLoaded>
    </>
  );
}

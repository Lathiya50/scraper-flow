import type { Metadata } from "next";
import { ClerkLoaded, ClerkLoading, SignIn } from "@clerk/nextjs";
import AuthCardSkeleton from "../../_components/AuthCardSkeleton";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to ScraperFlow to build, schedule and run your web scraping workflows.",
  alternates: { canonical: "/sign-in" },
  // Thin, script-rendered form pages: keep them out of search results
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <>
      <ClerkLoading>
        <AuthCardSkeleton />
      </ClerkLoading>
      <ClerkLoaded>
        <SignIn />
      </ClerkLoaded>
    </>
  );
}

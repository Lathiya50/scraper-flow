import type { Metadata } from "next";
import { SearchXIcon } from "lucide-react";
import Link from "next/link";
import React from "react";
import { buttonVariants } from "@/components/ui/button";

// Own title instead of the homepage's; never indexed
export const metadata: Metadata = {
  title: "Page not found",
  description: "This page does not exist or needs you to sign in.",
  robots: { index: false, follow: true },
};

// Same layout as app/workflow/not-found.tsx
function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <SearchXIcon
        size={24}
        strokeWidth={1.5}
        className="text-muted-foreground"
        aria-hidden
      />
      <div className="flex flex-col gap-1">
        <h1 className="text-base font-semibold">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          This page doesn&apos;t exist or has moved
        </p>
      </div>
      <Link href="/home" className={buttonVariants({ size: "sm", className: "coarse:h-10" })}>
        Back to home
      </Link>
    </main>
  );
}
export default NotFoundPage;

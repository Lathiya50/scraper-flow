import type { Metadata } from "next";
import Logo from "@/components/Logo";
import { ThemeModeToggle } from "@/components/ThemeModeToggle";
import React from "react";
import { ClerkShell } from "@/components/providers/ClerkShell";
import { LocalCronRunner } from "@/components/LocalCronRunner";

// Signed-in app pages: never index (crawlers also get 404 from the auth guard)
export const metadata: Metadata = { robots: { index: false, follow: false } };


function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkShell>
      {/* Dev-only scheduler; needs Clerk's useAuth, so it sits inside ClerkShell */}
      <LocalCronRunner />
      <div className="flex flex-col w-full h-screen bg-background">
        {children}
        <footer className="flex h-11 shrink-0 items-center justify-between border-t bg-sidebar px-3">
          <Logo iconSize={12} fontSize="text-sm" />
          <ThemeModeToggle />
        </footer>
      </div>
    </ClerkShell>
  );
}

export default Layout;

import type { Metadata } from "next";
import React from "react";
import DesktopSidebar from "@/components/Sidebar";
import BreadcrumbHeader from "@/components/BreadcrumbHeader";
import { ThemeModeToggle } from "@/components/ThemeModeToggle";
import { SignedIn } from "@clerk/nextjs";
import { HeaderUserButton } from "@/components/HeaderUserButton";
import { ClerkShell } from "@/components/providers/ClerkShell";
import { LocalCronRunner } from "@/components/LocalCronRunner";

// Signed-in app pages: never index (crawlers also get 404 from the auth guard)
export const metadata: Metadata = { robots: { index: false, follow: false } };

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkShell>
      {/* Dev-only scheduler; needs Clerk's useAuth, so it sits inside ClerkShell */}
      <LocalCronRunner />
      <div className="flex h-dvh">
        <DesktopSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-2 border-b px-4 md:px-8">
            <BreadcrumbHeader />
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <ThemeModeToggle />
              <SignedIn>
                <HeaderUserButton />
              </SignedIn>
            </div>
          </header>
          <main className="relative flex-1 overflow-auto">
            <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8">
              {children}
            </div>
          </main>
        </div>
      </div>
    </ClerkShell>
  );
}

export default Layout;

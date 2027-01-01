import React from "react";
import Logo from "@/components/Logo";
import { ThemeModeToggle } from "@/components/ThemeModeToggle";
import { ClerkShell } from "@/components/providers/ClerkShell";
import { CanvasBackdrop, ScheduleRail, canvasDots } from "./_components/CanvasBackdrop";

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkShell>
      <div className="relative flex min-h-dvh flex-col overflow-hidden bg-background" style={canvasDots}>
        <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
          <Logo fontSize="text-lg" iconSize={18} href="/sign-in" />
          <ThemeModeToggle />
        </header>
        <CanvasBackdrop />
        <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-6 xl:pb-16">
          <ScheduleRail />
          {children}
        </main>
      </div>
    </ClerkShell>
  );
}

export default Layout;

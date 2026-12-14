import Link from "next/link";
import React from "react";
import { ArrowLeft } from "lucide-react";
import Logo from "@/components/Logo";
import { ThemeModeToggle } from "@/components/ThemeModeToggle";
import { ClerkShell } from "@/components/providers/ClerkShell";
import { CanvasBackdrop, canvasDots } from "./_components/CanvasBackdrop";

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkShell>
      <div className="relative min-h-screen overflow-hidden bg-background" style={canvasDots}>
        <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
          <Logo fontSize="text-lg" iconSize={18} href="/" />
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="size-4" aria-hidden /> Home
            </Link>
            <ThemeModeToggle />
          </div>
        </header>
        <CanvasBackdrop />
        <main className="relative z-10 flex min-h-[calc(100vh-80px)] flex-col items-center justify-center px-4 pb-16">
          {children}
        </main>
      </div>
    </ClerkShell>
  );
}

export default Layout;

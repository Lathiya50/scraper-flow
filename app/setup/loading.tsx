import Logo from "@/components/Logo";
import { Skeleton } from "@/components/ui/skeleton";
import React from "react";

// /setup is reached straight from sign-up, so use the (auth) layout's
// container and logo size: the logo stays in place between the two screens.
function Loading() {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 py-12"
      aria-busy="true"
    >
      <Logo fontSize="text-lg" iconSize={18} />
      <div className="flex flex-col items-center gap-3" role="status">
        <p className="text-sm text-muted-foreground">Setting up your account</p>
        <Skeleton className="h-1 w-40 rounded-full" />
      </div>
    </div>
  );
}

export default Loading;

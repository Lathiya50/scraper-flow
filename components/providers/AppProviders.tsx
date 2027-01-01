"use client";
import { useState } from "react";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import NextTopLoader from "nextjs-toploader";
import "./HistoryGuard"; // must load before Next.js listens for back/forward

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Data stays fresh for 30s, so focusing the tab or remounting a
        // component does not refetch (and re-animate) everything at once.
        // Polling (refetchInterval) and invalidateQueries are unaffected.
        staleTime: 30 * 1000,
      },
    },
  });
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  // Created once per browser session, not on every render
  const [queryClient] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <NextTopLoader color="hsl(var(--primary))" showSpinner={false} />
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        // Switching theme should not animate every surface's colours
        disableTransitionOnChange
      >
        {children}
      </ThemeProvider>
    </QueryClientProvider>
  );
}

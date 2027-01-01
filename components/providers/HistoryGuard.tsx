"use client";

type Blocker = (event: PopStateEvent) => void;
let blocker: Blocker | null = null;

// Called on browser back/forward, before Next.js handles it. Pass null to clear.
export function setHistoryBlocker(next: Blocker | null) {
  blocker = next;
}

// Browsers run window listeners in the order they were added, and Next.js
// leaves the page inside its own popstate listener. AppProviders imports this
// file so the listener is added when the root layout's code loads, which is
// always before Next.js adds its own.
if (typeof window !== "undefined") {
  window.addEventListener("popstate", (event) => blocker?.(event));
}

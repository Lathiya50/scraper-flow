"use client";
import React from "react";
import { formatDistanceToNow } from "date-fns";
import useHydrated from "@/components/hooks/useHydrated";

// "3 minutes ago" depends on the clock, so the server and the browser can
// disagree. Keep the server text during hydration (no mismatch warning, no
// empty placeholder, so no layout shift), then remount the node once
// hydrated so the browser's value replaces it.
export default function RelativeTime({ date }: { date: Date | string }) {
  const hydrated = useHydrated();
  const value = new Date(date);
  return (
    <time
      key={hydrated ? "client" : "server"}
      dateTime={value.toISOString()}
      suppressHydrationWarning
    >
      {formatDistanceToNow(value, { addSuffix: true })}
    </time>
  );
}

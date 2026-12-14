"use client";
import { GetAvailableCredits } from "@/actions/billing/getAvailableCredits";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { CoinsIcon } from "lucide-react";
import Link from "next/link";
import React from "react";
import ReactCountUpWrapper from "./ReactCountUpWrapper";
import { Skeleton } from "./ui/skeleton";

function UserAvailableCreditsBadge() {
  const query = useQuery({
    queryKey: ["user-available-credits"],
    queryFn: () => GetAvailableCredits(),
  });
  return (
    <Link
      href="/billing"
      className={cn(
        "flex h-9 w-full items-center justify-between rounded-lg border bg-card px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      )}
    >
      <span className="flex items-center gap-2">
        <CoinsIcon
          size={16}
          strokeWidth={1.5}
          className="text-amber-600 dark:text-amber-400"
        />
        Credits
      </span>
      {/* Fixed line box and min width so the loading skeleton and the number
          take the same space: no jump when the balance arrives */}
      <span className="flex h-5 min-w-10 items-center justify-end font-mono text-[13px] tabular-nums text-foreground">
        {query.isLoading && (
          <Skeleton aria-label="Loading credits" className="h-4 w-10" />
        )}
        {!query.isLoading && typeof query.data === "number" && (
          // Shown as-is on first load (no count-up from 0); later changes animate
          <ReactCountUpWrapper
            value={Math.max(query.data, 0)}
            animateOnMount={false}
          />
        )}
        {!query.isLoading && typeof query.data !== "number" && "-"}
      </span>
    </Link>
  );
}

export default UserAvailableCreditsBadge;

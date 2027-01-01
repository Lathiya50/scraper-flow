import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Loading placeholders for the billing page. Each one copies the markup of
// the card it stands in for (paddings, line heights, fixed chart heights) so
// nothing moves when the real data streams in.

/** Placeholder for CreditUsageChat / ExecutionStatusChat (same card shell). */
export function ChartCardSkeleton({
  title,
  description,
  chartHeightClassName,
  compact = false,
}: {
  title: string;
  description: string;
  /** Must match the ChartContainer height of the real chart, e.g. "h-[240px]" */
  chartHeightClassName: string;
  /** Mirrors the `compact` prop of CreditUsageChat (smaller title) */
  compact?: boolean;
}) {
  return (
    <Card aria-busy="true">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 space-y-0 p-6 pb-2">
        <div className="min-w-0 flex-1 basis-28 space-y-1">
          <CardTitle className={cn(compact && "text-sm")}>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {/* ChartViewToggle: h-7 buttons (h-10 on touch) + 6px padding and border */}
        <Skeleton className="h-[calc(1.75rem+6px)] w-[6.75rem] shrink-0 coarse:h-[calc(2.5rem+6px)]" />
      </CardHeader>
      <CardContent className="px-2 pb-4 sm:px-6">
        <div className={cn("w-full", chartHeightClassName)}>
          <span className="sr-only">Loading chart</span>
          <Skeleton className="h-full w-full rounded-lg" />
        </div>
      </CardContent>
    </Card>
  );
}

export function BalanceCardSkeleton() {
  return (
    <Card aria-busy="true">
      <CardContent className="flex flex-col gap-2 p-6">
        <p className="text-sm text-muted-foreground">Available credits</p>
        {/* text-4xl: 40px line */}
        <div className="flex h-10 items-center">
          <span className="sr-only">Loading balance</span>
          <Skeleton className="h-8 w-32" />
        </div>
        <p className="text-sm text-muted-foreground">
          Workflows stop running when your balance reaches zero
        </p>
      </CardContent>
    </Card>
  );
}

export function CreditUsageCardSkeleton() {
  return (
    <ChartCardSkeleton
      title="Credits consumed"
      description="Credits used per day this month"
      chartHeightClassName="h-[240px]"
    />
  );
}

const TRANSACTION_ROWS = [
  { description: "w-36", amount: "w-14" },
  { description: "w-28", amount: "w-16" },
  { description: "w-32", amount: "w-14" },
];

export function TransactionHistorySkeleton() {
  return (
    <Card aria-busy="true">
      <CardHeader className="space-y-1 p-6 pb-4">
        <CardTitle>Transaction history</CardTitle>
        <CardDescription>Your credit purchases and invoices</CardDescription>
      </CardHeader>
      <CardContent className="px-0 pb-2">
        <span className="sr-only">Loading transactions</span>
        <table className="w-full text-sm" aria-hidden>
          <thead>
            <tr className="h-10 border-t text-left text-xs text-muted-foreground">
              <th className="hidden px-6 font-normal lg:table-cell">Date</th>
              <th className="px-4 sm:px-6 font-normal">Description</th>
              <th className="px-4 sm:px-6 text-right font-normal">Amount</th>
              <th className="px-4 sm:px-6 text-right font-normal">
                <span className="sr-only">Invoice</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {TRANSACTION_ROWS.map((row, i) => (
              <tr key={i} className="h-12 border-t">
                <td className="hidden whitespace-nowrap px-6 lg:table-cell">
                  <Skeleton className="h-3 w-20" />
                </td>
                <td className="px-4 py-2 sm:px-6">
                  <Skeleton className={cn("h-4", row.description)} />
                  <Skeleton className="mt-1.5 h-3 w-28 lg:hidden" />
                </td>
                <td className="px-4 sm:px-6">
                  <Skeleton className={cn("ml-auto h-4", row.amount)} />
                </td>
                <td className="w-px whitespace-nowrap px-4 sm:px-6">
                  {/* InvoiceBtn: h-7, icon + "Invoice" */}
                  <Skeleton className="ml-auto h-7 w-8 sm:w-[74px] coarse:h-10" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

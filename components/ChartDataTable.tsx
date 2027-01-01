"use client";

import React from "react";
import { cn } from "@/lib/utils";

// Table view for the daily success/failed charts (Home and Billing), so every
// value can be read without hovering: keyboard, screen reader or a quick scan.

// Y-axis labels: 1,250,000 as 1.25M, so big values fit beside the chart
export const formatAxisValue = (value: number) =>
  value.toLocaleString("en-US", {
    notation: "compact",
    maximumSignificantDigits: 3,
  });

export type ChartView = "chart" | "table";

export type DailyStatusRow = { date: string; success: number; failed: number };

export function ChartViewToggle({
  view,
  onChange,
  label,
}: {
  view: ChartView;
  onChange: (view: ChartView) => void;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={`${label}: view as`}
      className="inline-flex shrink-0 rounded-md border bg-card p-0.5"
    >
      {(["chart", "table"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={view === option}
          onClick={() => onChange(option)}
          className={cn(
            "h-7 coarse:h-10 rounded-[4px] px-2.5 text-xs font-medium capitalize text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            view === option && "bg-secondary text-foreground"
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function ChartDataTable({
  rows,
  caption,
  successLabel,
  failedLabel,
  formatDay,
  className,
}: {
  rows: DailyStatusRow[];
  caption: string;
  successLabel: string;
  failedLabel: string;
  formatDay: (value: string) => string;
  className?: string;
}) {
  const nf = new Intl.NumberFormat("en-US");
  return (
    <div className={cn("overflow-auto rounded-md border", className)}>
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-card">
          <tr className="border-b text-xs text-muted-foreground">
            <th scope="col" className="px-2 sm:px-3 py-2 text-left font-medium">
              Day
            </th>
            <th scope="col" className="px-2 sm:px-3 py-2 text-right font-medium">
              {successLabel}
            </th>
            <th scope="col" className="px-2 sm:px-3 py-2 text-right font-medium">
              {failedLabel}
            </th>
            <th scope="col" className="px-2 sm:px-3 py-2 text-right font-medium">
              Total
            </th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {rows.map((row) => (
            <tr key={row.date} className="border-b last:border-0">
              <th scope="row" className="whitespace-nowrap px-2 sm:px-3 py-1.5 text-left font-normal">
                {formatDay(row.date)}
              </th>
              <td className="px-2 sm:px-3 py-1.5 text-right">{nf.format(row.success)}</td>
              <td className="px-2 sm:px-3 py-1.5 text-right">{nf.format(row.failed)}</td>
              <td className="px-2 sm:px-3 py-1.5 text-right text-muted-foreground">
                {nf.format(row.success + row.failed)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

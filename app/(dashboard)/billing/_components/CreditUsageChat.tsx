"use client";

import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { ChartDataTable, ChartView, ChartViewToggle, formatAxisValue } from "@/components/ChartDataTable";
import { GetCreditUsageInPeriod } from "@/actions/analytics/getCreditUsageInPeriod";
import { cn } from "@/lib/utils";

type ChartData = Awaited<ReturnType<typeof GetCreditUsageInPeriod>>;

const chartConfig = {
  success: {
    label: "Successful phases",
    color: "hsl(var(--primary))",
  },
  failed: {
    label: "Failed phases",
    color: "hsl(var(--destructive))",
  },
};

const axisTick = {
  fontSize: 11,
  fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
  fill: "hsl(var(--muted-foreground))",
};

function formatDay(value: string) {
  const date = new Date(`${value}T00:00:00`); // local day, not UTC midnight
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export default function CreditUsageChat({
  data,
  title,
  description,
  compact = false,
}: {
  data: ChartData;
  title: string;
  description: string;
  compact?: boolean;
}) {
  const [view, setView] = useState<ChartView>("chart");
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 space-y-0 p-6 pb-2">
        <div className="min-w-0 flex-1 basis-28 space-y-1">
          <CardTitle className={cn(compact && "text-sm")}>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <ChartViewToggle view={view} onChange={setView} label={title} />
      </CardHeader>
      <CardContent className="px-2 pb-4 sm:px-6">
        {view === "table" ? (
          <ChartDataTable
            rows={data}
            caption={description}
            successLabel={chartConfig.success.label}
            failedLabel={chartConfig.failed.label}
            formatDay={formatDay}
            className={compact ? "h-[180px]" : "h-[240px]"}
          />
        ) : (
        <ChartContainer
          config={chartConfig}
          className={cn("aspect-auto w-full", compact ? "h-[180px]" : "h-[240px]")}
        >
          <BarChart data={data} accessibilityLayer margin={{ top: 8, left: 0, right: 24 }}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis
              dataKey={"date"}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tick={axisTick}
              tickFormatter={formatDay}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              width={40}
              tick={axisTick}
              tickFormatter={formatAxisValue}
            />
            <ChartLegend
              verticalAlign="top"
              align="right"
              content={
                <ChartLegendContent className="justify-end text-xs text-muted-foreground" />
              }
            />
            <ChartTooltip
              content={<ChartTooltipContent className="w-[220px]" labelFormatter={formatDay} />}
            />
            {/* Spec: bars at most 24px, square at the baseline, 4px rounded
                data end, 2px surface gap between stacked segments. */}
            <Bar
              fill="var(--color-success)"
              dataKey="success"
              stackId={"a"}
              maxBarSize={24}
              stroke="hsl(var(--card))"
              strokeWidth={2}
            >
              {data.map((d) => (
                <Cell key={d.date} radius={(d.failed > 0 ? 0 : [4, 4, 0, 0]) as unknown as number} />
              ))}
            </Bar>
            <Bar
              fill="var(--color-failed)"
              dataKey="failed"
              stackId={"a"}
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
              stroke="hsl(var(--card))"
              strokeWidth={2}
            />
          </BarChart>
        </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

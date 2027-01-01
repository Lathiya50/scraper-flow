"use client";

import React, { useState } from "react";
import { GetWorkflowExecutionsStats } from "@/actions/analytics/getWorkflowExecutionsStats";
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
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartDataTable, ChartView, ChartViewToggle, formatAxisValue } from "@/components/ChartDataTable";

type ChartData = Awaited<ReturnType<typeof GetWorkflowExecutionsStats>>;

const chartConfig = {
  success: {
    label: "Success",
    color: "hsl(var(--primary))",
  },
  failed: {
    label: "Failed",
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

function ExecutionStatusChat({ data }: { data: ChartData }) {
  const [view, setView] = useState<ChartView>("chart");
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 space-y-0 p-6 pb-2">
        <div className="min-w-0 flex-1 basis-28 space-y-1">
          <CardTitle>Workflow executions</CardTitle>
          <CardDescription>
            Successful and failed workflow executions per day
          </CardDescription>
        </div>
        <ChartViewToggle view={view} onChange={setView} label="Workflow executions" />
      </CardHeader>
      <CardContent className="px-2 pb-4 sm:px-6">
        {view === "table" ? (
          <ChartDataTable
            rows={data}
            caption="Successful and failed workflow executions per day"
            successLabel={chartConfig.success.label}
            failedLabel={chartConfig.failed.label}
            formatDay={formatDay}
            className="h-[320px]"
          />
        ) : (
        <ChartContainer config={chartConfig} className="aspect-auto h-[320px] w-full">
          {/* Not stacked: each status is drawn at its own value, so the Failed
              line reads as failures, not success + failed. */}
          <AreaChart data={data} accessibilityLayer margin={{ top: 8, left: 0, right: 24 }}>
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
              content={<ChartTooltipContent className="w-[200px]" labelFormatter={formatDay} />}
            />
            <Area
              min={0}
              type={"monotone"}
              fillOpacity={0.1}
              strokeWidth={2}
              fill="var(--color-success)"
              stroke="var(--color-success)"
              dataKey="success"
              isAnimationActive={false}
            />
            <Area
              min={0}
              type={"monotone"}
              fillOpacity={0.1}
              strokeWidth={2}
              // Dashed, so the Success line shows through where both are equal
              strokeDasharray="4 4"
              fill="var(--color-failed)"
              stroke="var(--color-failed)"
              dataKey="failed"
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

export default ExecutionStatusChat;

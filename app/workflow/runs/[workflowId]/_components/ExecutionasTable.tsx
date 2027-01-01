"use client";

import React from "react";
import { GetWorkflowExecutions } from "@/actions/workflows/getWorkflowExecutions";
import { useQuery } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DatesToDurationString } from "@/lib/helper/dates";
import ExecutionStatusIndicator from "./ExecutionStatusIndicator";
import {
  WorkflowExcetionTrigger,
  WorkflowExecutionStatus,
} from "@/types/workflow";
import { useRouter } from "next/navigation";
import Link from "next/link";
import RelativeTime from "./RelativeTime";

const triggerLabels: Record<string, string> = {
  [WorkflowExcetionTrigger.MANUAL]: "Triggered manually",
  [WorkflowExcetionTrigger.CRON]: "Triggered by schedule",
  [WorkflowExcetionTrigger.SCHEDULED]: "Triggered by schedule",
};

type InitialDataType = Awaited<ReturnType<typeof GetWorkflowExecutions>>;
export default function ExecutionasTable({
  workflowId,
  initialData,
}: {
  workflowId: string;
  initialData: InitialDataType;
}) {
  const router = useRouter();
  const query = useQuery({
    queryKey: ["executions", workflowId],
    initialData,
    queryFn: () => GetWorkflowExecutions(workflowId),
    refetchInterval: 5000, //TODO
  });

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table className="h-full max-sm:[&_td]:px-2 max-sm:[&_th]:px-2">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-10 text-xs font-normal">Run</TableHead>
            <TableHead className="h-10 text-xs font-normal">Status</TableHead>
            <TableHead className="h-10 text-right text-xs font-normal max-sm:hidden">
              Credits
            </TableHead>
            <TableHead className="h-10 text-right text-xs font-normal">
              Started
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="h-full overflow-auto">
          {query.data.map((execution) => {
            const duration = DatesToDurationString(
              execution.completedAt,
              execution.startedAt
            );

            const runHref = `/workflow/runs/${workflowId}/${execution.id}`;
            return (
              <TableRow
                key={execution.id}
                className="cursor-pointer hover:bg-accent/60"
                // Mouse convenience; the run id link is the keyboard path
                onClick={() => {
                  router.push(runHref);
                }}
              >
                <TableCell className="py-3">
                  <div className="flex flex-col gap-0.5">
                    <Link
                      href={runHref}
                      // The link navigates by itself; don't also run the row's
                      // click (or hijack a cmd/ctrl-click into a new tab)
                      onClick={(e) => e.stopPropagation()}
                      className="block w-fit max-w-[80px] min-[360px]:max-w-[96px] truncate rounded-sm font-mono sm:max-w-none text-[13px] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {execution.id}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {triggerLabels[execution.trigger] ?? "Triggered"}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="py-3">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2 text-[13px]">
                      <ExecutionStatusIndicator
                        status={execution.status as WorkflowExecutionStatus}
                      />
                      <span className="capitalize">
                        {execution.status.toLowerCase()}
                      </span>
                    </div>
                    <span className="whitespace-nowrap pl-3.5 font-mono text-xs tabular-nums text-muted-foreground">
                      {duration || "-"}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="py-3 text-right font-mono text-[13px] tabular-nums max-sm:hidden">
                  {execution.creditsConsumed.toLocaleString("en-US")}
                </TableCell>
                <TableCell className="py-3 text-right text-[13px] text-muted-foreground">
                  {execution.startedAt ? (
                    <RelativeTime date={execution.startedAt} />
                  ) : (
                    "-"
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

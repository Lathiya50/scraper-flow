"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { WorkflowExecutionStatus, WorkflowStatus } from "@/types/workflow";
import { Workflow } from "@prisma/client";
import { MoreHorizontalIcon, PencilIcon, TrashIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import TooltipWrapper from "@/components/TooltipWrapper";
import DeleteWorkflowDialog from "./DeleteWorkflowDialog";
import RunBtn from "./RunBtn";
import SchedulerDialog from "./SchedulerDialog";
import { format, formatDistanceToNow } from "date-fns";
import { parseWorkflowSchedule } from "@/lib/cron/scheduleParser";
import { formatInTimeZone } from "date-fns-tz";
import DuplicateCreateWorkflowDialog from "./DuplicateCreateWorkflowDialog";
import { TaskRegistry } from "@/lib/workflow/task/registry";
import { taskColor } from "@/lib/workflow/task/colors";
import { TaskType } from "@/types/TaskType";
import { workflowRowGrid } from "./workflowRowGrid";

export type WorkflowWithRunCount = Workflow & {
  _count: { executionLogs: number };
  // Scheduled runs are being skipped until the user has more credits
  scheduleLacksCredits: boolean;
};

interface WorkflowCardProps {
  workflow: WorkflowWithRunCount;
}

function WorkflowCard(props: WorkflowCardProps) {
  const { workflow } = props;
  const isDraft = workflow.status === WorkflowStatus.DRAFT;
  return (
    <div
      className={cn(
        "group/card flex flex-col gap-3 px-5 py-4 transition-colors duration-150 ease-out hover:bg-accent/40",
        workflowRowGrid
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <TaskIcons definition={workflow.definition} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-1 coarse:-mt-1.5">
            <Link
              href={`/workflow/editor/${workflow.id}`}
              className="truncate rounded-sm text-sm font-medium coarse:py-2.5 text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {workflow.name}
            </Link>
            <DuplicateCreateWorkflowDialog workflowId={workflow.id} />
          </div>
          {workflow.description && (
            <p className="line-clamp-2 break-words text-[13px] leading-5 text-muted-foreground">
              {workflow.description}
            </p>
          )}
          <StatusLabel isDraft={isDraft} />
        </div>
      </div>

      <ScheduleSection
        isDraft={isDraft}
        creditsCost={workflow.creditsCost}
        workflowId={workflow.id}
        cron={workflow.cron}
      />

      <RunCount count={workflow._count?.executionLogs ?? 0} />

      <LastRunDetails workflow={workflow} />

      <div className="flex flex-wrap items-center gap-2 xl:justify-end">
        {!isDraft && <RunBtn workflowId={workflow.id} />}
        <Link
          href={`/workflow/editor/${workflow.id}`}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }),
            "coarse:h-10")}
        >
          <PencilIcon strokeWidth={1.5} className="text-muted-foreground" />
          Edit
        </Link>
        <WorkflowActions
          workflowName={workflow.name}
          workflowId={workflow.id}
        />
      </div>
    </div>
  );
}

export default WorkflowCard;

const MAX_TASK_ICONS = 3;

function getTaskTypes(definition: string | null | undefined): TaskType[] {
  if (!definition) return [];
  try {
    const parsed = JSON.parse(definition);
    const nodes: unknown[] = Array.isArray(parsed?.nodes) ? parsed.nodes : [];
    const types: TaskType[] = [];
    for (const node of nodes) {
      const type = (node as { data?: { type?: unknown } })?.data?.type;
      if (
        typeof type === "string" &&
        type in TaskRegistry &&
        !types.includes(type as TaskType)
      ) {
        types.push(type as TaskType);
      }
    }
    return types;
  } catch {
    return [];
  }
}

function TaskIcons({ definition }: { definition: string }) {
  const types = useMemo(() => getTaskTypes(definition), [definition]);
  // On the desktop grid, a fixed width so every workflow name starts on the same line
  if (types.length === 0) return <div className="hidden w-[92px] shrink-0 xl:block" />;
  const shown = types.slice(0, MAX_TASK_ICONS);
  const extra = types.length - shown.length;
  return (
    <div className="flex shrink-0 xl:w-[92px] items-center">
      {shown.map((type, i) => {
        const task = TaskRegistry[type];
        const Icon = task.icon;
        return (
          <TooltipWrapper key={type} content={task.label}>
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-md border bg-card",
                i > 0 && "-ml-1"
              )}
            >
              <Icon
                aria-hidden
                size={14}
                strokeWidth={1.5}
                className={taskColor(type).text}
              />
            </span>
          </TooltipWrapper>
        );
      })}
      {extra > 0 && (
        <span className="ml-1.5 font-mono text-xs tabular-nums text-muted-foreground">
          +{extra}
        </span>
      )}
    </div>
  );
}

function StatusLabel({ isDraft }: { isDraft: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          isDraft ? "bg-muted-foreground/50" : "bg-primary"
        )}
      />
      {isDraft ? "Draft" : "Published"}
    </span>
  );
}

function WorkflowActions({
  workflowName,
  workflowId,
}: {
  workflowName: string;
  workflowId: string;
}) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <DeleteWorkflowDialog
        open={showDeleteDialog}
        setOpen={setShowDeleteDialog}
        workflowName={workflowName}
        workflowId={workflowId}
        returnFocusRef={menuButtonRef}
      />
      <DropdownMenu modal={false}>
        <TooltipWrapper content="More actions">
          <DropdownMenuTrigger asChild>
            <Button
              ref={menuButtonRef}
              variant={"ghost"}
              size="icon"
              className="h-8 w-8 text-muted-foreground coarse:size-10"
              aria-label="More actions"
            >
              <MoreHorizontalIcon strokeWidth={1.5} />
            </Button>
          </DropdownMenuTrigger>
        </TooltipWrapper>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            className="flex items-center gap-2 text-destructive focus:text-destructive"
            onSelect={() => setShowDeleteDialog(true)}
          >
            <TrashIcon size={16} strokeWidth={1.5} />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function ScheduleSection({
  isDraft,
  creditsCost,
  workflowId,
  cron,
}: {
  isDraft: boolean;
  creditsCost: number;
  workflowId: string;
  cron: string | null;
}) {
  const readable = useMemo(() => readableSchedule(cron), [cron]);
  if (isDraft) {
    return (
      <TooltipWrapper content="Publish the workflow to schedule it">
        <p className="hidden w-fit text-[13px] text-muted-foreground xl:block">
          Draft, publish to schedule
        </p>
      </TooltipWrapper>
    );
  }
  return (
    <div className="flex min-w-0 flex-col items-start gap-0.5">
      <SchedulerDialog workflowId={workflowId} cron={cron} />
      <TooltipWrapper content="Credit consumption for full run">
        <span className="text-xs text-muted-foreground">
          {readable && <>{readable} · </>}
          <span className="font-mono tabular-nums">
            {creditsCost.toLocaleString("en-US")}
          </span>{" "}
          {creditsCost === 1 ? "credit" : "credits"} a run
        </span>
      </TooltipWrapper>
    </div>
  );
}

const runDotColors: Record<WorkflowExecutionStatus, string> = {
  [WorkflowExecutionStatus.PENDING]: "bg-muted-foreground/50",
  [WorkflowExecutionStatus.RUNNING]: "bg-primary animate-pulse",
  [WorkflowExecutionStatus.COMPLETED]: "bg-success",
  [WorkflowExecutionStatus.FAILED]: "bg-destructive",
};

function formatRunStatus(status: string | null) {
  if (!status) return "";
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function formatRunCount(count: number) {
  return `${count.toLocaleString("en-US")} ${count === 1 ? "run" : "runs"}`;
}

function RunCount({ count }: { count: number }) {
  return (
    <>
      {/* Stacked layout (below xl): compact label, hidden when never run */}
      {count > 0 && (
        <p className="font-mono text-xs tabular-nums text-muted-foreground xl:hidden">
          {formatRunCount(count)}
        </p>
      )}
      <span
        className={cn(
          "hidden text-right font-mono text-[13px] tabular-nums xl:block",
          count > 0 ? "text-foreground" : "text-muted-foreground"
        )}
      >
        {count.toLocaleString("en-US")}
      </span>
    </>
  );
}

function LastRunDetails({ workflow }: { workflow: WorkflowWithRunCount }) {
  const isDraft = workflow.status === WorkflowStatus.DRAFT;
  // Relative/local-time strings differ between the server (UTC) and the
  // browser, so only render them after mount to avoid hydration mismatches.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const { lastRunAt, lastRunStatus, lastRunId, nextRunAt } = workflow;
  const runCount = workflow._count?.executionLogs ?? 0;
  const hasRuns = Boolean(lastRunAt) || runCount > 0;
  const formattedStartedAt =
    mounted && lastRunAt
      ? formatDistanceToNow(lastRunAt, { addSuffix: true })
      : null;
  // Before mount, reserve the same monospace width as the local time so the
  // "(HH:mm UTC)" part does not jump sideways once the real value appears
  const nextSchedule =
    mounted && nextRunAt ? (
      format(nextRunAt, "yyyy-MM-dd HH:mm")
    ) : (
      <span aria-hidden className="invisible">
        0000-00-00 00:00
      </span>
    );
  const nextScheduleUTC =
    nextRunAt && formatInTimeZone(nextRunAt, "UTC", "HH:mm");
  return (
    <div className="flex min-w-0 flex-col gap-0.5 text-xs text-muted-foreground">
      {lastRunAt ? (
        <Link
          href={
            lastRunId
              ? `/workflow/runs/${workflow.id}/${lastRunId}`
              : `/workflow/runs/${workflow.id}`
          }
          className="group/last flex w-fit coarse:py-1 flex-col gap-0.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="inline-flex items-center gap-2 text-[13px] text-foreground group-hover/last:underline">
            <span
              aria-hidden
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                runDotColors[lastRunStatus as WorkflowExecutionStatus] ??
                  "bg-muted-foreground/50"
              )}
            />
            {formatRunStatus(lastRunStatus)}
          </span>
          <span className="font-mono">
            {formattedStartedAt ?? (
              // Reserve a typical width until the relative time is known
              <span aria-hidden className="invisible">
                about 2 hours ago
              </span>
            )}
          </span>
        </Link>
      ) : (
        !hasRuns && <p>No runs yet</p>
      )}
      {workflow.scheduleLacksCredits ? (
        <p>Schedule paused, not enough credits</p>
      ) : !isDraft && nextRunAt && (
        <p className="font-mono tabular-nums">
          Next {nextSchedule}{" "}
          <span className="whitespace-nowrap">({nextScheduleUTC} UTC)</span>
        </p>
      )}
    </div>
  );
}

// Readable form of a saved schedule for the row's second line; the raw
// expression stays on the schedule button above it.
function readableSchedule(cron: string | null) {
  if (!cron) return "";
  try {
    const parsed = parseWorkflowSchedule(cron);
    return parsed.isValid ? parsed.readableDescription : "";
  } catch {
    return "";
  }
}

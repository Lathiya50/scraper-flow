"use client";
import React, { ReactNode, useEffect, useState } from "react";
import { GetWorkflowExecutionWithPhases } from "@/actions/workflows/getWorkflowExecutionWithPhase";
import {
  ExecutionPhaseStatus,
  WorkflowExecutionStatus,
} from "@/types/workflow";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarIcon,
  CircleDashedIcon,
  ClockIcon,
  CoinsIcon,
  Loader2Icon,
  LucideIcon,
  WorkflowIcon,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { DatesToDurationString } from "@/lib/helper/dates";
import { formatParamName } from "@/lib/format";
import { GetPhasesTotalCost } from "@/lib/helper/phases";
import { GetWorkflowPhaseDetails } from "@/actions/workflows/getWorkflowPhaseDetails";
import { Input } from "@/components/ui/input";
import { ExecutionLog } from "@prisma/client";
import { cn } from "@/lib/utils";
import { LogLevel } from "@/types/log";
import PhaseStatusBadge from "./PhaseStatusBadge";
import { TaskRegistry } from "@/lib/workflow/task/registry";
import { taskColor } from "@/lib/workflow/task/colors";
import { TaskType } from "@/types/TaskType";
import ReactCountUpWrapper from "@/components/ReactCountUpWrapper";
import ScreenshotDownload from "@/components/screenshot/ScreenshotDownload";
import FileDownload from "@/components/file/FileDownload";
import RelativeTime from "../../_components/RelativeTime";
import { Skeleton } from "@/components/ui/skeleton";
import { ExecutionDetailSkeleton } from "./ExecutionViewerSkeleton";

type ExecutionData = Awaited<ReturnType<typeof GetWorkflowExecutionWithPhases>>;
interface Props {
  initialData: ExecutionData;
}

type ExecutionPhase = NonNullable<ExecutionData>["phases"][number];

// Phase to auto-select: the most recently started one while the run is in
// progress, otherwise the most recently completed one.
function pickPhaseToSelect(phases: ExecutionPhase[], isRunning: boolean) {
  if (isRunning) {
    return phases.toSorted((a, b) => (a.startedAt! > b.startedAt! ? -1 : 1))[0];
  }
  return phases.toSorted((a, b) =>
    a.completedAt! > b.completedAt! ? -1 : 1
  )[0];
}

function ExecutionViewer({ initialData }: Props) {
  // Seed the selection from the server data so the first paint already shows
  // the right phase instead of an empty "No phase selected" frame
  const [selectedPhase, setSelectedPhase] = useState<string | null>(
    () =>
      pickPhaseToSelect(
        initialData?.phases || [],
        initialData?.status === WorkflowExecutionStatus.RUNNING
      )?.id ?? null
  );

  const query = useQuery({
    queryKey: ["execution", initialData?.id],
    initialData,
    queryFn: () => GetWorkflowExecutionWithPhases(initialData!.id),
    refetchInterval: (query) => {
      // Executions are created as PENDING and switched to RUNNING in the
      // background, so keep polling until a terminal status is reached.
      const status = query.state.data?.status;
      return status === WorkflowExecutionStatus.RUNNING ||
        status === WorkflowExecutionStatus.PENDING
        ? 1000
        : false;
    },
  });

  const queryClient = useQueryClient();
  const executionStatus = query.data?.status;
  useEffect(() => {
    // Refresh credit balance / run lists once the execution has finished
    if (
      executionStatus === WorkflowExecutionStatus.COMPLETED ||
      executionStatus === WorkflowExecutionStatus.FAILED
    ) {
      queryClient.invalidateQueries({ queryKey: ["user-available-credits"] });
      queryClient.invalidateQueries({ queryKey: ["executions"] });
    }
  }, [executionStatus, queryClient]);

  const isRunning = query.data?.status === WorkflowExecutionStatus.RUNNING;
  const runFinished =
    executionStatus === WorkflowExecutionStatus.COMPLETED ||
    executionStatus === WorkflowExecutionStatus.FAILED;

  const phaseDetails = useQuery({
    queryKey: ["phaseDetails", selectedPhase, query.data?.status],
    queryFn: () => GetWorkflowPhaseDetails(selectedPhase!),
    // Details are hidden while the run is in progress, and the auto-selected
    // phase moves with each step; don't fetch details nobody can see
    enabled: selectedPhase !== null && !isRunning,
  });

  const duration = DatesToDurationString(
    query.data?.completedAt,
    query.data?.startedAt
  );
  const creditConsumed = GetPhasesTotalCost(query.data?.phases || []);

  useEffect(() => {
    const phases = query?.data?.phases || [];
    const phaseToSelect = pickPhaseToSelect(phases, isRunning);
    if (isRunning) {
      setSelectedPhase(phaseToSelect?.id);
      return;
    }
    // Keep the phase the user picked when the data is refetched (e.g. on
    // window focus); only auto-select when nothing valid is selected.
    setSelectedPhase((current) =>
      current && phases.some((phase) => phase.id === current)
        ? current
        : phaseToSelect?.id ?? null
    );
  }, [query?.data?.phases, isRunning, setSelectedPhase]);

  return (
    <div className="flex w-full flex-col md:h-full md:flex-row">
      <aside className="flex w-full shrink-0 flex-col overflow-hidden border-b bg-sidebar [@media(max-height:500px)]:overflow-y-auto md:w-[360px] md:border-b-0 md:border-r">
        <dl className="flex shrink-0 flex-col gap-0.5 px-2 py-3">
          <ExecutionLabel
            icon={CircleDashedIcon}
            label="Status"
            value={
              <span className="flex items-center gap-2 capitalize">
                <PhaseStatusBadge
                  status={query.data?.status as ExecutionPhaseStatus}
                />
                <span>{query?.data?.status?.toLowerCase()}</span>
              </span>
            }
          />

          <ExecutionLabel
            icon={CalendarIcon}
            label="Started"
            value={
              <span>
                {query.data?.startedAt ? (
                  <RelativeTime date={query.data.startedAt} />
                ) : (
                  "-"
                )}
              </span>
            }
          />
          <ExecutionLabel
            icon={ClockIcon}
            label="Duration"
            value={
              duration ? (
                <span className="font-mono tabular-nums">{duration}</span>
              ) : runFinished ? (
                "-"
              ) : (
                // Same height as the text so the row doesn't change size
                <Skeleton className="h-4 w-12" />
              )
            }
          />
          <ExecutionLabel
            icon={CoinsIcon}
            label="Credits"
            value={
              <span className="font-mono tabular-nums">
                <ReactCountUpWrapper
                  value={creditConsumed}
                  animateOnMount={false}
                />
              </span>
            }
          />
        </dl>
        <Separator />
        <div className="flex h-10 shrink-0 items-center gap-2 px-4">
          <WorkflowIcon
            size={14}
            strokeWidth={1.5}
            className="text-muted-foreground"
          />
          <span className="text-xs text-muted-foreground">Phases</span>
        </div>
        <div className="flex flex-col gap-0.5 overflow-auto px-2 pb-4 max-md:max-h-56 md:h-full md:[@media(max-height:500px)]:h-auto md:[@media(max-height:500px)]:shrink-0">
          {query.data?.phases.map((phase, index) => (
            <button
              type="button"
              key={phase.id}
              aria-current={selectedPhase === phase.id ? "true" : undefined}
              className={cn(
                "flex h-9 w-full shrink-0 coarse:h-10 items-center gap-3 rounded-lg px-2 text-left text-[13px] transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selectedPhase === phase.id && "bg-secondary hover:bg-secondary"
              )}
              onClick={() => {
                if (isRunning) return;
                setSelectedPhase(phase.id);
              }}
            >
              <span className="w-5 shrink-0 text-right font-mono text-xs tabular-nums text-muted-foreground">
                {index + 1}
              </span>
              <PhaseTaskIcon nodeJson={phase.node} />
              <span className="min-w-0 flex-1 truncate">{phase.name}</span>
              <PhaseStatusBadge
                status={phase.status as ExecutionPhaseStatus}
                runFinished={runFinished}
              />
            </button>
          ))}
        </div>
      </aside>
      <div className="flex w-full min-w-0 flex-1 bg-background md:h-full">
        {isRunning && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2">
            <Loader2Icon
              size={16}
              strokeWidth={1.5}
              className="animate-spin text-primary"
            />
            <p className="text-sm text-muted-foreground">Run in progress</p>
          </div>
        )}
        {!isRunning && !selectedPhase && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2">
            <div className="flex flex-col gap-1 text-center">
              <p className="text-sm font-medium">No phase selected</p>
              <p className="text-sm text-muted-foreground">
                Select a phase to view details
              </p>
            </div>
          </div>
        )}
        {!isRunning && selectedPhase && phaseDetails.isLoading && (
          <ExecutionDetailSkeleton />
        )}
        {!isRunning && selectedPhase && phaseDetails.isError && (
          <p className="m-auto p-6 text-sm text-muted-foreground">
            Could not load this phase. Reload the page to try again
          </p>
        )}
        {!isRunning && selectedPhase && phaseDetails.data && (
          <div className="container flex max-w-4xl flex-col gap-4 py-6 max-md:px-4 md:overflow-auto">
            <dl className="flex items-center gap-6 text-[13px]">
              <div className="flex items-center gap-2">
                <dt className="text-muted-foreground">Credits</dt>
                <dd className="font-mono tabular-nums">
                  {phaseDetails.data.creditsConsumed?.toLocaleString("en-US") ??
                    "-"}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <dt className="text-muted-foreground">Duration</dt>
                <dd className="font-mono tabular-nums">
                  {DatesToDurationString(
                    phaseDetails.data.completedAt,
                    phaseDetails.data.startedAt
                  ) || "-"}
                </dd>
              </div>
            </dl>
            <ParamaterViews
              title="Inputs"
              subTitle="Inputs used for this phase"
              phasesJson={phaseDetails.data.inputs}
            />
            <ParamaterViews
              title="Outputs"
              subTitle="Outputs produced by this phase"
              phasesJson={phaseDetails.data.outputs}
            />
            <LogViewer logs={phaseDetails.data.logs} />
          </div>
        )}
      </div>
    </div>
  );
}

export default ExecutionViewer;

function ExecutionLabel({
  icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
}) {
  const Icon = icon;
  return (
    <div className="flex h-9 items-center justify-between px-2 text-[13px]">
      <dt className="flex items-center gap-2 text-muted-foreground">
        <Icon size={14} strokeWidth={1.5} />
        <span>{label}</span>
      </dt>
      <dd className="flex items-center gap-2">{value}</dd>
    </div>
  );
}

function ParamaterViews({
  title,
  subTitle,
  phasesJson,
}: {
  title: string;
  subTitle: string;
  phasesJson: string | null;
}) {
  const params = phasesJson ? JSON.parse(phasesJson) : undefined;

  const hasScreenshot =
    params &&
    params["Screenshot"] &&
    params["Screenshot"].startsWith("data:image/");
  const screenshotName = (params && params["Screenshot name"]) || "screenshot";

  const hasFileData =
    params &&
    params["File data"] &&
    typeof params["File data"] === "string" &&
    params["File data"].length > 0;
  const fileName = (params && params["File name"]) || "downloaded_file";

  return (
    <Card>
      <CardHeader className="space-y-0.5 border-b px-4 py-3">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <CardDescription className="text-xs">{subTitle}</CardDescription>
      </CardHeader>
      <CardContent className="p-4">
        <div className="flex flex-col gap-2">
          {(!params || Object.keys(params).length === 0) && (
            <p className="text-[13px] text-muted-foreground">
              No parameters for this phase
            </p>
          )}

          {title === "Outputs" && hasScreenshot && (
            <div className="mb-4">
              <h3 className="mb-2 text-[13px] font-medium">
                Screenshot preview
              </h3>
              <ScreenshotDownload
                dataUrl={params["Screenshot"]}
                fileName={screenshotName}
              />
            </div>
          )}

          {title === "Outputs" && hasFileData && (
            <div className="mb-4">
              <h3 className="mb-2 text-[13px] font-medium">File download</h3>
              <FileDownload
                base64Data={params["File data"]}
                fileName={fileName}
              />
            </div>
          )}

          {params &&
            Object.entries(params).map(([key, value]) => {
              // Already shown as a download above
              if (key === "File data" && title === "Outputs" && hasFileData) {
                return null;
              }

              return (
                <div
                  key={key}
                  className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
                >
                  <p className="truncate text-[13px] text-muted-foreground">
                    {formatParamName(key)}
                  </p>
                  <Input
                    readOnly
                    aria-label={formatParamName(key)}
                    className="h-8 rounded-md bg-secondary px-2.5 font-mono text-xs focus-visible:ring-1 focus-visible:ring-offset-0 md:text-xs coarse:h-10"
                    value={
                      typeof value === "string" ? value : JSON.stringify(value)
                    }
                  />
                </div>
              );
            })}
        </div>
      </CardContent>
    </Card>
  );
}

function LogViewer({ logs }: { logs: ExecutionLog[] | undefined }) {
  if (!logs || logs.length === 0) return null;
  return (
    <Card>
      <CardHeader className="space-y-0.5 border-b px-4 py-3">
        <CardTitle className="text-sm font-medium">Logs</CardTitle>
        <CardDescription className="text-xs">
          Logs generated by this phase
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-9 px-4 text-xs font-normal max-sm:hidden md:max-lg:hidden">
                Time
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-normal">
                Level
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-normal">
                Message
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs?.map((log) => (
              <TableRow key={log.id} className="align-top">
                <TableCell
                  width={200}
                  className="max-sm:hidden md:max-lg:hidden whitespace-nowrap px-4 py-2 font-mono text-xs tabular-nums text-muted-foreground"
                >
                  {log.timestamp.toISOString()}
                </TableCell>
                <TableCell
                  width={80}
                  className={cn(
                    "px-4 py-2 font-mono text-xs text-muted-foreground",
                    (log.logLevel as LogLevel) === "error" && "text-destructive"
                  )}
                >
                  {log.logLevel}
                </TableCell>
                <TableCell className="break-words px-4 py-2 text-[13px] [overflow-wrap:anywhere]">
                  {/* No room for the Time column at these widths */}
                  <span className="block font-mono text-xs tabular-nums text-muted-foreground sm:max-md:hidden lg:hidden">
                    {log.timestamp.toISOString()}
                  </span>
                  {log.message}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function phaseTaskType(nodeJson: string): TaskType | undefined {
  try {
    return (JSON.parse(nodeJson) as { data?: { type?: TaskType } }).data?.type;
  } catch {
    return undefined;
  }
}

function PhaseTaskIcon({ nodeJson }: { nodeJson: string }) {
  const type = phaseTaskType(nodeJson);
  const task = type ? TaskRegistry[type] : undefined;
  if (!task) return null;
  return (
    <task.icon
      size={15}
      strokeWidth={1.5}
      className={cn("shrink-0", taskColor(type).text)}
    />
  );
}

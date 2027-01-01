"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CalendarPlusIcon, ClockIcon, CalendarClockIcon, TrashIcon } from "lucide-react";
import CustomDialogHeader from "@/components/CustomDialogHeader";
import { Input } from "@/components/ui/input";
import { DialogClose } from "@radix-ui/react-dialog";
import { useMutation } from "@tanstack/react-query";
import { UpdateWorkflowCron } from "@/actions/workflows/updateWorkflowCron";
import { toast } from "sonner";
import cronstrue from "cronstrue";
import { RemoveWorkflowSchedule } from "@/actions/workflows/removeWorkflowSchedule";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { parseWorkflowSchedule } from "@/lib/cron/scheduleParser";

// Seconds are no longer offered (intervals must be at least 1 minute): show a
// whole-minute seconds interval such as "120s" as minutes
function toIntervalFields(value: string, unit: string) {
  if (unit !== "s") return { value, unit };
  const seconds = parseInt(value);
  return seconds % 60 === 0
    ? { value: String(seconds / 60), unit: "m" }
    : { value: "", unit: "m" };
}

export default function SchedulerDialog(props: {
  cron: string | null;
  workflowId: string;
}) {
  const [schedule, setSchedule] = useState(props.cron || "");
  const [scheduleType, setScheduleType] = useState<"cron" | "interval">("cron");
  const [validSchedule, setValidSchedule] = useState(false);
  const [readableSchedule, setReadableSchedule] = useState("");
  const [invalidReason, setInvalidReason] = useState("");
  const [intervalValue, setIntervalValue] = useState("");
  const [intervalUnit, setIntervalUnit] = useState("m");

  useEffect(() => {
    setInvalidReason("");
    if (!schedule) {
      setValidSchedule(false);
      return;
    }

    // Same parser the server uses (UpdateWorkflowCron, cron route), so the
    // preview rejects exactly what the server rejects (e.g. intervals < 1 minute)
    let parsedSchedule: ReturnType<typeof parseWorkflowSchedule>;
    try {
      parsedSchedule = parseWorkflowSchedule(schedule);
    } catch (e) {
      setValidSchedule(false);
      return;
    }
    if (!parsedSchedule.isValid) {
      setValidSchedule(false);
      if (
        parsedSchedule.readableDescription !== "Invalid schedule expression"
      ) {
        setInvalidReason(parsedSchedule.readableDescription);
      }
      return;
    }

    setValidSchedule(true);
    if (parsedSchedule.type === "interval") {
      const [, value, unit] = schedule.match(/^(\d+)([smhd])$/)!;
      const fields = toIntervalFields(value, unit);
      setReadableSchedule(parsedSchedule.readableDescription);
      setScheduleType("interval");
      setIntervalValue(fields.value);
      setIntervalUnit(fields.unit);
    } else {
      // Cron expressions are evaluated in UTC
      setReadableSchedule(`${parsedSchedule.readableDescription} (UTC)`);
      setScheduleType("cron");
    }
  }, [schedule]);

  const mutation = useMutation({
    mutationFn: UpdateWorkflowCron,
    onSuccess: () => {
      toast.success("Workflow scheduled successfully", { id: "cron" });
    },
    // Thrown messages are replaced by a generic one in production
    onError: () => {
      toast.error("Could not save the schedule, try again", { id: "cron" });
    },
  });

  const removeScheduleMutation = useMutation({
    mutationFn: RemoveWorkflowSchedule,
    onSuccess: () => {
      toast.success("Workflow updated successfully", { id: "cron" });
    },
    onError: () => {
      toast.error("Could not remove the schedule, try again", { id: "cron" });
    },
  });
  const workflowHasSchedule = props.cron && props.cron.length > 0;

  let savedScheduleDescription = "";
  if (workflowHasSchedule) {
    try {
      const parsedSchedule = parseWorkflowSchedule(props.cron!);
      savedScheduleDescription = parsedSchedule.isValid
        ? parsedSchedule.type === "interval"
          ? parsedSchedule.readableDescription
          : // Cron expressions are evaluated in UTC, as in the preview
            `${parsedSchedule.readableDescription} (UTC)`
        : // e.g. a "30s" interval saved before sub-minute intervals were
          // rejected: the scheduler no longer runs it
          `${props.cron} (invalid)`;
    } catch (e) {
      savedScheduleDescription = props.cron!;
    }
  }

  const updateIntervalSchedule = useCallback(() => {
    if (intervalValue && intervalUnit) {
      const newSchedule = `${intervalValue}${intervalUnit}`;
      setSchedule(newSchedule);
    }
  }, [intervalValue, intervalUnit, setSchedule]);

  useEffect(() => {
    if (scheduleType === "interval") {
      updateIntervalSchedule();
    }
  }, [scheduleType, updateIntervalSchedule]);

  // Drop unsaved edits when the dialog opens or closes, so it always starts
  // from the saved schedule
  const resetForm = () => {
    const savedInterval = props.cron?.match(/^(\d+)([smhd])$/);
    const fields = savedInterval
      ? toIntervalFields(savedInterval[1], savedInterval[2])
      : { value: "", unit: "m" };
    setScheduleType(savedInterval ? "interval" : "cron");
    setIntervalValue(fields.value);
    setIntervalUnit(fields.unit);
    setSchedule(props.cron || "");
  };

  return (
    <Dialog
      onOpenChange={resetForm}
    >
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "-ml-2 h-7 coarse:h-10 max-w-full gap-1.5 px-2 font-mono text-xs font-normal text-muted-foreground hover:text-foreground"
          )}
          aria-label={
            workflowHasSchedule
              ? `Edit schedule: ${savedScheduleDescription}`
              : undefined
          }
        >
          {workflowHasSchedule && (
            <>
              <ClockIcon strokeWidth={1.5} />
              <span className="truncate text-foreground">
                {savedScheduleDescription.endsWith("(invalid)")
                  ? savedScheduleDescription
                  : props.cron}
              </span>
            </>
          )}
          {!workflowHasSchedule && (
            <>
              <CalendarPlusIcon strokeWidth={1.5} />
              <span className="font-sans">Set schedule</span>
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="px-0">
        <CustomDialogHeader
          icon={CalendarClockIcon}
          title="Schedule workflow"
          subtitle="Run this workflow automatically on an interval or a cron expression. All times are in UTC"
        />
        <div className="space-y-4 px-6">
          <Tabs
            value={scheduleType}
            onValueChange={(v) => {
              const type = v as "cron" | "interval";
              setScheduleType(type);
              // Rebuild the schedule for the destination tab, so neither the
              // preview nor Save keeps the other tab's value
              if (type === "interval") {
                setSchedule(
                  intervalValue ? `${intervalValue}${intervalUnit}` : ""
                );
              } else if (/^\d+[smhd]$/.test(schedule)) {
                setSchedule("");
              }
            }}
          >
            <TabsList className="w-full">
              <TabsTrigger value="interval" className="flex-1">
                Interval
              </TabsTrigger>
              <TabsTrigger value="cron" className="flex-1">
                Cron expression
              </TabsTrigger>
            </TabsList>

            <TabsContent value="interval" className="space-y-2 pt-3">
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  placeholder="Value"
                  min="1"
                  value={intervalValue}
                  onChange={(e) => {
                    const value = e.target.value;
                    setIntervalValue(value);
                    // Build from the new value, not the not-yet-updated state;
                    // an emptied field must not keep the previous schedule
                    setSchedule(value ? `${value}${intervalUnit}` : "");
                  }}
                  className="w-24 font-mono tabular-nums"
                  aria-label="Interval value"
                />
                <select
                  value={intervalUnit}
                  onChange={(e) => {
                    const unit = e.target.value;
                    setIntervalUnit(unit);
                    if (intervalValue) setSchedule(`${intervalValue}${unit}`);
                  }}
                  aria-label="Interval unit"
                  className="flex h-9 w-full coarse:h-10 rounded-lg border border-input bg-background px-3 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="m">Minutes</option>
                  <option value="h">Hours</option>
                  <option value="d">Days</option>
                </select>
              </div>
              <p className="text-xs text-muted-foreground">
                The workflow runs repeatedly at this interval
              </p>
            </TabsContent>

            <TabsContent value="cron" className="space-y-2 pt-3">
              <Input
                placeholder="*/5 * * * *"
                value={scheduleType === "cron" ? schedule : ""}
                onChange={(e) => setSchedule(e.target.value)}
                className="font-mono"
                aria-label="Cron expression"
              />
              <p className="text-xs text-muted-foreground">
                Format: <span className="font-mono">minute hour day-of-month month day-of-week</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Example: <span className="font-mono">*/5 * * * *</span> runs every 5 minutes
              </p>
            </TabsContent>
          </Tabs>

          {/* Only flag an error once the user has entered something */}
          {(scheduleType === "cron"
            ? schedule.trim() !== ""
            : intervalValue.trim() !== "") || validSchedule ? (
            <div
              className={cn(
                "rounded-lg border bg-secondary px-4 py-3 text-sm",
                validSchedule
                  ? "text-foreground"
                  : "border-destructive/50 text-destructive"
              )}
            >
              {validSchedule
                ? readableSchedule
                : invalidReason ||
                  (scheduleType === "interval"
                    ? "Enter a whole number, 1 or more"
                    : "Invalid cron expression, e.g. use */5 * * * *")}
            </div>
          ) : (
            <div className="rounded-lg border bg-secondary px-4 py-3 text-sm text-muted-foreground">
              Enter a schedule to see when the workflow will run
            </div>
          )}
        </div>
        <DialogFooter className="flex-row flex-wrap items-center justify-end gap-2 border-t px-6 pt-4 sm:space-x-0">
          {workflowHasSchedule && (
            <DialogClose asChild>
              <Button
                variant={"ghost"}
                className="text-destructive hover:bg-destructive/10 hover:text-destructive max-sm:w-full max-sm:justify-start sm:mr-auto"
                disabled={
                  mutation.isPending || removeScheduleMutation.isPending
                }
                onClick={() => {
                  toast.loading("Removing schedule…", { id: "cron" });
                  removeScheduleMutation.mutate(props.workflowId);
                }}
              >
                <TrashIcon strokeWidth={1.5} />
                Remove schedule
              </Button>
            </DialogClose>
          )}
          <DialogClose asChild>
            <Button variant={"outline"}>Cancel</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button
              disabled={mutation.isPending || !validSchedule}
              onClick={() => {
                toast.loading("Saving schedule…", { id: "cron" });
                mutation.mutate({ id: props.workflowId, cron: schedule });
              }}
            >
              Save schedule
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

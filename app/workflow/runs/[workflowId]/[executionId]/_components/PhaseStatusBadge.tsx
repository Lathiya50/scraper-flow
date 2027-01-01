import { ExecutionPhaseStatus } from "@/types/workflow";
import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleMinusIcon,
  CircleXIcon,
  Loader2Icon,
} from "lucide-react";
import React from "react";

function PhaseStatusBadge({
  status,
  runFinished = false,
}: {
  status: ExecutionPhaseStatus;
  /** The whole run has ended: a phase still waiting will never run. */
  runFinished?: boolean;
}) {
  if (
    runFinished &&
    (status === ExecutionPhaseStatus.PENDING ||
      status === ExecutionPhaseStatus.CREATED)
  ) {
    return (
      <span title="Skipped: the run ended before this phase">
        <CircleMinusIcon
          size={16}
          strokeWidth={1.5}
          className="text-muted-foreground/60"
        />
      </span>
    );
  }
  switch (status) {
    case ExecutionPhaseStatus.PENDING:
    case ExecutionPhaseStatus.CREATED:
      return (
        <CircleDashedIcon
          size={16}
          strokeWidth={1.5}
          className="text-muted-foreground"
          aria-label="Waiting"
        />
      );
    case ExecutionPhaseStatus.RUNNING:
      return (
        <Loader2Icon
          size={16}
          strokeWidth={1.5}
          className="animate-spin text-primary"
          aria-label="Running"
        />
      );
    case ExecutionPhaseStatus.FAILED:
      return (
        <CircleXIcon
          size={16}
          strokeWidth={1.5}
          className="text-destructive"
          aria-label="Failed"
        />
      );
    case ExecutionPhaseStatus.COMPLETED:
      return (
        <CircleCheckIcon
          size={16}
          strokeWidth={1.5}
          className="text-success"
          aria-label="Completed"
        />
      );

    default:
      return <div className="rounded-full"></div>;
  }
}

export default PhaseStatusBadge;

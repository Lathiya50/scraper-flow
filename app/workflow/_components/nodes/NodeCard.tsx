import useFlowValidation from "@/components/hooks/useFlowValidation";
import {
  LiveNodeStatus,
  useLiveNodeStatus,
} from "@/components/context/LiveExecutionContext";
import { taskColor } from "@/lib/workflow/task/colors";
import { cn } from "@/lib/utils";
import { TaskType } from "@/types/TaskType";
import { useReactFlow, useStoreApi } from "@xyflow/react";
import { CheckIcon, Loader2Icon, XIcon } from "lucide-react";
import React from "react";

interface Props {
  nodeId: string;
  taskType: TaskType;
  isSelected: boolean;
  children: React.ReactNode;
}

const STATUS_LABEL: Record<LiveNodeStatus, string> = {
  queued: "Queued",
  running: "Running",
  done: "Done",
  failed: "Failed",
};

function NodeCard(props: Props) {
  const { nodeId, children, isSelected, taskType } = props;
  const { getNode, setCenter } = useReactFlow();
  const store = useStoreApi();
  const { invalidInputs } = useFlowValidation();
  // Subscribes to this node's entry only, so other steps changing status
  // (or the run status itself) do not re-render this card
  const status = useLiveNodeStatus(nodeId);
  const color = taskColor(taskType).hex;
  const hasInvalidInputs = invalidInputs.some(
    (input) => input.nodeId === nodeId
  );
  return (
    <div
      onDoubleClick={(event) => {
        // In a field a double click selects a word. An open select's list is
        // rendered outside the card but its events still reach it.
        const target = event.target as HTMLElement;
        if (
          !event.currentTarget.contains(target) ||
          target.closest("input, textarea, select, button, .react-flow__handle")
        )
          return;
        const node = getNode(nodeId);
        if (!node) return;
        const { position, measured } = node;
        if (!position || !measured) return;
        const { width, height } = measured;
        const x = position.x + width! / 2;
        const y = position.y + height! / 2;
        if (x === undefined || y === undefined) return;
        setCenter(x, y, {
          // Full size, or less where the canvas is narrower than the node
          zoom: Math.min(1, store.getState().width / (width! + 24)),
          duration: 500,
        });
      }}
      style={
        status === "running"
          ? { borderColor: color, boxShadow: `0 0 0 4px ${color}2e` }
          : undefined
      }
      className={cn(
        "relative flex w-[340px] cursor-pointer flex-col overflow-visible rounded-xl border bg-card text-xs text-card-foreground transition-[border-color,box-shadow,opacity] duration-200",
        isSelected && "border-primary/60 ring-1 ring-primary",
        hasInvalidInputs && "border-destructive/70 ring-1 ring-destructive/40",
        status === "done" && "border-success/60",
        status === "failed" && "border-destructive ring-1 ring-destructive/40",
        status === "queued" && "opacity-70"
      )}
      id={nodeId}
    >
      {status && (
        <span
          role="status"
          className={cn(
            "absolute -top-3 right-3 z-10 flex h-6 items-center gap-1 rounded-md border bg-card px-2 text-[11px] font-medium",
            status === "queued" && "text-muted-foreground",
            status === "done" && "border-success/40 text-success",
            status === "failed" && "border-destructive/50 text-destructive"
          )}
          style={
            status === "running"
              ? { color, borderColor: `${color}66`, backgroundColor: "hsl(var(--card))" }
              : undefined
          }
        >
          {status === "running" && (
            <Loader2Icon size={11} strokeWidth={2} className="animate-spin" />
          )}
          {status === "done" && <CheckIcon size={11} strokeWidth={2} />}
          {status === "failed" && <XIcon size={11} strokeWidth={2} />}
          {STATUS_LABEL[status]}
        </span>
      )}
      {children}
    </div>
  );
}

export default NodeCard;

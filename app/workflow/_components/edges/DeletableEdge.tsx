"use client";
import {
  BaseEdge,
  EdgeLabelRenderer,
  EdgeProps,
  getSmoothStepPath,
  useReactFlow,
} from "@xyflow/react";
import { XIcon } from "lucide-react";
import React, { memo } from "react";
import { TaskRegistry } from "@/lib/workflow/task/registry";
import { HexForParamType } from "@/lib/workflow/task/colors";
import { AppNode } from "@/types/appNode";
import { useLiveNodeStatus } from "@/components/context/LiveExecutionContext";
import { useFlowReadOnly } from "@/components/context/FlowReadOnlyContext";

function DeletableEdge(props: EdgeProps) {
  const [edgePath, labelX, labelY] = getSmoothStepPath(props);
  const { setEdges, getNode } = useReactFlow();
  const isActive = props.animated || props.selected;
  // Colour the line by the data type that flows through it
  const sourceNode = getNode(props.source) as AppNode | undefined;
  const outputType = sourceNode
    ? TaskRegistry[sourceNode.data.type]?.outputs.find(
        (o) => o.name === props.sourceHandleId
      )?.type
    : undefined;
  const typeColor = outputType ? HexForParamType[outputType] : undefined;
  // While a run is live, the line into the running step flows
  const isFlowing = useLiveNodeStatus(props.target) === "running";
  const readOnly = useFlowReadOnly();
  return (
    <>
      <BaseEdge
        path={edgePath}
        markerEnd={props.markerEnd}
        style={{
          strokeWidth: isActive ? 2 : 1.5,
          stroke: typeColor ?? "hsl(var(--muted-foreground) / 0.5)",
          strokeOpacity: isActive || isFlowing ? 1 : 0.75,
          ...(isFlowing
            ? {
                strokeWidth: 2,
                strokeDasharray: "5 5",
                animation: "dashdraw 0.5s linear infinite",
              }
            : {}),
          ...props.style,
        }}
      />
      {!readOnly && (
      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: "all",
          }}
          className="nodrag nopan"
        >
          <button
            type="button"
            aria-label="Delete connection"
            className="relative flex h-5 w-5 items-center justify-center rounded-full border bg-card text-muted-foreground transition-colors hover:border-destructive/60 hover:text-destructive coarse:after:absolute coarse:after:-inset-2.5 coarse:after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => {
              setEdges((edges) => edges.filter((edge) => edge.id !== props.id));
            }}
          >
            <XIcon size={10} strokeWidth={2} />
          </button>
        </div>
      </EdgeLabelRenderer>
      )}
    </>
  );
}

// Custom edges are memoised like nodes so canvas updates that do not touch
// this edge's props skip it
export default memo(DeletableEdge);

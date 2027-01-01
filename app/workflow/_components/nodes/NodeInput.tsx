import React, { useCallback } from "react";
import { cn } from "@/lib/utils";
import { TaskParam } from "@/types/TaskType";
import { Handle, Position, ReactFlowState, useStore } from "@xyflow/react";
import NodeParamField from "./NodeParamField";
import useFlowValidation from "@/components/hooks/useFlowValidation";
import { ColorForHandle } from "@/lib/workflow/task/colors";

interface Props {
  input: TaskParam;
  nodeId: string;
}

function NodeInput(props: Props) {
  const { input, nodeId } = props;
  const { invalidInputs } = useFlowValidation();
  const hasErrors = invalidInputs
    .find((input) => input.nodeId === nodeId)
    ?.inputs.find((i) => i === input.name);

  // Select a boolean instead of useEdges(): every edge change (adding,
  // selecting, deleting any edge) would otherwise re-render every input of
  // every node, including its param field
  const isConnected = useStore(
    useCallback(
      (state: ReactFlowState) =>
        state.edges.some(
          (edge) => edge.target === nodeId && edge.targetHandle === input.name
        ),
      [nodeId, input.name]
    )
  );
  return (
    <div
      className={cn(
        "relative flex w-full justify-start px-3 py-2.5",
        hasErrors && "bg-destructive/10"
      )}
    >
      <NodeParamField param={input} nodeId={nodeId} disabled={isConnected} />
      {!input.hideHandle && (
        <Handle
          id={input.name}
          isConnectable={!isConnected}
          type="target"
          position={Position.Left}
          title={input.type.toLowerCase().replace("_", " ")}
          className={cn(
            "nopan !-left-[5px] !h-2.5 !w-2.5 !rounded-full !border-2 !border-card",
            ColorForHandle[input.type]
          )}
        />
      )}
    </div>
  );
}

export default NodeInput;

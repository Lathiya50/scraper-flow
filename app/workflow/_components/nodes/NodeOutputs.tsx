"use client";
import { cn } from "@/lib/utils";
import { formatParamName } from "@/lib/format";
import { TaskParam } from "@/types/TaskType";
import { Handle, Position } from "@xyflow/react";
import { ColorForHandle } from "@/lib/workflow/task/colors";
import React from "react";

interface Props {
  children: React.ReactNode;
}
function NodeOutputs({ children }: Props) {
  return (
    <div className="flex flex-col divide-y border-t empty:hidden">
      {children}
    </div>
  );
}

export default NodeOutputs;

export function NodeOutput({ output }: { output: TaskParam }) {
  return (
    <div className="relative flex h-9 items-center justify-end px-3">
      <p className="text-xs text-muted-foreground">
        {formatParamName(output.name)}
      </p>
      <Handle
        id={output.name}
        type="source"
        position={Position.Right}
        title={output.type.toLowerCase().replace("_", " ")}
        className={cn(
          "nopan !-right-[5px] !h-2.5 !w-2.5 !rounded-full !border-2 !border-card",
          ColorForHandle[output.type]
        )}
      />
    </div>
  );
}

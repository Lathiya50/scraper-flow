"use client";
import React from "react";
import { TaskRegistry } from "@/lib/workflow/task/registry";
import { TaskType } from "@/types/TaskType";
import { CopyIcon, GripVerticalIcon, TrashIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import TooltipWrapper from "@/components/TooltipWrapper";
import { useReactFlow } from "@xyflow/react";
import { AppNode } from "@/types/appNode";
import { CreateFlowNode } from "@/lib/workflow/createFlowNode";
import { taskColor } from "@/lib/workflow/task/colors";
import { cn } from "@/lib/utils";
import { useFlowReadOnly } from "@/components/context/FlowReadOnlyContext";

interface Props {
  tastType: TaskType;
  nodeId: string;
}
function NodeHeader(props: Props) {
  const { tastType, nodeId } = props;
  const { deleteElements, getNode, addNodes } = useReactFlow();
  const task = TaskRegistry[tastType];
  const readOnly = useFlowReadOnly();
  return (
    <div className="flex h-10 items-center gap-2 border-b pl-3 pr-1">
      <task.icon
        size={16}
        strokeWidth={1.5}
        className={cn("shrink-0", taskColor(tastType).text)}
      />
      <p className="min-w-0 flex-1 truncate text-sm font-medium">
        {task.label}
      </p>
      <div className="flex shrink-0 items-center gap-0.5">
        {task.isEntryPoint && (
          <span className="mr-1 rounded-md bg-secondary px-1.5 py-0.5 text-[11px] text-muted-foreground">
            Entry point
          </span>
        )}
        <span
          className="mr-1 font-mono text-[11px] tabular-nums text-muted-foreground"
          aria-label={`${task.credits} credits`}
        >
          {task.credits} cr
        </span>
        {!task.isEntryPoint && !readOnly && (
          <>
            <TooltipWrapper content="Delete">
              <Button
                variant={"ghost"}
                size={"icon"}
                aria-label="Delete node"
                className="h-7 w-7 text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
                onClick={() => {
                  deleteElements({
                    nodes: [{ id: nodeId }],
                  });
                }}
              >
                <TrashIcon strokeWidth={1.5} />
              </Button>
            </TooltipWrapper>
            <TooltipWrapper content="Duplicate">
              <Button
                variant={"ghost"}
                size={"icon"}
                aria-label="Duplicate node"
                className="h-7 w-7 text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
                onClick={() => {
                  const node = getNode(nodeId) as AppNode;
                  const newX = node.position.x;
                  const newY = node.position.y + node.measured?.height! + 20;
                  const newNode = CreateFlowNode(node.data.type, {
                    x: newX,
                    y: newY,
                  });
                  // Keep the values the user entered (a copy, not shared)
                  newNode.data.inputs = { ...node.data.inputs };
                  addNodes([newNode]);
                }}
              >
                <CopyIcon strokeWidth={1.5} />
              </Button>
            </TooltipWrapper>
          </>
        )}
        {!readOnly && (
          <Button
            variant={"ghost"}
            size={"icon"}
            aria-label="Drag node"
            className="drag-handle nopan h-7 w-7 cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing [&_svg]:size-3.5"
          >
            <GripVerticalIcon strokeWidth={1.5} />
          </Button>
        )}
      </div>
    </div>
  );
}

export default NodeHeader;

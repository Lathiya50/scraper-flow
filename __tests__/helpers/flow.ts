import { AppNode } from "@/types/appNode";
import { TaskType } from "@/types/TaskType";
import { Edge } from "@xyflow/react";

export const node = (
  id: string,
  type: TaskType,
  inputs: Record<string, string> = {}
): AppNode => ({ id, position: { x: 0, y: 0}, data: { type, inputs } });

/** edge("a.Html", "b.Html") connects output Html of a to input Html of b. */
export const edge = (from: string, to: string): Edge => {
  const [source, sourceHandle] = from.split(".");
  const [target, targetHandle] = to.split(".");
  return { id: `${from}-${to}`, source, sourceHandle, target, targetHandle };
};

export const launch = (id = "launch") =>
  node(id, TaskType.LAUNCH_BROWSER, { "Website Url": "https://example.com" });

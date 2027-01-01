"use server";

import { CreateFlowNode } from "@/lib/workflow/createFlowNode";
import { createUserWorkflow } from "@/lib/workflow/createUserWorkflow";
import {
  createWorkflowSchema,
  createWorkflowSchemaType,
} from "@/schema/workflow";
import { AppNode } from "@/types/appNode";
import { TaskType } from "@/types/TaskType";
import { auth } from "@clerk/nextjs/server";
import { Edge } from "@xyflow/react";
import { redirect } from "next/navigation";

// Server action errors are hidden from the browser in production, so a name
// clash or the workflow limit is returned as a value the dialog can show instead of thrown.
export async function CreateWorkFlow(form: createWorkflowSchemaType) {
  const { success, data } = createWorkflowSchema.safeParse(form);
  if (!success) {
    throw new Error("Invalid form data");
  }
  const { userId } = await auth();
  if (!userId) {
    throw new Error("unauthorized");
  }

  const initialFlow: { nodes: AppNode[]; edges: Edge[] } = {
    nodes: [],
    edges: [],
  };
  initialFlow.nodes.push(CreateFlowNode(TaskType.LAUNCH_BROWSER));

  const result = await createUserWorkflow({
    userId,
    name: data.name,
    description: data.description,
    definition: JSON.stringify(initialFlow),
  });
  if (result.error !== undefined) {
    return { error: result.error };
  }
  redirect(`/workflow/editor/${result.id}`);
}

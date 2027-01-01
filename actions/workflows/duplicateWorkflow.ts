"use server";

import prisma from "@/lib/prisma";
import { createUserWorkflow } from "@/lib/workflow/createUserWorkflow";
import {
  duplicateWorkflowSchema,
  duplicateWorkflowSchemaType,
} from "@/schema/workflow";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

// Server action errors are hidden from the browser in production, so a name
// clash or the workflow limit is returned as a value the dialog can show instead of thrown.
export async function DuplicateWorkflow(form: duplicateWorkflowSchemaType) {
  const { success, data } = duplicateWorkflowSchema.safeParse(form);
  if (!success) {
    throw new Error("Invalid form data");
  }
  const { userId } = await auth();
  if (!userId) {
    throw new Error("unauthorized");
  }
  const sourceWorkflow = await prisma.workflow.findUnique({
    where: { id: data.workflowId, userId },
  });

  if (!sourceWorkflow) {
    throw new Error("Workflow not found");
  }
  const result = await createUserWorkflow({
    userId,
    name: data.name,
    description: data.description,
    definition: sourceWorkflow.definition,
  });
  if (result.error !== undefined) {
    return { error: result.error };
  }
  revalidatePath("/workflows");
}

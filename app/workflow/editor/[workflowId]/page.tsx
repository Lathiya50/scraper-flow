import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import React from "react";
import Editor from "../../_components/Editor";

// Runs started from the editor continue in this function after the response
export const maxDuration = 300; // Vercel Hobby maximum, needs "fluid" in vercel.json

async function EditorPage({ params }: { params: { workflowId: string } }) {
  const { workflowId } = params;
  const { userId } = await auth();

  if (!userId) {
    return <div>Unauthorized</div>;
  }

  const workflow = await prisma.workflow.findFirst({
    where: {
      id: workflowId,
      userId,
    },
  });

  if (!workflow) {
    notFound();
  }

  return <Editor workflow={workflow} />;
}

export default EditorPage;

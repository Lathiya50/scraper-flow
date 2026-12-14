"use client";
import React, { useState } from "react";
import useExecutionPlan from "@/components/hooks/useExecutionPlan";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { useReactFlow } from "@xyflow/react";
import { UploadIcon } from "lucide-react";
import { PublishWorkflow } from "@/actions/workflows/PublishWorkflow";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { TaskRegistry } from "@/lib/workflow/task/registry";
import ConfirmActionDialog from "@/components/ConfirmActionDialog";

export default function PublishBtn({ workflowId }: { workflowId: string }) {
  const generate = useExecutionPlan();
  const { toObject } = useReactFlow();
  const [open, setOpen] = useState(false);
  const [credits, setCredits] = useState(0);

  const router = useRouter();
  const mutation = useMutation({
    mutationFn: PublishWorkflow,
    onSuccess: () => {
      toast.success("Workflow published", { id: workflowId });
      setOpen(false);
      // Re-fetch the editor page so `isPublished` (and the topbar buttons)
      // reflect the new workflow status.
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message, { id: workflowId });
    },
  });

  return (
    <>
      <Button
        variant={"outline"}
        size={"sm"}
        disabled={mutation.isPending}
        onClick={() => {
          // Validate first, so problems show on the canvas before the dialog
          const plan = generate();
          if (!plan) return;
          setCredits(
            plan
              .flatMap((phase) => phase.nodes)
              .reduce((sum, n) => sum + TaskRegistry[n.data.type].credits, 0)
          );
          setOpen(true);
        }}
      >
        <UploadIcon size={14} strokeWidth={1.5} />
        Publish
      </Button>
      <ConfirmActionDialog
        open={open}
        onOpenChange={setOpen}
        icon={UploadIcon}
        tone="green"
        title="Publish workflow"
        description="Publishing saves the current steps and makes this workflow ready to run on a schedule"
        points={[
          `Each run uses ${credits} credits`,
          "You can set a schedule from the Workflows page",
          "To change its steps later, unpublish it first",
        ]}
        confirmLabel="Publish"
        pendingLabel="Publishing"
        isPending={mutation.isPending}
        onConfirm={() =>
          mutation.mutate({
            id: workflowId,
            flowDefinition: JSON.stringify(toObject()),
          })
        }
      />
    </>
  );
}

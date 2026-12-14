"use client";
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { DownloadIcon } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { UnpublishWorkflow } from "@/actions/workflows/UnpublishWorkflow";
import ConfirmActionDialog from "@/components/ConfirmActionDialog";

export default function UnpublishBtn({ workflowId }: { workflowId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const mutation = useMutation({
    mutationFn: UnpublishWorkflow,
    onSuccess: () => {
      toast.success("Workflow unpublished", { id: workflowId });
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
        onClick={() => setOpen(true)}
      >
        <DownloadIcon size={14} strokeWidth={1.5} />
        Unpublish
      </Button>
      <ConfirmActionDialog
        open={open}
        onOpenChange={setOpen}
        icon={DownloadIcon}
        tone="amber"
        title="Unpublish workflow"
        description="The workflow goes back to a draft so you can edit its steps"
        points={[
          "Scheduled runs stop until you publish it again",
          "Past runs and their logs are kept",
        ]}
        confirmLabel="Unpublish"
        pendingLabel="Unpublishing"
        isPending={mutation.isPending}
        onConfirm={() => mutation.mutate(workflowId)}
      />
    </>
  );
}

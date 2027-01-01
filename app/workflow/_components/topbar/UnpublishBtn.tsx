"use client";
import React, { useRef, useState } from "react";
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
  // Set at once, unlike isPending: the second click of a double click would
  // fail because the workflow is no longer published
  const unpublishing = useRef(false);
  const mutation = useMutation({
    mutationFn: UnpublishWorkflow,
    onSuccess: () => {
      toast.success("Workflow unpublished", { id: workflowId });
      setOpen(false);
      // Re-fetch the editor page so `isPublished` (and the topbar buttons)
      // reflect the new workflow status.
      router.refresh();
    },
    // Thrown messages are replaced by a generic one in production
    onError: () => {
      toast.error("Could not unpublish the workflow, try again", {
        id: workflowId,
      });
    },
    onSettled: () => {
      unpublishing.current = false;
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
        <span className="max-sm:sr-only">Unpublish</span>
      </Button>
      <ConfirmActionDialog
        open={open}
        onOpenChange={setOpen}
        icon={DownloadIcon}
        title="Unpublish workflow"
        description="The workflow goes back to a draft so you can edit its steps"
        points={[
          "Scheduled runs stop until you publish it again",
          "Past runs and their logs are kept",
        ]}
        confirmLabel="Unpublish"
        pendingLabel="Unpublishing"
        isPending={mutation.isPending}
        onConfirm={() => {
          if (unpublishing.current) return;
          unpublishing.current = true;
          mutation.mutate(workflowId);
        }}
      />
    </>
  );
}

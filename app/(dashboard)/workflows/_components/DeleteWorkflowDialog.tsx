"use client";
import React from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { DeleteWorkflow } from "@/actions/workflows/deleteWorkflow";
import ConfirmDeleteDialog from "@/components/ConfirmDeleteDialog";

interface Props {
  workflowId: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  workflowName: string;
  returnFocusRef: React.RefObject<HTMLElement>;
}
function DeleteWorkflowDialog(props: Props) {
  const { open, setOpen, workflowName, workflowId, returnFocusRef } = props;

  const deleteMutation = useMutation({
    mutationFn: DeleteWorkflow,
    onSuccess: () => {
      toast.success(`Deleted ${workflowName}`, { id: workflowId });
      setOpen(false);
    },
    onError: () => {
      toast.error("Could not delete the workflow, try again", {
        id: workflowId,
      });
    },
  });

  return (
    <ConfirmDeleteDialog
      open={open}
      onOpenChange={setOpen}
      kind="workflow"
      name={workflowName}
      consequences={[
        "All its steps and settings",
        "Its run history, logs and schedule",
      ]}
      isPending={deleteMutation.isPending}
      returnFocusRef={returnFocusRef}
      onConfirm={() => deleteMutation.mutate(workflowId)}
    />
  );
}

export default DeleteWorkflowDialog;

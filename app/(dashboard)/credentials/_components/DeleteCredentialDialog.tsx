"use client";
import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { TrashIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import TooltipWrapper from "@/components/TooltipWrapper";
import { DeleteCredential } from "@/actions/credentials/deleteCredential";
import ConfirmDeleteDialog from "@/components/ConfirmDeleteDialog";

interface Props {
  name: string;
}
function DeleteCredentialDialog({ name }: Props) {
  const [open, setOpen] = React.useState(false);
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  const queryClient = useQueryClient();
  const deleteMutation = useMutation({
    mutationFn: DeleteCredential,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["credentials-for-user"] });
      toast.success(`Deleted ${name}`, { id: name });
      setOpen(false);
    },
    onError: () => {
      toast.error("Could not delete the credential, try again", { id: name });
    },
  });

  return (
    <>
      <TooltipWrapper content="Delete">
        <Button
          ref={buttonRef}
          variant="ghost"
          size={"icon"}
          className="h-8 w-8 coarse:size-10 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Delete ${name}`}
          onClick={() => setOpen(true)}
        >
          <TrashIcon strokeWidth={1.5} />
        </Button>
      </TooltipWrapper>
      <ConfirmDeleteDialog
        open={open}
        onOpenChange={setOpen}
        kind="credential"
        name={name}
        consequences={[
          "The stored value is erased",
          "Workflows that use it will fail at the step that needs it",
        ]}
        returnFocusRef={buttonRef}
        isPending={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(name)}
      />
    </>
  );
}

export default DeleteCredentialDialog;

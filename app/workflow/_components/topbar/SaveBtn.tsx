import { UpdateWorkflow } from "@/actions/workflows/updateWorkflow";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { useReactFlow } from "@xyflow/react";
import { CheckIcon } from "lucide-react";
import React from "react";
import { toast } from "sonner";

function SaveBtn({ workflowId }: { workflowId: string }) {
  const { toObject } = useReactFlow();

  const saveMutation = useMutation({
    mutationFn: UpdateWorkflow,
    onSuccess: () => {
      toast.success("Workflow saved", {
        id: "save-workflow",
      });
    },
    onError: () => {
      toast.error("Failed to save workflow", {
        id: "save-workflow",
      });
    },
  });
  return (
    <Button
      disabled={saveMutation.isPending}
      variant={"outline"}
      size={"sm"}
      onClick={() => {
        const workflowDefinition = JSON.stringify(toObject());
        toast.loading("Saving workflow…", { id: "save-workflow" });
        saveMutation.mutate({
          id: workflowId,
          definition: workflowDefinition,
        });
      }}
    >
      <CheckIcon size={14} strokeWidth={1.5} />
      Save
    </Button>
  );
}

export default SaveBtn;

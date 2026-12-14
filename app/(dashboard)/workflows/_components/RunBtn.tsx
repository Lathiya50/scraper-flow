"use client";

import { RunWorkflow } from "@/actions/workflows/runWorkflow";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { PlayIcon } from "lucide-react";
import React from "react";
import { toast } from "sonner";

function RunBtn({ workflowId }: { workflowId: string }) {
  const mutation = useMutation({
    mutationFn: RunWorkflow,
    onSuccess: (data) => {
      if (data?.error) {
        toast.error(data.error, { id: workflowId });
        return;
      }
      toast.success("Workflow started successfully", { id: workflowId });
    },
    onError: (error) => {
      toast.error(error.message, { id: workflowId });
    },
  });
  return (
    <Button
      variant={"outline"}
      size={"sm"}
      disabled={mutation.isPending}
      onClick={() => {
        toast.loading("Starting run...", { id: workflowId });
        mutation.mutate({ workflowId });
      }}
    >
      <PlayIcon strokeWidth={1.5} className="text-muted-foreground" />
      Run
    </Button>
  );
}

export default RunBtn;

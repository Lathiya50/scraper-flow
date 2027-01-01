"use client";

import { RunWorkflow } from "@/actions/workflows/runWorkflow";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { PlayIcon } from "lucide-react";
import React, { useRef } from "react";
import { toast } from "sonner";

function RunBtn({ workflowId }: { workflowId: string }) {
  // Set at once, unlike isPending: a double click would otherwise start, and
  // charge for, two runs. Stays set after a successful start because the page
  // is leaving for the run
  const starting = useRef(false);
  const mutation = useMutation({
    mutationFn: RunWorkflow,
    onSuccess: (data) => {
      if (data?.error) {
        starting.current = false;
        toast.error(data.error, { id: workflowId });
        return;
      }
      toast.success("Workflow started successfully", { id: workflowId });
    },
    // Thrown messages are replaced by a generic one in production
    onError: () => {
      starting.current = false;
      toast.error("Could not start the run, try again", { id: workflowId });
    },
  });
  return (
    <Button
      variant={"outline"}
      size={"sm"}
      className="coarse:h-10"
      disabled={
        mutation.isPending || (mutation.isSuccess && !mutation.data?.error)
      }
      onClick={() => {
        if (starting.current) return;
        starting.current = true;
        toast.loading("Starting run…", { id: workflowId });
        mutation.mutate({ workflowId });
      }}
    >
      <PlayIcon strokeWidth={1.5} className="text-muted-foreground" />
      Run
    </Button>
  );
}

export default RunBtn;

"use client";
import React from "react";
import { RunWorkflow } from "@/actions/workflows/runWorkflow";
import useExecutionPlan from "@/components/hooks/useExecutionPlan";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { useReactFlow } from "@xyflow/react";
import { Loader2Icon, PlayIcon } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useLiveExecution } from "@/components/context/LiveExecutionContext";

function ExecuteBtn({
  workflowId,
  isPublished = false,
}: {
  workflowId: string;
  isPublished?: boolean;
}) {
  const generate = useExecutionPlan();
  const { toObject } = useReactFlow();
  const router = useRouter();
  const live = useLiveExecution();

  const mutation = useMutation({
    mutationFn: RunWorkflow,
    onSuccess: (data) => {
      if (data && "error" in data && data.error) {
        toast.error(data.error, { id: "flow-execution" });
        return;
      }
      const executionId =
        data && "executionId" in data ? data.executionId : undefined;
      if (!executionId) return;
      live?.start(executionId);
      toast.success("Execution started", {
        id: "flow-execution",
        description: "Watch each step run on the canvas",
        action: {
          label: "View run",
          onClick: () =>
            router.push(`/workflow/runs/${workflowId}/${executionId}`),
        },
      });
    },
    onError: (error) => {
      toast.error(error.message, { id: "flow-execution" });
    },
  });

  const busy = mutation.isPending || !!live?.isActive;

  return (
    <Button
      size={"sm"}
      disabled={busy}
      onClick={async () => {
        // Published workflows run their stored execution plan on the server,
        // so only drafts are validated from the canvas here
        if (!isPublished && !generate()) {
          return;
        }
        mutation.mutate({
          workflowId,
          flowDefinition: JSON.stringify(toObject()),
          stayInEditor: true,
        });
      }}
    >
      {busy ? (
        <Loader2Icon size={14} strokeWidth={1.5} className="animate-spin" />
      ) : (
        <PlayIcon size={14} strokeWidth={1.5} className="fill-current" />
      )}
      {busy ? "Running" : "Execute"}
    </Button>
  );
}

export default ExecuteBtn;

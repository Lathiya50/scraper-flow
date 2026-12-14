import {
  FlowToExecutionPlan,
  FlowToExecutionPlanValidationError,
} from "@/lib/workflow/executionPlan";
import { AppNode } from "@/types/appNode";
import { useReactFlow } from "@xyflow/react";
import { useCallback } from "react";
import useFlowValidation from "./useFlowValidation";
import { toast } from "sonner";

const useExecutionPlan = () => {
  const { toObject } = useReactFlow();
  const { invalidInputs, setInvalidInputs, clearErrors } = useFlowValidation();
  const hasInvalidInputs = invalidInputs.length > 0;

  const handleError = useCallback(
    (error: any) => {
      switch (error.type) {
        case FlowToExecutionPlanValidationError.NO_ENTRY_POINT:
          toast.error("No entry point found");
          break;
        case FlowToExecutionPlanValidationError.INVALID_INPUTS:
          toast.error("Not all inputs are valid");
          setInvalidInputs(error.invalidElements || []);
          break;
        default:
          toast.error("something went wrong");
          break;
      }
    },
    [setInvalidInputs]
  );

  const generateExecutionPlan = useCallback(() => {
    const { nodes, edges } = toObject();
    const { executionPlan, error } = FlowToExecutionPlan(
      nodes as AppNode[],
      edges
    );
    if (error) {
      handleError(error);
      return null;
    }
    // clearErrors() always sets a fresh [] which re-renders every node card
    // and input on the canvas; skip it when there is nothing to clear
    if (hasInvalidInputs) clearErrors();

    return executionPlan;
  }, [toObject, handleError, clearErrors, hasInvalidInputs]);
  return generateExecutionPlan;
};

export default useExecutionPlan;

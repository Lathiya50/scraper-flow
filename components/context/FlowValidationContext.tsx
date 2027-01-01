import { AppNodeMissingInputs } from "@/types/appNode";
import {
  createContext,
  Dispatch,
  SetStateAction,
  useCallback,
  useMemo,
  useState,
} from "react";

type FlowValidationContextType = {
  invalidInputs: AppNodeMissingInputs[];
  setInvalidInputs: Dispatch<SetStateAction<AppNodeMissingInputs[]>>;
  clearErrors: () => void;
  // Drop the error of one input once it gets a value or a connection
  clearInputError: (nodeId: string, inputName: string) => void;
};

export const FlowValidationContext =
  createContext<FlowValidationContextType | null>(null);

export function FlowValidationContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [invalidInputs, setInvalidInputs] = useState<AppNodeMissingInputs[]>(
    []
  );

  // Keep the previous (empty) array when there is nothing to clear, so
  // consumers don't re-render for a no-op
  const clearErrors = useCallback(() => {
    setInvalidInputs((prev) => (prev.length === 0 ? prev : []));
  }, []);

  const clearInputError = useCallback((nodeId: string, inputName: string) => {
    setInvalidInputs((prev) => {
      const isInvalid = prev.some(
        (n) => n.nodeId === nodeId && n.inputs.includes(inputName)
      );
      if (!isInvalid) return prev;
      return prev
        .map((n) =>
          n.nodeId === nodeId
            ? { ...n, inputs: n.inputs.filter((i) => i !== inputName) }
            : n
        )
        .filter((n) => n.inputs.length > 0);
    });
  }, []);

  // A stable value: every node reads this context, so a new object on each
  // provider render would re-render the whole canvas
  const value = useMemo(
    () => ({ invalidInputs, setInvalidInputs, clearErrors, clearInputError }),
    [invalidInputs, clearErrors, clearInputError]
  );

  return (
    <FlowValidationContext.Provider value={value}>
      {children}
    </FlowValidationContext.Provider>
  );
}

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

  // A stable value: every node reads this context, so a new object on each
  // provider render would re-render the whole canvas
  const value = useMemo(
    () => ({ invalidInputs, setInvalidInputs, clearErrors }),
    [invalidInputs, clearErrors]
  );

  return (
    <FlowValidationContext.Provider value={value}>
      {children}
    </FlowValidationContext.Provider>
  );
}

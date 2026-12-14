"use client";
import { createContext, useContext } from "react";

// True while the editor shows a published workflow. Published runs use the
// stored definition, so canvas edits would be silently lost: nodes, edges and
// params are shown read-only instead.
const FlowReadOnlyContext = createContext(false);

export const FlowReadOnlyProvider = FlowReadOnlyContext.Provider;

export function useFlowReadOnly() {
  return useContext(FlowReadOnlyContext);
}

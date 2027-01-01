"use client";

import { GetWorkflowExecutionWithPhases } from "@/actions/workflows/getWorkflowExecutionWithPhase";
import {
  ExecutionPhaseStatus,
  WorkflowExecutionStatus,
} from "@/types/workflow";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

export type LiveNodeStatus = "queued" | "running" | "done" | "failed";

type LiveExecutionContextType = {
  executionId: string | null;
  executionStatus: WorkflowExecutionStatus | null;
  nodeStatus: Record<string, LiveNodeStatus>;
  isActive: boolean;
  start: (executionId: string) => void;
  clear: () => void;
};

const LiveExecutionContext = createContext<LiveExecutionContextType | null>(
  null
);

type NodeStatusMap = Record<string, LiveNodeStatus>;
const EMPTY_NODE_STATUS: NodeStatusMap = {};

// Per-node status store: canvas nodes and edges subscribe to their own entry
// (useLiveNodeStatus) instead of the whole context, so a status change on one
// step re-renders only that step and the edges into it.
function createNodeStatusStore() {
  let snapshot: NodeStatusMap = EMPTY_NODE_STATUS;
  const listeners = new Set<() => void>();
  return {
    get: () => snapshot,
    set(next: NodeStatusMap) {
      if (next === snapshot) return;
      snapshot = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
type NodeStatusStore = ReturnType<typeof createNodeStatusStore>;
const NodeStatusStoreContext = createContext<NodeStatusStore | null>(null);
const noopSubscribe = () => () => {};

function toNodeStatus(status: string): LiveNodeStatus {
  switch (status) {
    case ExecutionPhaseStatus.RUNNING:
      return "running";
    case ExecutionPhaseStatus.COMPLETED:
      return "done";
    case ExecutionPhaseStatus.FAILED:
      return "failed";
    default:
      return "queued";
  }
}

export function LiveExecutionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [executionId, setExecutionId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["execution", executionId],
    queryFn: () => GetWorkflowExecutionWithPhases(executionId!),
    enabled: !!executionId,
    refetchInterval: (q) => {
      // Stop when the run cannot be loaded at all (e.g. it was deleted)
      if (q.state.data === null) return false;
      if (q.state.status === "error" && !q.state.data) return false;
      const status = q.state.data?.status;
      return status === WorkflowExecutionStatus.COMPLETED ||
        status === WorkflowExecutionStatus.FAILED
        ? false
        : 1000;
    },
  });

  const executionStatus =
    (query.data?.status as WorkflowExecutionStatus | undefined) ?? null;
  const failedToLoad = (query.isError && !query.data) || query.data === null;

  useEffect(() => {
    if (
      executionStatus === WorkflowExecutionStatus.COMPLETED ||
      executionStatus === WorkflowExecutionStatus.FAILED
    ) {
      queryClient.invalidateQueries({ queryKey: ["user-available-credits"] });
    }
  }, [executionStatus, queryClient]);

  // Each 1s poll returns a new `query.data` object (Date fields defeat
  // TanStack's structural sharing), so derive the map and then keep its
  // identity until the statuses themselves change. Phases come ordered by
  // number, so the serialised key is stable for equal content.
  const nodeStatusKey = useMemo(() => {
    if (!executionId) return "{}";
    const map: NodeStatusMap = {};
    for (const phase of query.data?.phases ?? []) {
      try {
        const node = JSON.parse(phase.node) as { id?: string };
        if (node.id) map[node.id] = toNodeStatus(phase.status);
      } catch {
        // ignore malformed phase node
      }
    }
    // A run can end with phases that never started (it failed, or a condition
    // skipped them). They stay "queued", which would look like they are still
    // waiting, so drop them.
    if (
      executionStatus === WorkflowExecutionStatus.FAILED ||
      executionStatus === WorkflowExecutionStatus.COMPLETED
    ) {
      for (const id of Object.keys(map)) {
        if (map[id] === "queued") delete map[id];
      }
    }
    return JSON.stringify(map);
  }, [executionId, query.data?.phases, executionStatus]);
  const nodeStatus = useMemo<NodeStatusMap>(
    () => (nodeStatusKey === "{}" ? EMPTY_NODE_STATUS : JSON.parse(nodeStatusKey)),
    [nodeStatusKey]
  );

  const [nodeStatusStore] = useState(createNodeStatusStore);
  useEffect(() => {
    nodeStatusStore.set(nodeStatus);
  }, [nodeStatusStore, nodeStatus]);

  const start = useCallback((id: string) => setExecutionId(id), []);
  const clear = useCallback(() => setExecutionId(null), []);

  const value = useMemo<LiveExecutionContextType>(
    () => ({
      executionId,
      executionStatus: executionId
        ? executionStatus ?? WorkflowExecutionStatus.PENDING
        : null,
      nodeStatus,
      isActive:
        !!executionId &&
        !failedToLoad &&
        executionStatus !== WorkflowExecutionStatus.COMPLETED &&
        executionStatus !== WorkflowExecutionStatus.FAILED,
      start,
      clear,
    }),
    [executionId, executionStatus, nodeStatus, failedToLoad, start, clear]
  );

  return (
    <LiveExecutionContext.Provider value={value}>
      <NodeStatusStoreContext.Provider value={nodeStatusStore}>
        {children}
      </NodeStatusStoreContext.Provider>
    </LiveExecutionContext.Provider>
  );
}

export function useLiveExecution() {
  return useContext(LiveExecutionContext);
}

// Live status of one canvas node; re-renders only when that node's status
// changes. Returns undefined outside a provider or when no run is shown.
export function useLiveNodeStatus(nodeId: string): LiveNodeStatus | undefined {
  const store = useContext(NodeStatusStoreContext);
  const getSnapshot = () => store?.get()[nodeId];
  return useSyncExternalStore(
    store ? store.subscribe : noopSubscribe,
    getSnapshot,
    getSnapshot
  );
}

"use client";
import { Workflow } from "@prisma/client";
import {
  addEdge,
  Background,
  BackgroundVariant,
  Connection,
  Controls,
  Edge,
  getOutgoers,
  OnBeforeDelete,
  ReactFlow,
  useEdgesState,
  useNodesInitialized,
  useNodesState,
  useReactFlow,
  useStoreApi,
  Viewport,
} from "@xyflow/react";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import "@xyflow/react/dist/style.css";
import { CreateFlowNode } from "@/lib/workflow/createFlowNode";
import { TaskType } from "@/types/TaskType";
import NodeComponent from "./nodes/NodeComponent";
import { AppNode } from "@/types/appNode";
import DeletableEdge from "./edges/DeletableEdge";
import useFlowValidation from "@/components/hooks/useFlowValidation";
import { TaskRegistry } from "@/lib/workflow/task/registry";
import { useMediaQuery } from "@/components/hooks/useMediaQuery";

interface Props {
  workflow: Workflow;
  // Published workflows run their stored definition, so the canvas is
  // read-only: edits here could never be saved
  isPublished?: boolean;
}

const nodeTypes = {
  Node: NodeComponent,
};

const edgeTypes = {
  default: DeletableEdge,
};
const snapGrid: [number, number] = [50, 50];

// React Flow marks draggable nodes and edges as "nopan", so one finger or a
// pinch that starts on a node does nothing, and on a phone nodes cover most of
// the canvas. Nodes only move by their grip, so on touch leave them out and
// keep "nopan" for handles, the grip and scrollable fields. React Flow puts
// the value in a CSS selector, `.${noPanClassName}`, so :not() works here.
const TOUCH_NO_PAN = "nopan:not(.react-flow__node):not(.react-flow__edge)";

function parseDefinition(definition: string): {
  nodes: AppNode[];
  edges: Edge[];
  viewport: Viewport | null;
} {
  try {
    const flow = JSON.parse(definition);
    if (!flow) return { nodes: [], edges: [], viewport: null };
    const { x = 0, y = 0, zoom = 1 } = flow.viewport ?? {};
    return {
      nodes: flow.nodes || [],
      edges: flow.edges || [],
      viewport: flow.viewport ? { x, y, zoom } : null,
    };
  } catch {
    return { nodes: [], edges: [], viewport: null };
  }
}

function FlowEditor(props: Props) {
  const { workflow, isPublished = false } = props;
  // Parse the saved flow once per mount. Save/Publish/Unpublish revalidate
  // the page, which hands us a new `workflow` object; re-applying it would
  // recreate every node (dropping measurements and selection) and snap the
  // viewport back, fighting the user's panning.
  const [initialFlow] = useState(() => parseDefinition(workflow.definition));
  const [nodes, setNodes, onNodesChange] = useNodesState<AppNode>(
    initialFlow.nodes
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(
    initialFlow.edges
  );
  const {
    setViewport,
    screenToFlowPosition,
    updateNodeData,
    fitView,
    getNodesBounds,
    getViewport,
  } = useReactFlow();
  const store = useStoreApi<AppNode, Edge>();
  const isTouch = useMediaQuery("(pointer: coarse)");
  // A full canvas of padding on each side leaves nodes unreadable on phones
  // and tablets
  const isCompact = useMediaQuery("(max-width: 1279px)");
  // Upright controls would cover half the canvas of a small phone or one
  // held sideways
  const isShort = useMediaQuery("(max-height: 600px)");
  const fitViewOptions = useMemo(
    () => (isCompact ? { padding: 0.1, maxZoom: 1 } : { padding: 1 }),
    [isCompact]
  );
  const { clearInputError } = useFlowValidation();

  // A saved viewport can leave nodes outside the canvas (it was saved at
  // another window size or with the task menu collapsed). Once the nodes are
  // measured, keep the saved view if it shows the whole workflow; otherwise
  // fit it once so nothing starts clipped.
  const nodesInitialized = useNodesInitialized();
  const checkedSavedViewport = useRef(false);
  useEffect(() => {
    if (!initialFlow.viewport || checkedSavedViewport.current) return;
    if (!nodesInitialized) return;
    const { width, height, nodes } = store.getState();
    if (!width || !height || nodes.length === 0) return;
    checkedSavedViewport.current = true;
    const bounds = getNodesBounds(nodes);
    const { x, y, zoom } = getViewport();
    const left = bounds.x * zoom + x;
    const top = bounds.y * zoom + y;
    const right = (bounds.x + bounds.width) * zoom + x;
    const bottom = (bounds.y + bounds.height) * zoom + y;
    if (left < 0 || top < 0 || right > width || bottom > height) {
      fitView(fitViewOptions);
    }
  }, [
    initialFlow.viewport,
    nodesInitialized,
    store,
    getNodesBounds,
    getViewport,
    fitView,
    fitViewOptions,
  ]);

  // Only reload if this instance is reused for a different workflow
  const loadedWorkflowId = useRef(workflow.id);
  useEffect(() => {
    if (loadedWorkflowId.current === workflow.id) return;
    loadedWorkflowId.current = workflow.id;
    const flow = parseDefinition(workflow.definition);
    setNodes(flow.nodes);
    setEdges(flow.edges);
    if (flow.viewport) setViewport(flow.viewport);
  }, [workflow.id, workflow.definition, setNodes, setEdges, setViewport]);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);
  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      if (isPublished) return;
      const taskType = event.dataTransfer.getData("application/reactflow");
      if (typeof taskType === undefined || !taskType) return;
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      const newNode = CreateFlowNode(taskType as TaskType, position);
      setNodes((nodes) => [...nodes, newNode]);
    },
    [screenToFlowPosition, setNodes, isPublished]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((edges) => addEdge({ ...connection, animated: true }, edges));
      const targetHandle = connection.targetHandle;
      if (!targetHandle) return;
      // Clear the typed value of the now-connected input. Reads the node from
      // the store instead of closing over `nodes`, so this handler keeps its
      // identity while nodes are dragged or edited.
      updateNodeData(connection.target, (node) => ({
        inputs: {
          ...(node.data as AppNode["data"]).inputs,
          [targetHandle]: "",
        },
      }));
      clearInputError(connection.target, targetHandle);
    },
    [setEdges, updateNodeData, clearInputError]
  );

  // The entry point (launch browser) cannot be added back from the task menu,
  // so keep keyboard deletes from removing it or the edges attached to it.
  const onBeforeDelete: OnBeforeDelete<AppNode, Edge> = useCallback(
    async ({ nodes: toDelete, edges: edgesToDelete }) => {
      const kept = new Set(
        toDelete
          .filter((node) => TaskRegistry[node.data.type]?.isEntryPoint)
          .map((node) => node.id)
      );
      if (kept.size === 0) return true;
      const nodesLeftToDelete = toDelete.filter((node) => !kept.has(node.id));
      const deletedIds = new Set(nodesLeftToDelete.map((node) => node.id));
      return {
        nodes: nodesLeftToDelete,
        // Still drop edges the user selected or whose other end is deleted
        edges: edgesToDelete.filter(
          (edge) =>
            edge.selected ||
            deletedIds.has(edge.source) ||
            deletedIds.has(edge.target)
        ),
      };
    },
    []
  );

  const isValidConnection = useCallback(
    (connection: Edge | Connection) => {
      if (connection.source === connection.target) return false;

      // Read the graph from the store at call time so this callback stays
      // stable instead of changing on every node/edge update
      const { nodes, edges } = store.getState();

      const source = nodes.find((node) => node.id === connection.source);
      const target = nodes.find((node) => node.id === connection.target);
      if (!source || !target) {
        console.error("invalid connection:some source or target not found");
        return false;
      }

      const sourceTask = TaskRegistry[source.data.type];
      const targetTask = TaskRegistry[target.data.type];

      const output = sourceTask.outputs.find(
        (output) => output.name === connection.sourceHandle
      );
      const input = targetTask.inputs.find(
        (input) => input.name === connection.targetHandle
      );

      if (!input || !output || input.type !== output.type) {
        console.error("invalid connection:input and output types do not match");
        return false;
      }

      const hasCycle = (node: AppNode, visited = new Set()) => {
        if (visited.has(node.id)) return false;

        visited.add(node.id);

        for (const outgoer of getOutgoers(node, nodes, edges)) {
          if (outgoer.id === connection.source) return true;
          if (hasCycle(outgoer, visited)) return true;
        }
      };
      const delectedCycle = hasCycle(target);

      return !delectedCycle;
    },
    [store]
  );

  return (
    <main className="h-full w-full bg-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onEdgesChange={onEdgesChange}
        onNodesChange={onNodesChange}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        snapToGrid
        snapGrid={snapGrid}
        // Restore the saved viewport on the first frame; only auto-fit (once,
        // after nodes are measured) when there is none
        defaultViewport={initialFlow.viewport ?? undefined}
        fitView={!initialFlow.viewport}
        fitViewOptions={fitViewOptions}
        // The default (0.5) is too close to fit a workflow on a phone
        minZoom={isCompact ? 0.1 : 0.2}
        noPanClassName={isTouch ? TOUCH_NO_PAN : "nopan"}
        // Would take the double tap that brings a step to full size (NodeCard)
        zoomOnDoubleClick={!isTouch}
        // A fitted workflow reaches the screen edges, where picking up a step
        // would start a fast pan and fling it away
        autoPanOnNodeDrag={!isTouch}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onConnect={onConnect}
        onBeforeDelete={onBeforeDelete}
        isValidConnection={isValidConnection}
        nodesDraggable={!isPublished}
        nodesConnectable={!isPublished}
        elementsSelectable={!isPublished}
        // null disables keyboard deletes; undefined keeps the default key
        deleteKeyCode={isPublished ? null : undefined}
      >
        <Controls
          position="bottom-left"
          orientation={isShort ? "horizontal" : "vertical"}
          fitViewOptions={fitViewOptions}
          // The lock toggle would re-enable dragging/connecting
          showInteractive={!isPublished}
        />
        <Background
          variant={BackgroundVariant.Dots}
          gap={16}
          size={1}
          color="hsl(var(--muted-foreground) / 0.28)"
        />
      </ReactFlow>
    </main>
  );
}

export default FlowEditor;

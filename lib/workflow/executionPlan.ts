import { AppNode, AppNodeMissingInputs } from "@/types/appNode";
import {
  WorkflowExecutionPlan,
  WorkflowExecutionPlanPhase,
} from "@/types/workflow";
import { Edge } from "@xyflow/react";
import { TaskRegistry } from "./task/registry";

// Far above any real workflow: one posted by hand could hold thousands of steps
const MAX_NODES = 100;
const MAX_EDGES = 500;
const MAX_DEFINITION_LENGTH = 256 * 1024;

export enum FlowToExecutionPlanValidationError {
  "NO_ENTRY_POINT",
  "INVALID_INPUTS",
  "MULTIPLE_ENTRY_POINTS",
  "TOO_LARGE",
}

/**
 * Parses a definition sent by the browser. Use it instead of JSON.parse before
 * planning or saving: it refuses one that is too large or has the wrong shape.
 */
export function parseFlowDefinition(definition: string): {
  nodes: AppNode[];
  edges: Edge[];
} {
  if (typeof definition !== "string") throw new Error("Invalid workflow");
  if (definition.length > MAX_DEFINITION_LENGTH) {
    throw new Error(
      `The workflow is too large (max ${MAX_DEFINITION_LENGTH / 1024} KB)`
    );
  }
  const flow = JSON.parse(definition);
  if (!Array.isArray(flow?.nodes) || !Array.isArray(flow?.edges)) {
    throw new Error("Invalid workflow");
  }
  if (flow.nodes.length > MAX_NODES || flow.edges.length > MAX_EDGES) {
    throw new Error(errorMessages[FlowToExecutionPlanValidationError.TOO_LARGE]);
  }
  return flow;
}

type FlowToExecutionPlanType = {
  executionPlan?: WorkflowExecutionPlan;
  error?: {
    type: FlowToExecutionPlanValidationError;
    invalidElements?: AppNodeMissingInputs[];
  };
};

const errorMessages: Record<FlowToExecutionPlanValidationError, string> = {
  [FlowToExecutionPlanValidationError.NO_ENTRY_POINT]:
    "The workflow has no Launch browser step",
  [FlowToExecutionPlanValidationError.INVALID_INPUTS]:
    "Some steps have missing inputs",
  [FlowToExecutionPlanValidationError.MULTIPLE_ENTRY_POINTS]:
    "A workflow can only have one Launch browser step",
  [FlowToExecutionPlanValidationError.TOO_LARGE]: `The workflow is too large (max ${MAX_NODES} steps and ${MAX_EDGES} connections)`,
};

/** Readable text for an error returned by FlowToExecutionPlan. */
export function getPlanErrorMessage(
  type: FlowToExecutionPlanValidationError
): string {
  return errorMessages[type];
}

export function FlowToExecutionPlan(
  nodes: AppNode[],
  edges: Edge[]
): FlowToExecutionPlanType {
  if (nodes.length > MAX_NODES || edges.length > MAX_EDGES) {
    return { error: { type: FlowToExecutionPlanValidationError.TOO_LARGE } };
  }
  const edgesByTarget = new Map<string, Edge[]>();
  for (const edge of edges) {
    const incoming = edgesByTarget.get(edge.target);
    if (incoming) incoming.push(edge);
    else edgesByTarget.set(edge.target, [edge]);
  }
  const incomingEdges = (node: AppNode) => edgesByTarget.get(node.id) ?? [];
  const nodeIds = new Set(nodes.map((node) => node.id));

  const entryPoints = nodes.filter(
    (node) => TaskRegistry[node.data.type].isEntryPoint
  );
  // The editor cannot create this, but a posted definition could: each one
  // would start another browser
  if (entryPoints.length > 1) {
    return {
      error: {
        type: FlowToExecutionPlanValidationError.MULTIPLE_ENTRY_POINTS,
      },
    };
  }
  const entryPoint = entryPoints[0];
  if (!entryPoint) {
    return {
      error: {
        type: FlowToExecutionPlanValidationError.NO_ENTRY_POINT,
      },
    };
  }
  const inputWithErrors: AppNodeMissingInputs[] = [];
  const planned = new Set<string>();

  const invalidInputs = getInvalidInputs(
    entryPoint,
    incomingEdges(entryPoint),
    planned
  );
  if (invalidInputs.length > 0) {
    inputWithErrors.push({
      nodeId: entryPoint.id,
      inputs: invalidInputs,
    });
  }
  const executionPlan: WorkflowExecutionPlan = [
    {
      phase: 1,
      nodes: [entryPoint],
    },
  ];
  planned.add(entryPoint.id);
  for (
    let phase = 2;
    phase <= nodes.length && planned.size < nodes.length;
    phase++
  ) {
    const nextPhase: WorkflowExecutionPlanPhase = {
      phase,
      nodes: [],
    };
    for (const currentNode of nodes) {
      if (planned.has(currentNode.id)) {
        continue;
      }
      const invalidInputs = getInvalidInputs(
        currentNode,
        incomingEdges(currentNode),
        planned
      );
      if (invalidInputs.length > 0) {
        // A connection to a deleted step never becomes ready: don't wait for it
        const incomersPlanned = incomingEdges(currentNode).every(
          (edge) => planned.has(edge.source) || !nodeIds.has(edge.source)
        );
        if (incomersPlanned) {
          // All incomers are planned but inputs are still invalid: the workflow is invalid
          console.error(
            "Invalid inputs found for node",
            currentNode.id,
            invalidInputs
          );
          inputWithErrors.push({
            nodeId: currentNode.id,
            inputs: invalidInputs,
          });
        } else {
          continue;
        }
      }
      nextPhase.nodes.push(currentNode);
    }

    for (const node of nextPhase.nodes) {
      planned.add(node.id);
    }
    executionPlan.push(nextPhase);
  }
  // Nodes that could never be scheduled (e.g. connected in a cycle) would
  // otherwise be dropped from the run without any error
  for (const node of nodes) {
    if (planned.has(node.id)) continue;
    if (inputWithErrors.some((item) => item.nodeId === node.id)) continue;
    const invalidInputs = getInvalidInputs(node, incomingEdges(node), planned);
    inputWithErrors.push({
      nodeId: node.id,
      inputs: invalidInputs,
    });
  }
  if (inputWithErrors.length > 0) {
    return {
      error: {
        type: FlowToExecutionPlanValidationError.INVALID_INPUTS,
        invalidElements: inputWithErrors,
      },
    };
  }
  return { executionPlan };
}

function getInvalidInputs(
  node: AppNode,
  incomingEdges: Edge[],
  planned: Set<string>
) {
  const invalidInputs = [];

  const inputs = TaskRegistry[node.data.type].inputs;
  for (const input of inputs) {
    const inputValue = node.data.inputs[input.name];
    const inputValueProvided = inputValue?.length > 0;
    if (inputValueProvided) {
      continue;
    }
    const inputLinkedToOutput = incomingEdges.find(
      (edge) => edge.targetHandle === input.name
    );
    const requiredInputProvidedByVisitedOutput =
      input.required &&
      inputLinkedToOutput &&
      planned.has(inputLinkedToOutput.source);

    if (requiredInputProvidedByVisitedOutput) {
      continue;
    } else if (!input.required) {
      if (!inputLinkedToOutput) {
        continue;
      }
      if (inputLinkedToOutput && planned.has(inputLinkedToOutput.source)) {
        continue;
      }
    }
    invalidInputs.push(input.name);
  }
  return invalidInputs;
}

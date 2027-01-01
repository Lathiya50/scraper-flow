import "server-only";
import prisma from "@/lib/prisma";
import {
  ExecutionPhaseStatus,
  WorkflowExecutionStatus,
} from "@/types/workflow";
import { ExecutionPhase } from "@prisma/client";
import { AppNode } from "@/types/appNode";
import { TaskRegistry } from "./task/registry";
import { TaskParamType, TaskType } from "@/types/TaskType";
import { ExecutorRegistry } from "./executor/registry";
import { Environment, ExecutionEnvironment } from "@/types/executor";
import { Browser, Page } from "puppeteer";
import { Browser as BrowserCore, Page as PageCore } from "puppeteer-core";
import { revalidatePath } from "next/cache";
import { Edge } from "@xyflow/react";
import { LogCollector } from "@/types/log";
import { createLogCollector } from "../log";

import { markExecutionFailed } from "./failExecution";
import { reserveRun, settleRun, startStep } from "./runLifecycle";
import { inputsToStore, logsToStore, outputsToStore } from "./stepStorage";
import { getCredentialValue } from "../credential/getCredentialValue";

export async function ExecutionWorkflow(executionId: string) {
  try {
    await runExecution(executionId);
  } catch (error) {
    // Whatever broke (missing execution, DB error, bad definition), the run
    // must not stay PENDING/RUNNING: the UI polls it until it finishes
    await markExecutionFailed(executionId);
    throw error;
  }
}

async function runExecution(executionId: string) {
  const execution = await prisma.workflowExecution.findUnique({
    where: { id: executionId },
    // Phases must run in plan order: later phases read outputs of earlier ones
    include: { phases: { orderBy: { number: "asc" } }, workflow: true },
  });
  if (!execution) throw new Error("execution not found");

  // Use the definition snapshot stored on the execution (a draft run stores the
  // unsaved editor flow there); fall back to the saved workflow definition.
  const executionDefinition = JSON.parse(execution.definition || "{}");
  const edges = (
    Array.isArray(executionDefinition.edges)
      ? executionDefinition.edges
      : JSON.parse(execution.workflow.definition).edges
  ) as Edge[];
  const environment: Environment = {
    phases: {},
  };

  let executionFailed = false;

  // From the phases this run will execute: workflow.creditsCost is 0 for drafts
  // and can be stale
  const totalCreditsRequired = execution.phases.reduce(
    (sum, phase) => {
      const node = JSON.parse(phase.node) as AppNode;
      return sum + (TaskRegistry[node.data.type]?.credits ?? 0);
    },
    0
  );

  const reservation = await reserveRun(
    executionId,
    execution.userId,
    totalCreditsRequired
  );
  // Already started or ended elsewhere: nothing to run or to fail here
  if (reservation === "not_pending") return;

  await initializeWorkflowExecution(executionId, execution.workflowId);
  await initializePhaseStatused(execution);

  if (reservation === "insufficient_credits") {
    await markExecutionFailed(executionId);
    if (execution.phases[0]) {
      await prisma.executionLog.create({
        data: {
          executionPhaseId: execution.phases[0].id,
          message: `The run did not start and was not charged: it needs ${totalCreditsRequired} credits, more than you have left`,
          logLevel: "error",
          timestamp: new Date(),
        },
      });
    }

    return;
  }

  try {
    // Within a phase, run conditionals before their siblings so a false
    // condition always gates the whole phase, whatever order the DB returned
    const isGate = (phase: ExecutionPhase) =>
      (JSON.parse(phase.node) as AppNode).data.type ===
      TaskType.CONDITIONAL_LOGIC;
    const orderedPhases = execution.phases
      .map((phase) => ({ phase, gate: isGate(phase) }))
      .sort(
        (a, b) =>
          a.phase.number - b.phase.number || Number(b.gate) - Number(a.gate)
      );
    // Plan phase number in which a task asked to stop the run
    let stopAfterPhase: number | undefined;
    for (const { phase, gate } of orderedPhases) {
      // Other conditionals of that phase still run; its other nodes and all
      // later phases are left PENDING (shown as skipped), uncharged
      if (
        stopAfterPhase !== undefined &&
        (phase.number > stopAfterPhase || !gate)
      ) {
        break;
      }
      const success = await execitopnWorkflowPhase(
        phase,
        environment,
        edges,
        execution.userId
      );
      if (!success) {
        executionFailed = true;
        break;
      }
      if (environment.stopRequested && stopAfterPhase === undefined) {
        stopAfterPhase = phase.number;
      }
    }
  } catch (error) {
    // An unexpected error (DB, executor throw) must not leave the execution RUNNING
    console.error(`Workflow execution ${executionId} crashed:`, error);
    executionFailed = true;
  } finally {
    // Always close the browser, even when a phase threw
    await cleanupEnvironment(environment);
  }

  // Does nothing if the run was ended meanwhile (time limit, workflow deleted)
  await settleRun(
    executionId,
    executionFailed
      ? WorkflowExecutionStatus.FAILED
      : WorkflowExecutionStatus.COMPLETED
  );

  try {
    revalidatePath("/workflows/runs");
  } catch (error) {
    // revalidatePath can throw when called outside a request scope (background run)
    console.error("Failed to revalidate runs path:", error);
  }
}

async function initializeWorkflowExecution(
  executionId: string,
  workflowId: string
) {
  await prisma.workflow.update({
    where: { id: workflowId },
    data: {
      lastRunAt: new Date(),
      lastRunId: executionId,
      lastRunStatus: WorkflowExecutionStatus.RUNNING,
      // nextRunAt is not touched here: the cron route advances it when it
      // claims a scheduled run, and manual runs must not move the schedule
    },
  });
}

async function initializePhaseStatused(execution: any) {
  await prisma.executionPhase.updateMany({
    where: {
      id: {
        in: execution.phases.map((phase: any) => phase.id),
      },
    },
    data: { status: ExecutionPhaseStatus.PENDING },
  });
}

async function execitopnWorkflowPhase(
  phase: ExecutionPhase,
  environment: Environment,
  edges: Edge[],
  userId: string
) {
  const logCollector = createLogCollector();
  const node = JSON.parse(phase.node) as AppNode;
  await setupEnvironmentForPhase(node, environment, edges, userId);
  const creditsRequired = TaskRegistry[node.data.type].credits;
  const started = await startStep(
    phase.workflowExecutionId,
    phase.id,
    creditsRequired,
    inputsToStore(redactCredentialInputs(node, environment))
  );
  if (!started) return false;
  console.log(`Running task ${node.data.type} with ${creditsRequired} credits`);
  logCollector.info(
    `This step uses ${creditsRequired} ${creditsRequired === 1 ? "credit" : "credits"}`
  );

  const success = await executePhase(phase, node, environment, logCollector);
  await finalizePhase(
    phase.id,
    success,
    environment.phases[node.id].outputs,
    logCollector
  );
  return success;
}

async function finalizePhase(
  phaseId: string,
  success: boolean,
  outputs: any,
  logCollector: LogCollector
) {
  const status = success
    ? ExecutionPhaseStatus.COMPLETED
    : ExecutionPhaseStatus.FAILED;

  const { json, messages } = outputsToStore(filterSerializableOutputs(outputs));
  messages.forEach((message) => logCollector.warning(message));

  await prisma.executionPhase.update({
    where: { id: phaseId },
    data: {
      status,
      completedAt: new Date(),
      outputs: json,
      logs: {
        createMany: {
          data: logsToStore(logCollector.getAll()),
        },
      },
    },
    // Otherwise the whole row, outputs included, is sent back
    select: { id: true },
  });
}

function filterSerializableOutputs(outputs: any): any {
  if (!outputs || typeof outputs !== "object") {
    return outputs;
  }

  const filtered = { ...outputs };

  Object.keys(filtered).forEach((key) => {
    const value = filtered[key];
    if (value && typeof value === "object") {
      // Duck-typed check for puppeteer Page/Browser objects
      if (
        typeof value.evaluate === "function" ||
        typeof value.goto === "function" ||
        typeof value.close === "function" ||
        typeof value.newPage === "function" ||
        value.constructor?.name === "CDPPage" ||
        value.constructor?.name === "CDPBrowser" ||
        value.constructor?.name === "Page" ||
        value.constructor?.name === "Browser"
      ) {
        filtered[key] = "[Browser Instance - Not Serializable]";
      }
    }
  });

  return filtered;
}

async function executePhase(
  phase: ExecutionPhase,
  node: AppNode,
  environment: Environment,
  logCollector: LogCollector
): Promise<boolean> {
  const runFn = ExecutorRegistry[node.data.type];
  if (!runFn) {
    logCollector.error(`Executor not found for ${node.data.type}`);
    return false;
  }
  const executionEnvironment: ExecutionEnvironment<any> =
    createExecutionEnvironment(node, environment, logCollector);
  try {
    return await runFn(executionEnvironment);
  } catch (error) {
    // A throwing executor must fail the phase, not leave it RUNNING
    logCollector.error(
      `Task failed: ${error instanceof Error ? error.message : String(error)}`
    );
    return false;
  }
}

// Phase inputs are saved to the DB and shown in the run viewer: never store a
// decrypted credential there, only a marker.
function redactCredentialInputs(node: AppNode, environment: Environment) {
  const inputs = { ...environment.phases[node.id].inputs };
  for (const input of TaskRegistry[node.data.type].inputs) {
    if (input.type === TaskParamType.CREDENTIAL && input.name in inputs) {
      inputs[input.name] = "[credential hidden]";
    }
  }
  return inputs;
}

async function setupEnvironmentForPhase(
  node: AppNode,
  environment: Environment,
  edges: Edge[],
  userId: string
) {
  environment.phases[node.id] = {
    inputs: {},
    outputs: {},
  };
  const inputs = TaskRegistry[node.data.type].inputs;
  for (const input of inputs) {
    if (input.type === TaskParamType.BROWSER_INSTANCE) continue;
    const inputVal = node.data.inputs[input.name];
    if (inputVal) {
      if (input.type === TaskParamType.CREDENTIAL) {
        try {
          const credentialValue = await getCredentialValue(inputVal, userId);
          environment.phases[node.id].inputs[input.name] = credentialValue;
        } catch (error) {
          console.error(`Failed to resolve credential ${inputVal}: ${error}`);
          // Continue execution but with undefined credential - executor will handle the error
          environment.phases[node.id].inputs[input.name] = undefined;
        }
      } else {
        environment.phases[node.id].inputs[input.name] = inputVal;
      }
      continue;
    }

    const connectedEdge = edges.find(
      (edge) => edge.target === node.id && edge.targetHandle === input.name
    );
    if (!connectedEdge) {
      console.error(`Input not found for ${node.id} ${input.name}`);
      continue;
    }
    const outputValue =
      environment.phases[connectedEdge.source]?.outputs[
        connectedEdge.sourceHandle!
      ];
    environment.phases[node.id].inputs[input.name] = outputValue;
  }
}
function createExecutionEnvironment(
  node: AppNode,
  environment: Environment,
  logCollector: LogCollector
): ExecutionEnvironment<any> {
  return {
    getInput: (name: string) => environment?.phases[node.id]?.inputs[name],
    setOutput: (name: string, value: string) => {
      environment.phases[node.id].outputs[name] = value;
    },
    getBrowser: () => environment.browser,
    setBrowser: (browser: Browser | BrowserCore) =>
      (environment.browser = browser),

    getPage: () => environment.page,
    setPage: (page: Page | PageCore) => (environment.page = page),
    log: logCollector,
    stopRun: () => {
      environment.stopRequested = true;
    },
  };
}

async function cleanupEnvironment(environment: Environment) {
  if (environment.browser) {
    await environment.browser.close().catch((err) => {
      console.error("cannot closing browser", err);
    });
  }
}

import * as vm from "vm";

// A 25 MB download (the Download file limit) as base64 text
export const MAX_TEXT_LENGTH = 35 * 1024 * 1024;
export const MAX_HTML_LENGTH = 10 * 1024 * 1024;
const MAX_STEP_MS = 5000;

// Inputs can be connected values of any size, or not text at all in a posted
// definition
export function getSizeError(
  name: string,
  value: unknown,
  maxLength: number
): string | null {
  if (typeof value !== "string") return `${name} must be text`;
  if (value.length <= maxLength) return null;
  return `${name} is too large (max ${Math.round(maxLength / 1e6)} million characters)`;
}

const context = vm.createContext({ run: undefined as unknown });
const script = new vm.Script("run()");

// Runs synchronous work on scraped text and stops it when it takes too long: a
// slow selector or pattern would otherwise block every request on this server.
// vm is used only because it can interrupt running code, not as a sandbox.
export function runWithTimeLimit<T>(work: () => T, maxMs = MAX_STEP_MS): T {
  context.run = work;
  try {
    return script.runInContext(context, { timeout: maxMs }) as T;
  } catch (e: any) {
    if (e?.code === "ERR_SCRIPT_EXECUTION_TIMEOUT") {
      throw new Error(
        `This step took longer than ${maxMs / 1000} seconds. Use less data or a simpler selector`
      );
    }
    throw e;
  } finally {
    context.run = undefined;
  }
}

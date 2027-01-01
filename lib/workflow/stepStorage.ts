import { Log } from "@/types/log";

// What is kept of one step for the run page. The page loads a step's inputs,
// outputs and logs in one response, which Vercel (4.5 MB) and Prisma Accelerate
// (5 MB) refuse when larger. Later steps always receive the full values.
export const MAX_STORED_OUTPUT_BYTES = 4_000_000;
const MAX_STORED_INPUT_BYTES = 200_000;
const MAX_LOGS = 200;
const KEPT_LAST_LOGS = 50; // the reason a step failed comes last
const MAX_LOG_LENGTH = 2000;

const jsonBytes = (value: unknown) =>
  Buffer.byteLength(JSON.stringify(value) ?? "");
const megabytes = (bytes: number) => `${(bytes / 1_000_000).toFixed(1)} MB`;

/** Inputs as stored: one that is too large is replaced by a note. */
export function inputsToStore(inputs: Record<string, unknown>): string {
  let left = MAX_STORED_INPUT_BYTES;
  const stored: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(inputs)) {
    const size = jsonBytes(value);
    if (size > left) {
      stored[name] = `[${megabytes(size)}, too large to show here. See the step it came from]`;
      continue;
    }
    stored[name] = value;
    left -= size;
  }
  return JSON.stringify(stored);
}

/** Outputs as stored, and a message for the step's log for each one left out. */
export function outputsToStore(outputs: Record<string, unknown>): {
  json: string;
  messages: string[];
} {
  let left = MAX_STORED_OUTPUT_BYTES;
  const stored: Record<string, unknown> = {};
  const messages: string[] = [];
  for (const [name, value] of Object.entries(outputs)) {
    const size = jsonBytes(value) + jsonBytes(name) + 2;
    if (size > left) {
      messages.push(
        `"${name}" was not saved: it is ${megabytes(size)}, and a step can save up to ${megabytes(MAX_STORED_OUTPUT_BYTES)}. Later steps still received it, but it cannot be viewed or downloaded here`
      );
      continue;
    }
    stored[name] = value;
    left -= size;
  }
  return { json: JSON.stringify(stored), messages };
}

export function logsToStore(logs: Log[]) {
  const dropped = logs.length - MAX_LOGS;
  const kept =
    dropped > 0
      ? [
          ...logs.slice(0, MAX_LOGS - KEPT_LAST_LOGS),
          {
            level: "info" as const,
            timestamp: logs[MAX_LOGS - KEPT_LAST_LOGS].timestamp,
            message: `${dropped} log lines left out`,
          },
          ...logs.slice(-KEPT_LAST_LOGS),
        ]
      : logs;
  return kept.map((log) => {
    const message = log.message.replace(/\0/g, "");
    return {
      // Postgres refuses NUL characters and lone surrogates (an emoji cut in
      // half), which would crash a run whose task succeeded
      message: Buffer.from(
        message.length > MAX_LOG_LENGTH
          ? `${message.slice(0, MAX_LOG_LENGTH)}… (cut, ${message.length} characters)`
          : message
      ).toString(),
      logLevel: log.level,
      timestamp: log.timestamp,
    };
  });
}

import { ExecutionEnvironment } from "@/types/executor";
import { WaitDelayTask } from "../task/WaitDelay";

// Keeps a run (and its browser) from staying open indefinitely. Vercel stops a
// run after 60 seconds (`maxDuration`), so leave time for the other steps there.
const MAX_DELAY_SECONDS = process.env.VERCEL ? 45 : 300;

export async function WaitDelayExecutor(
  environment: ExecutionEnvironment<typeof WaitDelayTask>
): Promise<boolean> {
  try {
    const seconds = environment.getInput("Delay (seconds)");
    if (!seconds) {
      environment.log.error("Input Delay (seconds) is required");
      return false;
    }

    const numericSeconds = Number(seconds);
    if (isNaN(numericSeconds) || numericSeconds < 0) {
      environment.log.error("Seconds must be a valid non-negative number");
      return false;
    }

    if (numericSeconds > MAX_DELAY_SECONDS) {
      environment.log.error(
        `Delay of ${numericSeconds}s is too long (max ${MAX_DELAY_SECONDS}s)`
      );
      return false;
    }

    environment.log.info(`Starting delay for ${numericSeconds} seconds`);

    await new Promise((resolve) => setTimeout(resolve, numericSeconds * 1000));

    environment.log.info(`Delay completed: waited ${numericSeconds} seconds`);
    return true;
  } catch (e: any) {
    environment.log.error(`Failed to execute delay: ${e.message}`);
    return false;
  }
}

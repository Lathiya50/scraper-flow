import { ExecutionEnvironment } from "@/types/executor";
import { LoopTask } from "../task/Loop";
import { getSizeError, MAX_TEXT_LENGTH } from "./limits";

// Each log line is a database row
const MAX_LOGGED_ITEMS = 20;

export async function LoopExecutor(
  environment: ExecutionEnvironment<typeof LoopTask>
): Promise<boolean> {
  try {
    const arrayData = environment.getInput("Array data");
    if (!arrayData) {
      environment.log.error("Array data is required");
      return false;
    }

    const sizeError = getSizeError("Array data", arrayData, MAX_TEXT_LENGTH);
    if (sizeError) {
      environment.log.error(sizeError);
      return false;
    }

    let parsedArray: any[];

    try {
      parsedArray = JSON.parse(arrayData);

      if (!Array.isArray(parsedArray)) {
        environment.log.error("Input must be a valid JSON array");
        return false;
      }
    } catch (e) {
      if (typeof arrayData === "string") {
        parsedArray = arrayData.split(",").map((item) => item.trim());
      } else {
        environment.log.error("Invalid array data format");
        return false;
      }
    }

    const maxIterations = Number(environment.getInput("Max iterations"));
    if (maxIterations > 0 && parsedArray.length > maxIterations) {
      environment.log.info(
        `Limiting loop to ${maxIterations} of ${parsedArray.length} items`
      );
      parsedArray = parsedArray.slice(0, Math.floor(maxIterations));
    }

    environment.log.info(
      `Starting loop iteration over ${parsedArray.length} items`
    );

    const results: any[] = [];

    for (let i = 0; i < parsedArray.length; i++) {
      const currentItem = parsedArray[i];

      if (i < MAX_LOGGED_ITEMS) {
        environment.log.info(
          `Processing item ${i + 1}/${parsedArray.length}: ${JSON.stringify(
            currentItem
          ).slice(0, 500)}`
        );
      }
      environment.setOutput(
        "Current item",
        typeof currentItem === "object"
          ? JSON.stringify(currentItem)
          : String(currentItem)
      );
      environment.setOutput("Current index", i.toString());
      environment.setOutput(
        "Is last",
        (i === parsedArray.length - 1).toString()
      );

      results.push({
        item: currentItem,
        index: i,
        isFirst: i === 0,
        isLast: i === parsedArray.length - 1,
      });
    }

    environment.log.info(
      `Loop completed successfully. Processed ${parsedArray.length} items`
    );

    return true;
  } catch (e: any) {
    environment.log.error(`Failed to execute loop: ${e.message}`);
    return false;
  }
}

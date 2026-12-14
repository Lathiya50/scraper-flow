import { ExecutionEnvironment } from "@/types/executor";
import { ConditionalLogicTask } from "../task/ConditionalLogic";

export async function ConditionalLogicExecutor(
  environment: ExecutionEnvironment<typeof ConditionalLogicTask>
): Promise<boolean> {
  try {
    const leftValue = environment.getInput("Value 1");
    const operator = environment.getInput("Operator");
    const rightValue = environment.getInput("Value 2");

    // The task's operator values are "empty"/"not_empty"; the older
    // "is_empty"/"is_not_empty" names are kept working
    const isEmptyCheck = [
      "empty",
      "not_empty",
      "is_empty",
      "is_not_empty",
    ].includes(operator);

    // A missing value counts as empty for the empty checks
    if (!isEmptyCheck && (leftValue === undefined || leftValue === null)) {
      environment.log.error("Input Left value is required");
      return false;
    }

    if (!operator) {
      environment.log.error("Input Operator is required");
      return false;
    }

    // Value 2 is optional in the task and not used by the empty checks
    if (!isEmptyCheck && (rightValue === undefined || rightValue === null)) {
      environment.log.error("Input Right value is required");
      return false;
    }

    environment.log.info(
      `Evaluating condition: "${leftValue}" ${operator} "${rightValue}"`
    );

    let result = false;

    const left = parseValue(leftValue);
    const right = parseValue(rightValue);

    switch (operator) {
      case "equals":
        result = left === right;
        break;
      case "not_equals":
        result = left !== right;
        break;
      case "greater_than":
        result = Number(left) > Number(right);
        break;
      case "less_than":
        result = Number(left) < Number(right);
        break;
      case "greater_or_equal":
        result = Number(left) >= Number(right);
        break;
      case "less_or_equal":
        result = Number(left) <= Number(right);
        break;
      case "contains":
        result = String(left)
          .toLowerCase()
          .includes(String(right).toLowerCase());
        break;
      case "not_contains":
        result = !String(left)
          .toLowerCase()
          .includes(String(right).toLowerCase());
        break;
      case "starts_with":
        result = String(left)
          .toLowerCase()
          .startsWith(String(right).toLowerCase());
        break;
      case "ends_with":
        result = String(left)
          .toLowerCase()
          .endsWith(String(right).toLowerCase());
        break;
      // Check the raw text: parsed, "0" and "false" would look empty
      case "empty":
      case "is_empty":
        result = String(leftValue ?? "").trim() === "";
        break;
      case "not_empty":
      case "is_not_empty":
        result = String(leftValue ?? "").trim() !== "";
        break;
      default:
        environment.log.error(`Unknown operator: ${operator}`);
        return false;
    }

    environment.log.info(`Condition result: ${result}`);

    // Pass Value 1 through so guarded steps can be connected after this node
    environment.setOutput("Value", leftValue ?? "");

    // A false condition gates the run: it ends here as a success and the
    // remaining phases don't run
    if (!result) {
      environment.log.info("Condition not met — stopping the run");
      environment.stopRun();
    }

    return true;
  } catch (e: any) {
    environment.log.error(`Failed to evaluate condition: ${e.message}`);
    return false;
  }
}

function parseValue(value: any): any {
  if (typeof value === "string") {
    // Try to parse as number ("" and spaces would otherwise become 0)
    const numValue = Number(value);
    if (value.trim() !== "" && !isNaN(numValue)) {
      return numValue;
    }

    if (value.toLowerCase() === "true") return true;
    if (value.toLowerCase() === "false") return false;

    return value;
  }

  return value;
}

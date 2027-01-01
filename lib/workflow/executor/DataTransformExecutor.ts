import { ExecutionEnvironment } from "@/types/executor";
import { DataTransformTask } from "../task/DataTransform";
import { getSizeError, MAX_TEXT_LENGTH, runWithTimeLimit } from "./limits";

export async function DataTransformExecutor(
  environment: ExecutionEnvironment<typeof DataTransformTask>
): Promise<boolean> {
  try {
    const inputText = environment.getInput("Input data");
    const operation = environment.getInput("Transform type");

    if (!inputText || !operation) {
      environment.log.error("Input data and transform type are required");
      return false;
    }

    const sizeError = getSizeError("Input data", inputText, MAX_TEXT_LENGTH);
    if (sizeError) {
      environment.log.error(sizeError);
      return false;
    }

    let result = inputText;

    environment.log.info(`Applying ${operation} transformation to data`);

    switch (operation) {
      case "uppercase":
        result = result.toUpperCase();
        break;
      case "lowercase":
        result = result.toLowerCase();
        break;
      case "trim":
        result = result.trim();
        break;
      case "replace":
        const findText = environment.getInput("Find text");
        const replaceWith = environment.getInput("Replace with");
        if (!findText) {
          environment.log.error("Find text is required for replace operation");
          return false;
        }
        // Plain text, not a regex: "." or "(" must match literally
        const parts = runWithTimeLimit(() => inputText.split(findText));
        const replacement = replaceWith || "";
        // A short text replaced by a long one could fill the memory
        if (
          inputText.length +
            (parts.length - 1) * (replacement.length - findText.length) >
          MAX_TEXT_LENGTH
        ) {
          environment.log.error("The text would be too large after replacing");
          return false;
        }
        result = parts.join(replacement);
        break;
      case "extract_numbers":
        // Keep "19.99" and "1,299.50" whole. Thousands separators are dropped,
        // so the result can be compared as a number and split at ", "
        const numbers = runWithTimeLimit(() =>
          inputText
            .match(/\d{1,3}(?:,\d{3})+(?!\d)(?:\.\d+)?|\d+(?:\.\d+)?/g)
            ?.map((number) => number.replace(/,/g, ""))
        );
        result = numbers ? numbers.join(", ") : "";
        break;
      case "extract_emails":
        // Bounded lengths, and no start in the middle of a word: otherwise a
        // long text without "@" takes minutes
        const emails = runWithTimeLimit(() =>
          inputText.match(
            /(?<![a-zA-Z0-9._%+-])[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{1,255}\.[a-zA-Z]{2,}/g
          )
        );
        result = emails ? emails.join(", ") : "";
        break;
      case "extract_urls":
        const urls = runWithTimeLimit(() =>
          inputText
            .match(
              /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/g
            )
            // Punctuation that ends the sentence is not part of the address
            ?.map((url) => url.replace(/(?<![.,?!])[.,?!]+$/, ""))
        );
        result = urls ? urls.join(", ") : "";
        break;
      case "json_pretty":
        try {
          const parsed = JSON.parse(result);
          result = JSON.stringify(parsed, null, 2);
        } catch (e) {
          environment.log.error("Invalid JSON for formatting");
          return false;
        }
        break;
      case "base64_encode":
        result = Buffer.from(result, "utf8").toString("base64");
        break;
      case "base64_decode":
        // Buffer.from skips invalid characters instead of failing
        const base64 = inputText.replace(/\s+/g, "");
        if (
          !/^[A-Za-z0-9+/_-]+={0,2}$/.test(base64) ||
          base64.replace(/=+$/, "").length % 4 === 1
        ) {
          environment.log.error("Invalid base64 string for decoding");
          return false;
        }
        result = Buffer.from(base64, "base64").toString("utf8");
        break;
      default:
        environment.log.error(`Unknown operation: ${operation}`);
        return false;
    }

    environment.setOutput("Transformed data", result);
    environment.log.info(`Transformation completed successfully`);

    return true;
  } catch (e: any) {
    environment.log.error(`Failed to transform data: ${e.message}`);
    return false;
  }
}

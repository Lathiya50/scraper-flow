import { ExecutionEnvironment } from "@/types/executor";
import { FilterDataTask } from "../task/FilterData";
import { getSizeError, MAX_TEXT_LENGTH } from "./limits";

export async function FilterDataExecutor(
  environment: ExecutionEnvironment<typeof FilterDataTask>
): Promise<boolean> {
  const data = environment.getInput("data") || "[]";
  const query = environment.getInput("query") || "";

  environment.log.info(`Filtering data with query: "${query}"`);

  if (!data) {
    environment.log.error("Error: Input data is missing.");
    return false;
  }

  const sizeError = getSizeError("Input data", data, MAX_TEXT_LENGTH);
  if (sizeError) {
    environment.log.error(sizeError);
    return false;
  }

  try {
    const jsonData = JSON.parse(data);

    if (!Array.isArray(jsonData)) {
      environment.log.error("Error: Input data is not a valid JSON array.");
      return false;
    }

    const lowerCaseQuery = query.toLowerCase();

    const filteredData = jsonData.filter((item: any) => {
      // No query: keep every row, also those without any text
      if (!lowerCaseQuery) return true;
      // A plain value (["a", "b"]) is matched itself, an object by its values
      const values =
        typeof item === "object" && item !== null ? Object.values(item) : [item];

      return values.some((value) => {
        // Numbers and booleans are matched by their text too
        if (
          typeof value === "string" ||
          typeof value === "number" ||
          typeof value === "boolean"
        ) {
          return String(value).toLowerCase().includes(lowerCaseQuery);
        }
        return false;
      });
    });

    environment.log.info(`Found ${filteredData.length} matching items.`);

    environment.setOutput("filteredData", JSON.stringify(filteredData));

    return true;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "An unknown error occurred";
    environment.log.error(`Error filtering data: ${errorMessage}`);
    if (error instanceof SyntaxError) {
      environment.log.error(
        "Detailed error: The provided data is not a valid JSON string."
      );
    }
    return false;
  }
}


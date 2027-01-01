import { ExecutionEnvironment } from "@/types/executor";
import { ExtractTableDataTask } from "../task/ExtractTableData";
import * as cheerio from "cheerio";
import { getSizeError, MAX_HTML_LENGTH, runWithTimeLimit } from "./limits";

const MAX_CELLS = 1_000_000;

// Object keys for JSON rows: empty headers become column_N (1-based) and
// repeated headers get a suffix (Price, Price_2, ...) so no column is lost
export function toUniqueKeys(headers: string[]): string[] {
  const used = new Set<string>();
  return headers.map((header, index) => {
    const base = header.trim() || `column_${index + 1}`;
    let key = base;
    for (let n = 2; used.has(key); n++) key = `${base}_${n}`;
    used.add(key);
    return key;
  });
}

function readTable(html: string, selector: string) {
  const $ = cheerio.load(html);
  const table = $(selector).first();
  if (table.length === 0) return null;

  // Only the rows and cells of this table: those of tables nested in its cells
  // would mix in, and reading them again at every level takes minutes
  const foundRows = table.find("tr");
  // An empty <table> is a valid result; something else without rows is a
  // wrong selector
  if (foundRows.length === 0 && !table.is("table")) return null;
  const owner = foundRows.first().closest("table").get(0);
  const allRows = foundRows.filter(
    (_, row) => $(row).closest("table").get(0) === owner
  );
  const inHead = (row: (typeof allRows)[number]) =>
    $(row).parent().is("thead");
  const cellTexts = (row: (typeof allRows)[number]) =>
    $(row)
      .children("th, td")
      .map((_, cell) => $(cell).text().trim())
      .get();

  // Header row: the first <thead> row, otherwise the first row if it has <th>
  // cells. Browsers wrap every <tr> in <tbody> when there is no <thead>, so the
  // header row is excluded from the data rows by identity.
  let headerRow = allRows.get().find(inHead);
  if (!headerRow && allRows.first().children("th").length > 0) {
    headerRow = allRows.get(0);
  }
  const headers = headerRow ? cellTexts(headerRow) : [];
  const rows = allRows
    .get()
    .filter((row) => row !== headerRow && !inHead(row))
    .map(cellTexts)
    .filter((cells) => cells.length > 0);
  return { headers, rows };
}

export async function ExtractTableDataExecutor(
  environment: ExecutionEnvironment<typeof ExtractTableDataTask>
): Promise<boolean> {
  try {
    const html = environment.getInput("Html");
    if (!html) {
      environment.log.error("Input HTML is required");
      return false;
    }

    const selector = environment.getInput("Table selector");
    if (!selector) {
      environment.log.error("Input Table selector is required");
      return false;
    }

    // The task's options are "json" / "csv"
    const outputFormat = (
      environment.getInput("Output format") || "JSON"
    ).toUpperCase();

    environment.log.info(`Extracting table data with selector: ${selector}`);

    const sizeError = getSizeError("Html", html, MAX_HTML_LENGTH);
    if (sizeError) {
      environment.log.error(sizeError);
      return false;
    }
    const extracted = runWithTimeLimit(() => readTable(html, selector));
    if (!extracted) {
      environment.log.error(`No table found with selector: ${selector}`);
      return false;
    }
    const { headers, rows } = extracted;

    // No header row: use the first data row as headers
    if (headers.length === 0 && rows.length > 0) {
      headers.push(...rows[0]);
      rows.shift();
    }

    let result: string;

    if (outputFormat === "CSV") {
      const csvRows = [headers, ...rows];
      result = csvRows
        .map((row) =>
          row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")
        )
        .join("\n");
    } else {
      // Rows can have more cells than the header (e.g. a colspan header)
      const columnCount = rows.reduce(
        (max, row) => Math.max(max, row.length),
        headers.length
      );
      // A wide row makes every row as wide
      if (columnCount * rows.length > MAX_CELLS) {
        environment.log.error("The table has too many cells");
        return false;
      }
      const keys = runWithTimeLimit(() =>
        toUniqueKeys(
          Array.from({ length: columnCount }, (_, index) => headers[index] ?? "")
        )
      );
      const jsonData = rows.map((row) => {
        const obj: Record<string, string> = {};
        keys.forEach((key, index) => {
          obj[key] = row[index] || "";
        });
        return obj;
      });
      result = JSON.stringify(jsonData, null, 2);
    }

    environment.setOutput("Table data", result);
    environment.log.info(
      `Successfully extracted ${rows.length} rows from table in ${outputFormat} format`
    );

    return true;
  } catch (e: any) {
    environment.log.error(`Failed to extract table data: ${e.message}`);
    return false;
  }
}

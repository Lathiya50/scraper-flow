import { ExecutionEnvironment } from "@/types/executor";
import { ExtractTableDataTask } from "../task/ExtractTableData";
import * as cheerio from "cheerio";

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

    const $ = cheerio.load(html);
    const table = $(selector).first();

    if (table.length === 0) {
      environment.log.error(`No table found with selector: ${selector}`);
      return false;
    }

    const rows: string[][] = [];
    const headers: string[] = [];

    // Header row: the first <thead> row, otherwise the first row if it is made
    // of <th> cells. Browsers wrap every <tr> in <tbody> when there is no
    // <thead>, so the header row must be excluded from the data rows by identity.
    const allRows = table.find("tr");
    let headerRow = table.find("thead tr").first();
    if (headerRow.length === 0 && allRows.first().find("th").length > 0) {
      headerRow = allRows.first();
    }
    headerRow.find("th, td").each((_, cell) => {
      headers.push($(cell).text().trim());
    });

    allRows.each((_, row) => {
      if (headerRow.length > 0 && row === headerRow.get(0)) return;
      if ($(row).closest("thead").length > 0) return;
      const rowData: string[] = [];
      $(row)
        .find("td, th")
        .each((_, cell) => {
          rowData.push($(cell).text().trim());
        });
      if (rowData.length > 0) {
        rows.push(rowData);
      }
    });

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
      const keys = toUniqueKeys(headers);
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

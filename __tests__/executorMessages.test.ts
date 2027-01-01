import { ConditionalLogicExecutor } from "@/lib/workflow/executor/ConditionalLogicExecutor";
import { ExtractTableDataExecutor } from "@/lib/workflow/executor/ExtractTableDataExecutor";
import { ExtractTextFromElementExecutor } from "@/lib/workflow/executor/ExtractTextFromElementExecutor";

async function run(executor: (env: any) => Promise<boolean>, inputs: Record<string, string>) {
  const errors: string[] = [];
  const outputs: Record<string, string> = {};
  const ok = await executor({
    getInput: (name: string) => inputs[name],
    setOutput: (name: string, value: string) => (outputs[name] = value),
    log: { info: () => {}, error: (message: string) => errors.push(message) },
  });
  return { ok, errors, outputs };
}

it("fails when the table selector matches something without rows", async () => {
  const result = await run(ExtractTableDataExecutor, { Html: "<p>Hi</p>", "Table selector": "p" });
  expect(result.ok).toBe(false);
  expect(result.errors[0]).toContain("No table found");
});

it("accepts an empty table and a selector around a table", async () => {
  const empty = await run(ExtractTableDataExecutor, { Html: "<table></table>", "Table selector": "table" });
  expect(empty.ok).toBe(true);
  const wrapped = await run(ExtractTableDataExecutor, {
    Html: "<div><table><tr><th>A</th></tr><tr><td>1</td></tr></table></div>",
    "Table selector": "div",
  });
  expect(JSON.parse(wrapped.outputs["Table data"])).toEqual([{ A: "1" }]);
});

it("names an invalid selector", async () => {
  const result = await run(ExtractTextFromElementExecutor, { Html: "<p>Hi</p>", Selector: "p[[" });
  expect(result).toMatchObject({ ok: false, errors: ['"p[[" is not a valid CSS selector'] });
});

it("uses the field name shown on screen for a missing value", async () => {
  const result = await run(ConditionalLogicExecutor, { "Value 1": "5", Operator: "greater_than" });
  expect(result.errors).toEqual(["Input Value 2 is required"]);
});

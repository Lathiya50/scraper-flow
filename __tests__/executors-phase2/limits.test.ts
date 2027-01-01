import { createLogCollector } from "@/lib/log";
import { edge, launch, node } from "../helpers/flow";
import {
  FlowToExecutionPlan,
  FlowToExecutionPlanValidationError as PlanError,
  parseFlowDefinition,
} from "@/lib/workflow/executionPlan";
import { DataTransformExecutor } from "@/lib/workflow/executor/DataTransformExecutor";
import { ExtractTableDataExecutor } from "@/lib/workflow/executor/ExtractTableDataExecutor";
import { ExtractTextFromElementExecutor } from "@/lib/workflow/executor/ExtractTextFromElementExecutor";
import { FilterDataExecutor } from "@/lib/workflow/executor/FilterDataExecutor";
import { LoopExecutor } from "@/lib/workflow/executor/LoopExecutor";
import { runWithTimeLimit } from "@/lib/workflow/executor/limits";
import { TaskType } from "@/types/TaskType";

const exec = async (executor: (env: any) => Promise<boolean>, inputs: Record<string, unknown>) => {
  const out: Record<string, any> = {};
  const log = createLogCollector();
  const started = Date.now();
  const ok = await executor({
    getInput: (name: string) => inputs[name],
    setOutput: (name: string, value: unknown) => { out[name] = value; },
    log,
  });
  return { ok, out, logs: log.getAll().map((l) => l.message), ms: Date.now() - started };
};
const transform = (type: string, data: unknown, more = {}) =>
  exec(DataTransformExecutor, { "Input data": data, "Transform type": type, ...more });

describe("workflow size", () => {
  const chain = (count: number) => {
    const nodes = [launch("n0")];
    const edges = [];
    for (let i = 1; i < count; i++) {
      nodes.push(node(`n${i}`, TaskType.DATA_TRANSFORM, { "Transform type": "trim" }));
      edges.push(edge(`n${i - 1}.Transformed data`, `n${i}.Input data`));
    }
    return { nodes: nodes.reverse(), edges };
  };
  it("plans 100 chained steps and refuses 101", () => {
    const allowed = chain(100);
    expect(FlowToExecutionPlan(allowed.nodes, allowed.edges).executionPlan).toHaveLength(100);
    const tooMany = chain(101);
    expect(FlowToExecutionPlan(tooMany.nodes, tooMany.edges).error?.type).toBe(PlanError.TOO_LARGE);
    expect(() => parseFlowDefinition(JSON.stringify(tooMany))).toThrow("max 100 steps");
  });
  it("parses a normal definition and refuses a huge or malformed one", () => {
    expect(parseFlowDefinition(JSON.stringify(chain(3))).nodes).toHaveLength(3);
    for (const bad of ["{}", "null", "{oops", "x".repeat(300_000), { nodes: [], edges: [] } as any])
      expect(() => parseFlowDefinition(bad)).toThrow();
  });
});

describe("slow or huge input", () => {
  it("stops work that takes too long and keeps other errors as they are", () => {
    expect(() => runWithTimeLimit(() => { for (;;); }, 50)).toThrow("took longer than");
    expect(() => runWithTimeLimit(() => { throw new Error("own error"); })).toThrow("own error");
    expect(runWithTimeLimit(() => 7)).toBe(7);
  });
  it("searches a long text without an address quickly", async () => {
    const { ok, ms } = await transform("extract_emails", "a".repeat(1_000_000));
    expect(ok).toBe(true);
    expect(ms).toBeLessThan(2000);
  });
  it("reads deeply nested tables quickly, and only the outer one", async () => {
    const { ok, out, ms } = await exec(ExtractTableDataExecutor, {
      Html: "<table><tr><td>".repeat(500), "Table selector": "table", "Output format": "csv",
    });
    expect(ok).toBe(true);
    expect(out["Table data"]).toBe('""');
    expect(ms).toBeLessThan(3000);
  });
  it("refuses a replacement that would explode, and input over the limit", async () => {
    const bomb = await transform("replace", "a".repeat(200_000), { "Find text": "a", "Replace with": "b".repeat(2000) });
    expect(bomb).toMatchObject({ ok: false, logs: expect.arrayContaining([expect.stringContaining("too large")]) });
    const big = "x".repeat(37_000_000);
    expect((await transform("trim", big)).ok).toBe(false);
    expect((await exec(ExtractTextFromElementExecutor, { Html: big, Selector: "p" })).ok).toBe(false);
    expect((await transform("trim", ["a"])).ok).toBe(false);
  });
  it("logs only the first loop items", async () => {
    const { ok, out, logs } = await exec(LoopExecutor, { "Array data": JSON.stringify(Array(1000).fill(1)) });
    expect(ok).toBe(true);
    expect(out["Current index"]).toBe("999");
    expect(logs.length).toBeLessThan(25);
  });
});

describe("step fixes", () => {
  it("extracts numbers that compare as numbers", async () => {
    const numbers = async (text: string) => (await transform("extract_numbers", text)).out["Transformed data"];
    expect(await numbers("$1,299.50, 12,345,678 and 7.5")).toBe("1299.50, 12345678, 7.5");
    expect(await numbers("1,2345")).toBe("1, 2345");
    expect(await numbers("none")).toBe("");
  });
  it("strips only the punctuation that ends a URL", async () => {
    const { out } = await transform("extract_urls", "https://a.io/x.html?!. https://b.io/?q=a.b");
    expect(out["Transformed data"]).toBe("https://a.io/x.html, https://b.io/?q=a.b");
  });
  it("decodes padded, unpadded, URL-safe and wrapped base64", async () => {
    for (const value of ["aGk=", "aGk", "aG\nk="]) expect((await transform("base64_decode", value)).out["Transformed data"]).toBe("hi");
    expect((await transform("base64_decode", "Pz8_")).out["Transformed data"]).toBe("???");
    for (const value of ["a", "a=b=", "a$b"]) expect((await transform("base64_decode", value)).ok).toBe(false);
  });
  it("keeps all rows without a query but still filters with one", async () => {
    const data = JSON.stringify([{ a: null }, { a: "x" }]);
    expect(JSON.parse((await exec(FilterDataExecutor, { data, query: "" })).out.filteredData)).toHaveLength(2);
    expect(JSON.parse((await exec(FilterDataExecutor, { data, query: "x" })).out.filteredData)).toHaveLength(1);
  });
  it("does not mix a nested table into the outer one", async () => {
    const html = "<div><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2<table><tr><td>in</td></tr></table></td></tr></table></div>";
    for (const selector of ["table", "div", "tbody"]) {
      const { out } = await exec(ExtractTableDataExecutor, { Html: html, "Table selector": selector, "Output format": "json" });
      expect(JSON.parse(out["Table data"])).toEqual([{ A: "1", B: "2in" }]);
    }
  });
});

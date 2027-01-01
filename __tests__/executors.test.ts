import { createLogCollector } from "@/lib/log";
import { AddPropertyToJsonExecutor } from "@/lib/workflow/executor/AddPropertyToJsonExecutor";
import { ReadPropertyFromJsonExecutor } from "@/lib/workflow/executor/ReadPropertyFromJsonExecutor";
import { ConditionalLogicExecutor } from "@/lib/workflow/executor/ConditionalLogicExecutor";
import { DataTransformExecutor } from "@/lib/workflow/executor/DataTransformExecutor";
import { ExtractTableDataExecutor } from "@/lib/workflow/executor/ExtractTableDataExecutor";
import { ExtractTextFromElementExecutor } from "@/lib/workflow/executor/ExtractTextFromElementExecutor";
import { FilterDataExecutor } from "@/lib/workflow/executor/FilterDataExecutor";
import { parseEmailAttachments } from "@/lib/workflow/executor/emailAttachments";

const exec = async (executor: (env: any) => Promise<boolean>, inputs: Record<string, string | undefined>) => {
  const out: Record<string, any> = {};
  let stopped = false;
  const ok = await executor({
    getInput: (name: string) => inputs[name],
    setOutput: (name: string, value: unknown) => { out[name] = value; },
    stopRun: () => { stopped = true; },
    log: createLogCollector(),
  });
  return { ok, out, stopped };
};

describe("JSON steps", () => {
  const read = async (json: string, name: string) => {
    const { ok, out } = await exec(ReadPropertyFromJsonExecutor, { JSON: json, "Property name": name });
    return ok ? out["Property value"] : false;
  };
  it("reads nested values, list items and falsy values", async () => {
    const json = '{"a":{"b":[{"c":"deep"}]},"zero":0,"no":false,"o":{"x":1}}';
    expect(await read(json, "a.b.0.c")).toBe("deep");
    expect(await read(json, "zero")).toBe("0");
    expect(await read(json, "no")).toBe("false");
    expect(await read(json, "o")).toBe('{"x":1}');
  });
  it("fails for missing or inherited properties and invalid JSON", async () => {
    for (const [json, name] of [["{}", "a"], ["{}", "toString"], ['{"a":null}', "a.b"], ["{oops", "a"]])
      expect(await read(json, name)).toBe(false);
  });
  it("adds or replaces a property and refuses anything but an object", async () => {
    const add = (json: string) => exec(AddPropertyToJsonExecutor, { JSON: json, "Property name": "b", "Property value": "2" });
    expect(JSON.parse((await add('{"a":1,"b":0}')).out["Updated JSON"])).toEqual({ a: 1, b: "2" });
    for (const json of ["[]", "null", "5", "{oops"]) expect((await add(json)).ok).toBe(false);
  });
});

describe("Conditional logic", () => {
  const holds = async (left: string | undefined, operator: string, right?: string) => {
    const { ok, stopped } = await exec(ConditionalLogicExecutor, { "Value 1": left, Operator: operator, "Value 2": right });
    return ok ? !stopped : "error";
  };
  it.each([
    ["10", "greater_than", "9", true], ["9", "greater_than", "10", false], ["1.5", "less_than", "2", true],
    ["5", "equals", "5.0", true], ["In Stock", "contains", "stock", true], ["abc", "not_contains", "b", false],
    ["0", "empty", undefined, false], ["false", "not_empty", undefined, true], ["  ", "empty", undefined, true],
    [undefined, "empty", undefined, true], ["", "equals", "0", false],
    ["a", "equals", undefined, "error"], ["a", "bogus", "b", "error"],
  ])("%p %s %p is %p", async (left, operator, right, expected) => {
    expect(await holds(left, operator, right)).toBe(expected);
  });
});

describe("Data transform", () => {
  const transform = async (type: string, data: string, more = {}) => {
    const { ok, out } = await exec(DataTransformExecutor, { "Input data": data, "Transform type": type, ...more });
    return ok ? out["Transformed data"] : false;
  };
  it("replaces plain text everywhere, special characters included", async () => {
    expect(await transform("replace", "a.b.c", { "Find text": ".", "Replace with": "$&" })).toBe("a$&b$&c");
  });
  it("extracts numbers and emails", async () => {
    expect(await transform("extract_numbers", "2 for 19.99")).toBe("2, 19.99");
    expect(await transform("extract_emails", "a@x.io, b.c+d@y.co.uk!")).toBe("a@x.io, b.c+d@y.co.uk");
  });
  it("keeps a price with a thousands separator as one number", async () => {
    const result = await transform("extract_numbers", "Price: $1,299.50");
    expect(String(result).replace(/,(?=\d)/g, "")).toBe("1299.50"); // "1,299.50" is fine too
  });
  it("does not add the sentence's full stop to an extracted URL", async () => {
    expect(await transform("extract_urls", "See https://example.com/page. Or http://a.org/?q=1")).toBe("https://example.com/page, http://a.org/?q=1");
  });
  it("round trips base64", async () => {
    expect(await transform("base64_decode", String(await transform("base64_encode", "héllo")))).toBe("héllo");
  });
  it("fails to decode text that is not base64", async () => {
    expect(await transform("base64_decode", "definitely not base64!")).toBe(false);
  });
  it("fails on invalid JSON and unknown operations", async () => {
    expect(await transform("json_pretty", "{oops")).toBe(false);
    expect(await transform("nope", "x")).toBe(false);
  });
});

describe("Filter data", () => {
  const filter = async (data: unknown, query?: string) => {
    const { ok, out } = await exec(FilterDataExecutor, { data: typeof data === "string" ? data : JSON.stringify(data), query });
    return ok ? JSON.parse(out.filteredData) : false;
  };
  it("matches text, numbers and plain values, ignoring case", async () => {
    expect(await filter([{ n: "Red Shoe" }, { n: "Hat" }], "red")).toEqual([{ n: "Red Shoe" }]);
    expect(await filter([{ p: 42 }, { p: 7 }], "42")).toEqual([{ p: 42 }]);
    expect(await filter(["apple", "pear"], "APP")).toEqual(["apple"]);
  });
  it("keeps every row when there is no query", async () => {
    const rows = [{ price: 1 }, { price: null }, { tags: ["a"] }];
    expect(await filter(rows, "")).toEqual(rows);
  });
  it("fails on anything that is not a JSON list", async () => {
    expect(await filter('{"a":1}', "a")).toBe(false);
    expect(await filter("oops", "a")).toBe(false);
  });
});

describe("Extraction", () => {
  const table = async (html: string, format = "json") => {
    const { ok, out } = await exec(ExtractTableDataExecutor, { Html: html, "Table selector": "table", "Output format": format });
    return ok ? (format === "json" ? JSON.parse(out["Table data"]) : out["Table data"]) : false;
  };
  const rows = "<tr><td>Tea</td><td>3</td></tr><tr><td>Milk</td><td></td></tr>";
  it.each([
    ["thead", `<thead><tr><th>Item</th><th>Price</th></tr></thead><tbody>${rows}</tbody>`],
    ["a th row", `<tr><th>Item</th><th>Price</th></tr>${rows}`],
    ["plain cells", `<tr><td>Item</td><td>Price</td></tr>${rows}`],
  ])("reads a table with headers in %s", async (_, inner) => {
    expect(await table(`<table>${inner}</table>`)).toEqual([{ Item: "Tea", Price: "3" }, { Item: "Milk", Price: "" }]);
  });
  it("loses no column when headers repeat, are empty or too few", async () => {
    expect(await table("<table><tr><th>P</th><th>P</th><th></th></tr><tr><td>1</td><td>2</td><td>3</td><td>4</td></tr></table>"))
      .toEqual([{ P: "1", P_2: "2", column_3: "3", column_4: "4" }]);
  });
  it("quotes CSV and fails when there is no such table", async () => {
    expect(await table('<table><tr><th>N</th></tr><tr><td>5" pipe, steel</td></tr></table>', "csv")).toBe('"N"\n"5"" pipe, steel"');
    expect(await table("<p>none</p>")).toBe(false);
  });
  it("puts each matched element's text on its own line", async () => {
    const text = (html: string, Selector: string) => exec(ExtractTextFromElementExecutor, { Html: html, Selector });
    expect((await text("<li>a</li><li> </li><li>b</li>", "li")).out["Extracted text"]).toBe("a\nb");
    expect((await text("<p>a</p>", ".missing")).ok).toBe(false);
    expect((await text("<p>a</p>", "p[")).ok).toBe(false);
  });
});

describe("email attachments", () => {
  it("accepts a screenshot data URL, plain base64 and a JSON list", () => {
    expect(parseEmailAttachments("data:image/png;base64,iVBORw==")).toEqual({ attachments: [{ filename: "attachment.png", content: "iVBORw==", encoding: "base64", contentType: "image/png" }] });
    expect(parseEmailAttachments("1234")).toMatchObject({ attachments: [{ content: "1234", encoding: "base64" }] });
    expect(parseEmailAttachments('[{"filename":"a.txt","content":"hi"}]')).toEqual({ attachments: [{ filename: "a.txt", content: "hi" }] });
  });
  it.each(["/etc/passwd.", '{"path":"x"}', "[1]", '[{"filename":"a"}]', "[oops"])("refuses %p", (input) => {
    expect(parseEmailAttachments(input)).toHaveProperty("error");
  });
});

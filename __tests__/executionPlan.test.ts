import { edge, launch, node } from "./helpers/flow";
import { FlowToExecutionPlan, FlowToExecutionPlanValidationError as PlanError } from "@/lib/workflow/executionPlan";
import { AppNode } from "@/types/appNode";
import { TaskType } from "@/types/TaskType";
import { Edge } from "@xyflow/react";

const html = (id = "html") => node(id, TaskType.PAGE_TO_HTML);
const text = (id = "text") => node(id, TaskType.EXTRACT_TEXT_FROM_ELEMENT, { Selector: "h1" });
const transform = (id: string, inputs = {}) => node(id, TaskType.DATA_TRANSFORM, { "Transform type": "trim", ...inputs });

const order = (nodes: AppNode[], edges: Edge[]) =>
  FlowToExecutionPlan(nodes, edges).executionPlan?.map((phase) => phase.nodes.map((n) => n.id).sort());
const invalid = (nodes: AppNode[], edges: Edge[]) => {
  const { error, executionPlan } = FlowToExecutionPlan(nodes, edges);
  expect(executionPlan).toBeUndefined();
  expect(error?.type).toBe(PlanError.INVALID_INPUTS);
  return Object.fromEntries(error!.invalidElements!.map((e) => [e.nodeId, e.inputs]));
};
const page = edge("launch.Web page", "html.Web page");

it("orders steps by their connections, not by their position in the list", () => {
  expect(order([text(), html(), launch()], [edge("html.Html", "text.Html"), page])).toEqual([["launch"], ["html"], ["text"]]);
});

it("waits for every incoming connection and runs independent branches together", () => {
  const nodes = [launch(), node("join", TaskType.ADD_PROPERTY_TO_JSON, { "Property name": "a" }), html(), transform("deep"), text()];
  const edges = [page, edge("html.Html", "text.Html"), edge("html.Html", "join.JSON"), edge("text.Extracted text", "deep.Input data"), edge("deep.Transformed data", "join.Property value")];
  expect(order(nodes, edges)).toEqual([["launch"], ["html"], ["text"], ["deep"], ["join"]]);
});

it("orders by optional inputs too when they are connected", () => {
  const nodes = [launch(), transform("user", { "Input data": "abc" }), html()];
  expect(order(nodes, [page, edge("html.Html", "user.Find text")])).toEqual([["launch"], ["html"], ["user"]]);
});

it("needs exactly one Launch browser step", () => {
  expect(FlowToExecutionPlan([html()], []).error?.type).toBe(PlanError.NO_ENTRY_POINT);
  expect(FlowToExecutionPlan([], []).error?.type).toBe(PlanError.NO_ENTRY_POINT);
  expect(FlowToExecutionPlan([launch("a"), launch("b")], []).error?.type).toBe(PlanError.MULTIPLE_ENTRY_POINTS);
});

it("names the step and input that is missing", () => {
  expect(invalid([node("launch", TaskType.LAUNCH_BROWSER), html()], [page])).toEqual({ launch: ["Website Url"] });
  expect(invalid([launch(), html(), node("text", TaskType.EXTRACT_TEXT_FROM_ELEMENT)], [page, edge("html.Html", "text.Html")])).toEqual({ text: ["Selector"] });
});

it("rejects a disconnected step that needs input, accepts one that does not", () => {
  expect(invalid([launch(), html()], [])).toEqual({ html: ["Web page"] });
  expect(order([launch(), transform("alone", { "Input data": "abc" })], [])).toEqual([["launch"], ["alone"]]);
});

it("rejects a connection to a step that was deleted", () => {
  expect(invalid([launch(), text()], [edge("gone.Html", "text.Html")])).toEqual({ text: ["Html"] });
});

it("rejects cycles instead of hanging or dropping their steps", () => {
  const loop = [edge("a.Transformed data", "b.Input data"), edge("b.Transformed data", "a.Input data")];
  expect(Object.keys(invalid([launch(), transform("a"), transform("b")], loop)).sort()).toEqual(["a", "b"]);
  expect(Object.keys(invalid([launch(), transform("a")], [edge("a.Transformed data", "a.Input data")]))).toEqual(["a"]);
});

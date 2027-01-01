"use client";
import { TaskParam, TaskParamType } from "@/types/TaskType";
import React, { useCallback } from "react";
import StringParam from "./param/StringParam";
import { useReactFlow } from "@xyflow/react";
import { AppNode } from "@/types/appNode";
import BrowserInstanceParam from "./param/BrowserInstanceParam";
import SelectParam from "./param/SelectParam";
import CredentialsParam from "./param/CredentialsParam";
import NumberParam from "./param/NumberParam";
import BooleanParam from "./param/BooleanParam";
import TextareaParam from "./param/TextareaParam";
import JsonParam from "./param/JsonParam";
import useFlowValidation from "@/components/hooks/useFlowValidation";
import { useFlowReadOnly } from "@/components/context/FlowReadOnlyContext";

interface Props {
  param: TaskParam;
  nodeId: string;
  disabled: boolean;
}

function NodeParamField({ param, nodeId, disabled: connected }: Props) {
  const { updateNodeData, getNode } = useReactFlow();
  const readOnly = useFlowReadOnly();
  const { clearInputError } = useFlowValidation();
  // Connected inputs take their value from the edge; published workflows are
  // read-only
  const disabled = connected || readOnly;
  const node = getNode(nodeId) as AppNode;
  const value = node?.data?.inputs?.[param.name];
  const updateNodeParamValue = useCallback(
    (newValue: string) => {
      // Read the latest node data so two quick edits do not overwrite each other
      updateNodeData(nodeId, (current) => ({
        inputs: {
          ...(current.data as AppNode["data"]).inputs,
          [param.name]: newValue,
        },
      }));
      if (newValue) clearInputError(nodeId, param.name);
    },
    [nodeId, updateNodeData, param.name, clearInputError]
  );
  switch (param.type) {
    case TaskParamType.STRING:
      return (
        <StringParam
          param={param}
          value={value}
          updateNodeParamValue={updateNodeParamValue}
          disabled={disabled}
        />
      );
    case TaskParamType.BROWSER_INSTANCE:
      return (
        <BrowserInstanceParam
          param={param}
          value={""}
          updateNodeParamValue={updateNodeParamValue}
        />
      );
    case TaskParamType.SELECT:
      return (
        <SelectParam
          param={param}
          value={value}
          updateNodeParamValue={updateNodeParamValue}
          disabled={disabled}
        />
      );
    case TaskParamType.CREDENTIAL:
      return (
        <CredentialsParam
          param={param}
          value={value}
          updateNodeParamValue={updateNodeParamValue}
          disabled={disabled}
        />
      );
    case TaskParamType.NUMBER:
      return (
        <NumberParam
          param={param}
          value={value}
          updateNodeParamValue={updateNodeParamValue}
          disabled={disabled}
        />
      );
    case TaskParamType.BOOLEAN:
      return (
        <BooleanParam
          param={param}
          value={value}
          updateNodeParamValue={updateNodeParamValue}
          disabled={disabled}
        />
      );
    case TaskParamType.TEXTAREA:
      return (
        <TextareaParam
          param={param}
          value={value}
          updateNodeParamValue={updateNodeParamValue}
          disabled={disabled}
        />
      );
    case TaskParamType.JSON:
      return (
        <JsonParam
          param={param}
          value={value}
          updateNodeParamValue={updateNodeParamValue}
          disabled={disabled}
        />
      );

    default:
      return (
        <div className="w-full">
          <p className="text-xs text-muted-foreground">Not implemented</p>
        </div>
      );
  }
}

export default NodeParamField;

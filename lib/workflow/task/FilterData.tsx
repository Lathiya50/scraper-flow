import {  TaskParamType, TaskType } from "@/types/TaskType";
import { WorkflowTask } from "@/types/workflow";
import { Filter } from "lucide-react";

export const FilterDataTask = {
 type:TaskType.FILTER_DATA,
  label: "Filter data",
  icon: (props) => <Filter {...props} />,
  isEntryPoint: false,
  credits: 3,
  inputs: [
    {
      name: "data",
      // A JSON array as text, e.g. Extract Table Data's output in JSON format
      type: TaskParamType.STRING,
      label: "Data",
      required: true,
    },
    {
      name: "query",
      type: TaskParamType.STRING,
      label: "Query",
    },
  ] as const,
  outputs: [
    {
      name: "filteredData",
      // Text, so it can feed webhook, email, transform and other text inputs
      type: TaskParamType.STRING,
      label: "Filtered data",
    },
  ] as const,
}satisfies WorkflowTask;

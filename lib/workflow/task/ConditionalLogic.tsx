import { TaskParamType, TaskType } from "@/types/TaskType";
import { WorkflowTask } from "@/types/workflow";
import { FilterIcon } from "lucide-react";

export const ConditionalLogicTask = {
  type: TaskType.CONDITIONAL_LOGIC,
  label: "Conditional logic",
  icon: (props) => <FilterIcon {...props} />,
  isEntryPoint: false,
  credits: 2,
  description:
    "Checks a condition; when it is false the run stops and steps connected after it are skipped",
  inputs: [
    {
      name: "Value 1",
      type: TaskParamType.STRING,
      required: true,
    },
    {
      name: "Operator",
      type: TaskParamType.SELECT,
      required: true,
      hideHandle: true,
      helperText:
        "If false, the run stops here. Connect the steps it should guard to its Value output so they run after it",
      options: [
        { value: "equals", label: "Equals" },
        { value: "not_equals", label: "Not equals" },
        { value: "contains", label: "Contains" },
        { value: "not_contains", label: "Does not contain" },
        { value: "greater_than", label: "Greater than" },
        { value: "less_than", label: "Less than" },
        { value: "empty", label: "Is empty" },
        { value: "not_empty", label: "Is not empty" },
      ],
    },
    {
      name: "Value 2",
      type: TaskParamType.STRING,
      required: false,
      helperText: "Not required for 'empty' and 'not_empty' operators",
    },
  ] as const,
  // Passes Value 1 through so guarded steps can be connected after this node:
  // that puts them in a later phase, which a false condition skips
  outputs: [
    {
      name: "Value",
      type: TaskParamType.STRING,
    },
  ] as const,
} satisfies WorkflowTask;

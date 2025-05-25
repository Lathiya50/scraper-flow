import { TaskParamType, TaskType } from "@/types/TaskType";
import { WorkflowTask } from "@/types/workflow";
import { DatabaseIcon } from "lucide-react";

export const DatabaseQueryTask = {
  type: TaskType.DATABASE_QUERY,
  label: "Database Query",
  icon: (props) => <DatabaseIcon className="stroke-emerald-400" {...props} />,
  isEntryPoint: false,
  credits: 5,
  inputs: [
    {
      name: "Database credentials",
      type: TaskParamType.CREDENTIAL,
      required: true,
      helperText: "Database connection credentials",
    },
    {
      name: "Query",
      type: TaskParamType.STRING,
      required: true,
      variant: "textarea",
      helperText: "SQL query to execute",
    },
    {
      name: "Query type",
      type: TaskParamType.SELECT,
      required: true,
      hideHandle: true,
      options: [
        { value: "select", label: "SELECT (Read)" },
        { value: "insert", label: "INSERT (Create)" },
        { value: "update", label: "UPDATE (Modify)" },
        { value: "delete", label: "DELETE (Remove)" },
      ],
    },
  ] as const,
  outputs: [
    {
      name: "Query result",
      type: TaskParamType.STRING,
    },
    {
      name: "Rows affected",
      type: TaskParamType.NUMBER,
    },
  ] as const,
} satisfies WorkflowTask;

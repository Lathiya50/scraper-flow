import { TaskParamType, TaskType } from "@/types/TaskType";
import { WorkflowTask } from "@/types/workflow";
import { ClockIcon } from "lucide-react";

export const WaitDelayTask = {
  type: TaskType.WAIT_DELAY,
  label: "Wait delay",
  icon: (props) => <ClockIcon {...props} />,
  isEntryPoint: false,
  credits: 1,
  inputs: [
    {
      // Optional: connect it to pause between browser steps. Without it the
      // node has no position in the flow and can run at any point.
      name: "Web page",
      type: TaskParamType.BROWSER_INSTANCE,
      required: false,
    },
    {
      name: "Delay (seconds)",
      type: TaskParamType.NUMBER,
      required: true,
      helperText: "Number of seconds to wait (max 300)",
      hideHandle: true,
    },
  ] as const,
  outputs: [
    {
      name: "Web page",
      type: TaskParamType.BROWSER_INSTANCE,
    },
  ] as const,
} satisfies WorkflowTask;

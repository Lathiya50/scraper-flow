import { TaskParamType, TaskType } from "@/types/TaskType";

// Every task keeps its pre-redesign icon colour. `text` is for icons (darker in
// light mode for contrast); `hex` is the 400 shade for rings, chips and tints.
type Hue =
  | "pink"
  | "orange"
  | "rose"
  | "green"
  | "indigo"
  | "amber"
  | "purple"
  | "yellow"
  | "blue"
  | "cyan"
  | "red";

const HUE: Record<Hue, { text: string; hex: string }> = {
  pink: { text: "text-pink-600 dark:text-pink-400", hex: "#f472b6" },
  orange: { text: "text-orange-600 dark:text-orange-400", hex: "#fb923c" },
  rose: { text: "text-rose-600 dark:text-rose-400", hex: "#fb7185" },
  green: { text: "text-green-600 dark:text-green-400", hex: "#4ade80" },
  indigo: { text: "text-indigo-600 dark:text-indigo-400", hex: "#818cf8" },
  amber: { text: "text-amber-600 dark:text-amber-400", hex: "#fbbf24" },
  purple: { text: "text-purple-600 dark:text-purple-400", hex: "#c084fc" },
  yellow: { text: "text-yellow-600 dark:text-yellow-400", hex: "#facc15" },
  blue: { text: "text-blue-600 dark:text-blue-400", hex: "#60a5fa" },
  cyan: { text: "text-cyan-600 dark:text-cyan-400", hex: "#22d3ee" },
  red: { text: "text-red-600 dark:text-red-400", hex: "#f87171" },
};

const TASK_HUE: Record<TaskType, Hue> = {
  [TaskType.LAUNCH_BROWSER]: "pink",
  [TaskType.NAVIGATE_URL]: "orange",
  [TaskType.FILL_INPUT]: "orange",
  [TaskType.CLICK_ELEMENT]: "orange",
  [TaskType.SCROLL_TO_ELEMENT]: "orange",
  [TaskType.ADD_PROPERTY_TO_JSON]: "orange",
  [TaskType.READ_PROPERTY_FROM_JSON]: "orange",
  [TaskType.PAGE_TO_HTML]: "rose",
  [TaskType.EXTRACT_TEXT_FROM_ELEMENT]: "rose",
  [TaskType.EXTRACT_DATA_WITH_AI]: "rose",
  [TaskType.EXTRACT_TABLE_DATA]: "green",
  [TaskType.DOWNLOAD_FILE]: "indigo",
  [TaskType.TAKE_SCREENSHOT]: "indigo",
  [TaskType.WAIT_FOR_ELEMENT]: "amber",
  [TaskType.WAIT_DELAY]: "purple",
  [TaskType.LOOP]: "yellow",
  [TaskType.CONDITIONAL_LOGIC]: "blue",
  [TaskType.DELIVER_VIA_WEBHOOK]: "blue",
  [TaskType.DATA_TRANSFORM]: "cyan",
  [TaskType.FILTER_DATA]: "cyan",
  [TaskType.SEND_EMAIL]: "red",
};

const FALLBACK = { text: "text-muted-foreground", hex: "#a1a1aa" };

export function taskColor(type: TaskType | string | undefined) {
  const hue = TASK_HUE[type as TaskType];
  return hue ? HUE[hue] : FALLBACK;
}

// Handles and connections are coloured by the data type they carry.
export const ColorForHandle: Record<TaskParamType, string> = {
  BROWSER_INSTANCE: "!bg-sky-400",
  STRING: "!bg-amber-400",
  SELECT: "!bg-rose-400",
  CREDENTIAL: "!bg-teal-400",
  NUMBER: "!bg-blue-400",
  BOOLEAN: "!bg-purple-400",
  TEXTAREA: "!bg-green-400",
  JSON: "!bg-orange-400",
};

export const HexForParamType: Record<TaskParamType, string> = {
  BROWSER_INSTANCE: "#38bdf8",
  STRING: "#fbbf24",
  SELECT: "#fb7185",
  CREDENTIAL: "#2dd4bf",
  NUMBER: "#60a5fa",
  BOOLEAN: "#c084fc",
  TEXTAREA: "#4ade80",
  JSON: "#fb923c",
};

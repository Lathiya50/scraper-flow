import { TaskRegistry } from "@/lib/workflow/task/registry";
import { taskColor } from "@/lib/workflow/task/colors";
import { TaskType } from "@/types/TaskType";
import { cn } from "@/lib/utils";

// The auth pages sit on the editor's canvas: the same dot grid, with the nodes
// of a real workflow (labels and credit costs from the task registry) placed
// around the sign-in card. Purely visual, so hidden from assistive tech, and
// only shown where there is room beside the card.
const LEFT = [TaskType.LAUNCH_BROWSER, TaskType.NAVIGATE_URL];
const RIGHT = [TaskType.PAGE_TO_HTML, TaskType.EXTRACT_TEXT_FROM_ELEMENT, TaskType.DELIVER_VIA_WEBHOOK];

function Node({ type, className }: { type: TaskType; className?: string }) {
  const task = TaskRegistry[type];
  const color = taskColor(type);
  const Icon = task.icon;
  return (
    <div className={cn("w-56 overflow-hidden rounded-[10px] border border-border bg-card", className)}>
      <div className="flex items-center gap-2 px-3 py-2" style={{ backgroundColor: `${color.hex}14` }}>
        <Icon size={14} strokeWidth={1.75} className={color.text} />
        <span className={cn("truncate text-[13px] font-medium", color.text)}>{task.label}</span>
        <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">{task.credits}</span>
      </div>
    </div>
  );
}

export function CanvasBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden xl:block">
      <div className="absolute left-[76px] top-[22%] flex flex-col gap-[180px]">
        {LEFT.map((t) => (
          <Node key={t} type={t} />
        ))}
        <div className="w-fit rounded-md border border-border bg-card px-3 py-2 font-mono text-xs tabular-nums text-muted-foreground">
          0 9 * * 1-5 · next run 09:00 UTC
        </div>
      </div>
      <div className="absolute right-[76px] top-[22%] flex flex-col gap-[120px]">
        {RIGHT.map((t) => (
          <Node key={t} type={t} />
        ))}
      </div>
    </div>
  );
}

/** The editor canvas's dot grid, as an inline style so it follows the theme. */
export const canvasDots = {
  backgroundImage: "radial-gradient(hsl(var(--muted-foreground) / 0.22) 1px, transparent 1px)",
  backgroundSize: "20px 20px",
} as const;

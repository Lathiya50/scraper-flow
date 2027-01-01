import { TaskRegistry } from "@/lib/workflow/task/registry";
import { taskColor } from "@/lib/workflow/task/colors";
import { TaskType } from "@/types/TaskType";
import { cn } from "@/lib/utils";
import "../auth-motion.css";

// The auth pages sit on the editor's canvas: the same dot grid, with the nodes
// of a real workflow (labels and credit costs from the task registry) placed
// around the sign-in card. On load the workflow's schedule plays once: five
// weekday runs sweep through the nodes, each one filling a day and adding a
// line to the run log (keyframes in ../auth-motion.css). Purely visual, so
// hidden from assistive tech and out of the way of clicks and focus.
const LEFT = [TaskType.LAUNCH_BROWSER, TaskType.NAVIGATE_URL];
const RIGHT = [TaskType.PAGE_TO_HTML, TaskType.EXTRACT_TEXT_FROM_ELEMENT, TaskType.DELIVER_VIA_WEBHOOK];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

// Timeline in ms. A day's run starts every DAY ms; inside it the five nodes
// light up STEP ms apart, then the day's dot and its log line land.
const START = 500;
const DAY = 800;
const STEP = 90;
const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

const EDGE = "absolute bg-muted-foreground/40";

function Node({ type, index, className }: { type: TaskType; index: number; className?: string }) {
  const task = TaskRegistry[type];
  const color = taskColor(type);
  const Icon = task.icon;
  return (
    <div className={cn("absolute left-0 w-56 rounded-[10px] border border-border bg-card", className)}>
      <div className="flex items-center gap-2 rounded-[9px] px-3 py-2" style={{ backgroundColor: `${color.hex}14` }}>
        <Icon size={14} strokeWidth={1.75} className={color.text} />
        <span className={cn("truncate text-[13px] font-medium", color.text)}>{task.label}</span>
        <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">{task.credits}</span>
      </div>
      {/* The editor's "running" look (NodeCard): task-hue border and a flat 4px ring */}
      <span
        className="authm-ring absolute -inset-px rounded-[10px] border"
        style={{ borderColor: color.hex, boxShadow: `0 0 0 4px ${color.hex}2e`, ...delay(START + index * STEP) }}
      />
    </div>
  );
}

function WeekStrip({ className }: { className?: string }) {
  return (
    <div className={cn("flex gap-1", className)}>
      {DAYS.map((day, k) => (
        <span
          key={day}
          className="relative flex w-10 flex-col items-center gap-1 rounded-md border border-border bg-card py-1.5"
        >
          <span className="font-mono text-[11px] leading-4 text-muted-foreground">{day}</span>
          <span className="authm-dot size-1.5 rounded-full bg-success" style={delay(START + k * DAY + 520)} />
          {/* Marks the day whose run is sweeping the nodes */}
          <span
            className="authm-day-ring absolute -inset-px rounded-md border border-primary"
            style={delay(START + k * DAY)}
          />
        </span>
      ))}
    </div>
  );
}

export function CanvasBackdrop() {
  return (
    <div aria-hidden className="authm pointer-events-none absolute inset-0 hidden select-none xl:block">
      <div className="absolute left-[76px] top-[var(--authm-top)] w-56">
        <Node type={LEFT[0]} index={0} className="top-0" />
        <span className={cn(EDGE, "left-[111px] top-[38px] h-[178px] w-[1.5px]")} />
        <Node type={LEFT[1]} index={1} className="top-[216px]" />
        <div className="absolute left-0 top-[432px] whitespace-nowrap rounded-md border border-border bg-card px-3 py-2 font-mono text-xs tabular-nums text-muted-foreground">
          0 9 * * 1-5 · next run Mon 09:00 UTC
        </div>
        <WeekStrip className="absolute left-0 top-[482px]" />
      </div>

      {/* Navigate URL to Get HTML from page: runs behind the card */}
      <span className={cn(EDGE, "left-[300px] right-[340px] top-[calc(var(--authm-top)+234px)] h-[1.5px]")} />
      <span className={cn(EDGE, "right-[340px] top-[calc(var(--authm-top)+18px)] h-[217.5px] w-[1.5px]")} />
      <span className={cn(EDGE, "right-[300px] top-[calc(var(--authm-top)+18px)] h-[1.5px] w-10")} />

      <div className="absolute right-[76px] top-[var(--authm-top)] w-56">
        <Node type={RIGHT[0]} index={2} className="top-0" />
        <span className={cn(EDGE, "left-[111px] top-[38px] h-[118px] w-[1.5px]")} />
        <Node type={RIGHT[1]} index={3} className="top-[156px]" />
        <span className={cn(EDGE, "left-[111px] top-[194px] h-[118px] w-[1.5px]")} />
        <Node type={RIGHT[2]} index={4} className="top-[312px]" />
        <div className="absolute left-0 top-[372px] w-56 rounded-lg border border-border bg-card px-2 py-1 font-mono text-xs tabular-nums">
          {DAYS.map((day, k) => (
            <div key={day} className="authm-line flex h-[22px] items-center gap-2" style={delay(START + k * DAY + 580)}>
              <span className="size-1.5 shrink-0 rounded-full bg-success" />
              <span>{day} 09:00</span>
              <span className="ml-auto text-muted-foreground">Completed</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Below xl there is no room for the nodes: the schedule and its week sit above
 * the card instead. Left out on very short screens, where the form comes first.
 */
export function ScheduleRail() {
  return (
    <div
      aria-hidden
      className="pointer-events-none mb-4 flex select-none flex-col items-center gap-2 xl:hidden [@media(max-height:699px)]:hidden"
    >
      <span className="font-mono text-xs tabular-nums text-muted-foreground">0 9 * * 1-5 · next run Mon 09:00 UTC</span>
      <WeekStrip />
    </div>
  );
}

/** The editor canvas's dot grid, as an inline style so it follows the theme. */
export const canvasDots = {
  backgroundImage: "radial-gradient(hsl(var(--muted-foreground) / 0.22) 1px, transparent 1px)",
  backgroundSize: "20px 20px",
} as const;

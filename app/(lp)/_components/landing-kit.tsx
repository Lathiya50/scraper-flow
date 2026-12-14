// Small server-side pieces of the landing page: task icons and chips (task
// hue on the icon only), section headings, number formatting.
import { TaskRegistry } from "@/lib/workflow/task/registry";
import { taskColor } from "@/lib/workflow/task/colors";
import { taskGroups } from "@/lib/marketing/content";
import { cn } from "@/lib/utils";
import type { TaskType } from "@/types/TaskType";

export const nf = new Intl.NumberFormat("en-US");

export const ring =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** The task type behind a registry label, e.g. "Launch browser" -> LAUNCH_BROWSER. */
export function typeForLabel(label: string): TaskType | undefined {
  for (const g of taskGroups) {
    const t = g.tasks.find((x) => x.label === label);
    if (t) return t.type;
  }
  return undefined;
}

export function TaskIcon({
  type,
  size = 16,
  className,
}: {
  type: TaskType | undefined;
  size?: number;
  className?: string;
}) {
  if (!type) return null;
  const Icon = TaskRegistry[type].icon;
  return (
    <Icon
      aria-hidden
      size={size}
      strokeWidth={1.75}
      className={cn("shrink-0", taskColor(type).text, className)}
    />
  );
}

/** One chip per task: hue icon and label. */
export function TaskChip({ label, className }: { label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border bg-card px-2 py-1 text-xs", className)}>
      <TaskIcon type={typeForLabel(label)} size={13} />
      {label}
    </span>
  );
}

/** Section h2 with an optional intro paragraph directly after it. */
export function SectionHead({
  id,
  title,
  lead,
  className,
}: {
  id: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <h2 id={id} className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h2>
      {lead && <p className="mt-3 text-pretty text-[15px] leading-relaxed text-muted-foreground">{lead}</p>}
    </div>
  );
}

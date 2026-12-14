"use client";
// The landing page's task list, filterable by group. Every task is in the
// server HTML ("All" is the default). Icons are rendered on the server and
// passed in, so the task registry stays out of the client bundle.
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type FilterTask = { type: string; label: string; credits: number; group: string; icon: ReactNode };

export function TaskFilter({ tasks, groups }: { tasks: FilterTask[]; groups: string[] }) {
  const [active, setActive] = useState("All");
  const [epoch, setEpoch] = useState(0);
  const shown = active === "All" ? tasks : tasks.filter((t) => t.group === active);
  return (
    <div>
      <div role="group" aria-label="Filter tasks by group" className="-mx-1 flex flex-wrap gap-1.5">
        {["All", ...groups].map((name) => {
          const count = name === "All" ? tasks.length : tasks.filter((t) => t.group === name).length;
          const on = name === active;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setActive(name);
                setEpoch((e) => e + 1);
              }}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm transition-colors duration-150 ease-out sm:min-h-9",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                on ? "border-foreground bg-foreground text-background" : "bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {name}
              <span className={cn("font-mono text-xs tabular-nums", on ? "text-background/70" : "text-muted-foreground")}>
                {count}
              </span>
            </button>
          );
        })}
      </div>
      <ul
        key={epoch}
        aria-label={`${active} tasks and their cost in credits per run`}
        aria-live="polite"
        className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
      >
        {shown.map((t, i) => (
          <li
            key={t.type}
            style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}
            className={cn(
              "flex min-h-12 items-center gap-3 rounded-lg border bg-card px-3 py-2",
              // Only after a filter change; the first paint shows the list at once
              epoch > 0 && "motion-safe:animate-[chip-in_300ms_ease-out_both]"
            )}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-background">{t.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{t.label}</span>
              <span className="block text-xs text-muted-foreground">{t.group}</span>
            </span>
            <span className="font-mono text-sm tabular-nums">
              {t.credits}
              <span className="ml-1 text-xs text-muted-foreground">cr</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

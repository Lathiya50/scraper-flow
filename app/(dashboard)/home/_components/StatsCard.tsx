import React from "react";
import { LucideIcon } from "lucide-react";

interface Props {
  title: string;
  value: number;
  icon?: LucideIcon;
}
function StatsCard(props: Props) {
  const Icon = props.icon;
  return (
    <div className="flex h-full flex-col gap-2 rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 text-sm text-muted-foreground [overflow-wrap:anywhere]">{props.title}</p>
        {Icon && (
          <Icon
            aria-hidden
            size={16}
            strokeWidth={1.5}
            className="shrink-0 text-muted-foreground"
          />
        )}
      </div>
      <p className="break-words text-3xl font-medium tracking-tight tabular-nums">
        {props.value.toLocaleString("en-US")}
      </p>
    </div>
  );
}

export default StatsCard;

import React from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  value: number;
  icon?: LucideIcon;
  iconClassName?: string;
}
function StatsCard(props: Props) {
  const Icon = props.icon;
  return (
    <div className="flex h-full flex-col gap-2 rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{props.title}</p>
        {Icon && (
          <Icon
            aria-hidden
            size={16}
            strokeWidth={1.5}
            className={cn("shrink-0", props.iconClassName)}
          />
        )}
      </div>
      <p className="text-3xl font-medium tracking-tight tabular-nums">
        {props.value.toLocaleString("en-US")}
      </p>
    </div>
  );
}

export default StatsCard;

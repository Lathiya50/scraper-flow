import React from "react";
import { DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

// Each kind of thing keeps the colour it has in the sidebar
export type DialogTone = "purple" | "amber" | "blue" | "green" | "red";

const TONE: Record<DialogTone, string> = {
  purple: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  green: "bg-primary/10 text-primary",
  red: "bg-destructive/10 text-destructive",
};

export function DialogIconTile({
  icon: Icon,
  tone = "green",
}: {
  icon: LucideIcon;
  tone?: DialogTone;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg",
        TONE[tone]
      )}
    >
      <Icon size={18} strokeWidth={1.5} />
    </span>
  );
}

interface CustomDialogHeaderProps {
  title?: string;
  subtitle?: string;
  icon?: LucideIcon;
  tone?: DialogTone;
  titleClassName?: string;
  subtitleClassName?: string;
}

function CustomDialogHeader(props: CustomDialogHeaderProps) {
  return (
    <DialogHeader className="flex-row items-start gap-3 space-y-0 border-b px-6 pb-5 pr-12 text-left">
      {props.icon && <DialogIconTile icon={props.icon} tone={props.tone} />}
      <div className="flex min-w-0 flex-col gap-1">
        {props.title && (
          <DialogTitle className={cn("leading-6", props.titleClassName)}>
            {props.title}
          </DialogTitle>
        )}
        {props.subtitle && (
          <DialogDescription className={cn(props.subtitleClassName)}>
            {props.subtitle}
          </DialogDescription>
        )}
      </div>
    </DialogHeader>
  );
}

export default CustomDialogHeader;

// Bottom bar shared by form dialogs: Cancel on the left of the main action
export function DialogActions({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "-mx-6 flex items-center justify-end gap-2 border-t px-6 pt-4",
        className
      )}
    >
      {children}
    </div>
  );
}

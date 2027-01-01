import { Label } from "@/components/ui/label";
import { formatParamName } from "@/lib/format";
import { TaskParam } from "@/types/TaskType";
import React from "react";

// Shared styling for node parameter fields.
export const paramFieldClass =
  "h-8 rounded-md border-input bg-secondary px-2.5 text-[13px] focus-visible:ring-1 focus-visible:ring-offset-0 md:text-[13px]";
// nopan: a finger inside scrolls the text, not the canvas
export const paramTextareaClass =
  "nopan rounded-md border-input bg-secondary px-2.5 py-2 text-[13px] focus-visible:ring-1 focus-visible:ring-offset-0 md:text-[13px]";

// URLs, selectors and similar machine values read better in mono
export function isMonoParam(param: TaskParam) {
  return /url|selector|json|html|query|property/i.test(param.name);
}

export function ParamLabel({
  param,
  htmlFor,
}: {
  param: TaskParam;
  htmlFor?: string;
}) {
  return (
    <Label
      htmlFor={htmlFor}
      className="flex items-center gap-1 text-xs font-normal text-muted-foreground"
    >
      {formatParamName(param.name)}
      {param.required && (
        <span className="text-primary" aria-label="required">
          *
        </span>
      )}
    </Label>
  );
}

export function ParamHelper({ text }: { text?: string }) {
  if (!text) return null;
  return <p className="text-xs text-muted-foreground">{text}</p>;
}

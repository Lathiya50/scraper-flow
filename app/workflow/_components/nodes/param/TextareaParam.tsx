"use client";
import React, { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { ParamProps } from "@/types/appNode";
import { ParamHelper, ParamLabel, paramTextareaClass } from "./ParamLabel";
import { Textarea } from "@/components/ui/textarea";

function TextareaParam({
  param,
  value,
  updateNodeParamValue,
  disabled,
}: ParamProps) {
  const [internalValue, setInternalValue] = useState(value || "");
  const id = useId();

  useEffect(() => {
    setInternalValue(value || "");
  }, [value]);

  return (
    <div className="flex w-full flex-col gap-1.5">
      <ParamLabel param={param} htmlFor={id} />
      <Textarea
        id={id}
        disabled={disabled}
        className={cn(paramTextareaClass, "min-h-[80px] resize-y")}
        value={internalValue}
        placeholder="Enter text"
        onChange={(e) => setInternalValue(e.target.value)}
        onBlur={(e) => updateNodeParamValue(e.target.value)}
        rows={4}
      />
      <ParamHelper text={param.helperText} />
    </div>
  );
}

export default TextareaParam;

"use client";
import React, { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { ParamProps } from "@/types/appNode";
import {
  ParamHelper,
  ParamLabel,
  paramFieldClass,
  paramTextareaClass,
  isMonoParam,
} from "./ParamLabel";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

function StringParam({
  param,
  value,
  updateNodeParamValue,
  disabled,
}: ParamProps) {
  const [internalValue, setInternalValue] = useState(value ?? "");
  const id = useId();

  useEffect(() => {
    setInternalValue(value ?? "");
  }, [value]);

  let Component: any = Input;
  if (param.variant == "textarea") {
    Component = Textarea;
  }

  return (
    <div className="flex w-full flex-col gap-1.5">
      <ParamLabel param={param} htmlFor={id} />
      <Component
        id={id}
        disabled={disabled}
        className={cn(
          param.variant == "textarea"
            ? cn(paramTextareaClass, "min-h-[64px]")
            : paramFieldClass,
          isMonoParam(param) && "font-mono text-[12px] md:text-[12px]"
        )}
        value={internalValue}
        placeholder={
          disabled ? "Value comes from the connected node" : "Enter value here"
        }
        onChange={(e: any) => setInternalValue(e.target.value)}
        onBlur={(e: any) => updateNodeParamValue(e.target.value)}
      />
      <ParamHelper text={param.helperText} />
    </div>
  );
}

export default StringParam;

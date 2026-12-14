"use client";
import React, { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ParamProps } from "@/types/appNode";
import { ParamHelper, ParamLabel, paramFieldClass } from "./ParamLabel";

function NumberParam({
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    // Allow empty string, numbers, and decimal points
    if (newValue === "" || /^\d*\.?\d*$/.test(newValue)) {
      setInternalValue(newValue);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    updateNodeParamValue(newValue);
  };

  return (
    <div className="flex w-full flex-col gap-1.5">
      <ParamLabel param={param} htmlFor={id} />
      <Input
        id={id}
        disabled={disabled}
        className={cn(paramFieldClass, "font-mono tabular-nums")}
        type="number"
        value={internalValue}
        placeholder="0"
        onChange={handleChange}
        onBlur={handleBlur}
        min={0}
        step="any"
      />
      <ParamHelper text={param.helperText} />
    </div>
  );
}

export default NumberParam;

"use client";
import React, { useEffect, useId, useState } from "react";
import { Label } from "@/components/ui/label";
import { ParamProps } from "@/types/appNode";
import { ParamHelper, ParamLabel } from "./ParamLabel";
import { Switch } from "@/components/ui/switch";

function BooleanParam({
  param,
  value,
  updateNodeParamValue,
  disabled,
}: ParamProps) {
  const [internalValue, setInternalValue] = useState(value === "true");
  const id = useId();

  useEffect(() => {
    setInternalValue(value === "true");
  }, [value]);

  const handleChange = (checked: boolean) => {
    setInternalValue(checked);
    updateNodeParamValue(checked.toString());
  };

  return (
    <div className="flex w-full flex-col gap-1.5">
      <ParamLabel param={param} htmlFor={id} />
      <div className="flex items-center space-x-2">
        <Switch
          id={id}
          checked={internalValue}
          onCheckedChange={handleChange}
          disabled={disabled}
        />
        <Label htmlFor={id} className="text-[13px] font-normal text-foreground">
          {internalValue ? "True" : "False"}
        </Label>
      </div>
      <ParamHelper text={param.helperText} />
    </div>
  );
}

export default BooleanParam;

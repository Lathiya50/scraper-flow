"use client";
import React, { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ParamProps } from "@/types/appNode";
import { ParamHelper, ParamLabel, paramFieldClass } from "./ParamLabel";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type OptionType = {
  label: string;
  value: string;
};
export default function SelectParam({
  param,
  value,
  updateNodeParamValue,
  disabled,
}: ParamProps) {
  const id = useId();
  return (
    <div className="flex w-full flex-col gap-1.5">
      <ParamLabel param={param} htmlFor={id} />
      <Select
        defaultValue={value}
        onValueChange={(value) => updateNodeParamValue(value)}
        disabled={disabled}
      >
        <SelectTrigger id={id} className={cn(paramFieldClass, "w-full")}>
          <SelectValue placeholder="Select an option" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Options</SelectLabel>
            {param?.options?.map((option: OptionType) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <ParamHelper text={param.helperText} />
    </div>
  );
}

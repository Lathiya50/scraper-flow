"use client";
import React, { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { ParamProps } from "@/types/appNode";
import { ParamHelper, ParamLabel, paramTextareaClass } from "./ParamLabel";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";

function JsonParam({
  param,
  value,
  updateNodeParamValue,
  disabled,
}: ParamProps) {
  const [internalValue, setInternalValue] = useState(value || "");
  const [jsonError, setJsonError] = useState<string | null>(null);
  const id = useId();

  useEffect(() => {
    setInternalValue(value || "");
  }, [value]);

  const validateJson = (jsonString: string) => {
    if (!jsonString.trim()) {
      setJsonError(null);
      return true;
    }

    try {
      JSON.parse(jsonString);
      setJsonError(null);
      return true;
    } catch (error) {
      setJsonError("Invalid JSON format");
      return false;
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setInternalValue(newValue);
    validateJson(newValue);
  };

  const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    if (validateJson(newValue)) {
      updateNodeParamValue(newValue);
      return;
    }
    // Invalid JSON is never saved: put back the saved value so what is shown
    // is what will be saved
    const savedValue = value || "";
    setInternalValue(savedValue);
    validateJson(savedValue);
    toast.error(`${param.name}: invalid JSON, change discarded`);
  };

  const formatJson = () => {
    try {
      const parsed = JSON.parse(internalValue);
      const formatted = JSON.stringify(parsed, null, 2);
      setInternalValue(formatted);
      updateNodeParamValue(formatted);
      setJsonError(null);
    } catch (error) {
      setJsonError("Cannot format invalid JSON");
    }
  };

  return (
    <div className="flex w-full flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <ParamLabel param={param} htmlFor={id} />
        {internalValue && !jsonError && (
          <button
            type="button"
            onClick={formatJson}
            className="rounded-sm text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            disabled={disabled}
          >
            Format
          </button>
        )}
      </div>
      <Textarea
        id={id}
        disabled={disabled}
        className={cn(
          paramTextareaClass,
          "min-h-[120px] resize-y font-mono text-[12px] md:text-[12px]",
          jsonError && "border-destructive/70 bg-destructive/5"
        )}
        value={internalValue}
        placeholder='{"key": "value"}'
        onChange={handleChange}
        onBlur={handleBlur}
        rows={6}
      />
      {jsonError && (
        <p className="flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle size={12} strokeWidth={1.5} />
          {jsonError}
        </p>
      )}
      <ParamHelper text={param.helperText} />
    </div>
  );
}

export default JsonParam;

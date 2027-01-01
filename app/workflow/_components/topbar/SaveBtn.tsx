"use client";
import { Button } from "@/components/ui/button";
import { useUnsavedChanges } from "@/components/context/UnsavedChangesContext";
import { CheckIcon } from "lucide-react";
import React from "react";

function SaveBtn() {
  const unsaved = useUnsavedChanges();
  return (
    <Button
      disabled={!unsaved || unsaved.isSaving}
      variant={"outline"}
      size={"sm"}
      onClick={() => unsaved?.save()}
    >
      <CheckIcon size={14} strokeWidth={1.5} />
      <span className="max-sm:sr-only">Save</span>
    </Button>
  );
}

export default SaveBtn;

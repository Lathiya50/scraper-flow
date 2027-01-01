"use client";
import React, { useEffect, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DialogIconTile } from "@/components/CustomDialogHeader";
import { Loader2Icon, TrashIcon } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // e.g. "workflow" or "credential"
  kind: string;
  name: string;
  // What else goes away, shown as a short list
  consequences: string[];
  isPending: boolean;
  onConfirm: () => void;
  // The button that opened the dialog: focus goes back to it on close (the
  // dialog has no trigger of its own, so Radix can't do this)
  returnFocusRef: React.RefObject<HTMLElement>;
}

// Delete confirmation: type the exact name, then delete. Stays open while
// deleting so the spinner is visible; the caller closes it on success.
export default function ConfirmDeleteDialog({
  open,
  onOpenChange,
  kind,
  name,
  consequences,
  isPending,
  onConfirm,
  returnFocusRef,
}: Props) {
  const [confirmText, setConfirmText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) setConfirmText("");
  }, [open]);
  const matches = confirmText === name;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return;
        onOpenChange(next);
      }}
    >
      <AlertDialogContent
        className="gap-0 p-0"
        onOpenAutoFocus={(e) => {
          // Start in the name field instead of on a button
          e.preventDefault();
          inputRef.current?.focus();
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          returnFocusRef.current?.focus();
        }}
      >
        <div className="flex min-w-0 items-start gap-3 border-b px-6 py-5">
          <DialogIconTile icon={TrashIcon} tone="red" />
          <div className="flex min-w-0 flex-col gap-1">
            <AlertDialogTitle className="leading-6">
              Delete {kind}
            </AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground [overflow-wrap:anywhere]">
                {name}
              </span> will
              be deleted permanently. This cannot be undone
            </AlertDialogDescription>
          </div>
        </div>
        <form
          className="flex min-w-0 flex-col gap-4 px-6 py-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (matches && !isPending) onConfirm();
          }}
        >
          {consequences.length > 0 && (
            <ul className="flex flex-col gap-1.5 rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-[13px] text-muted-foreground">
              {consequences.map((c) => (
                <li key={c} className="flex gap-2">
                  <span className="mt-[7px] size-1 shrink-0 rounded-full bg-destructive" />
                  {c}
                </li>
              ))}
            </ul>
          )}
          <label className="flex flex-col gap-2 text-[13px]">
            <span className="text-muted-foreground">
              Type{" "}
              <span className="font-mono text-foreground [overflow-wrap:anywhere]">
                {name}
              </span>{" "}
              to confirm
            </span>
            <Input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              ref={inputRef}
              autoComplete="off"
              spellCheck={false}
              disabled={isPending}
              className="font-mono"
            />
          </label>
          <div className="-mx-6 flex items-center justify-end gap-2 border-t px-6 pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!matches || isPending}
            >
              {isPending ? (
                <Loader2Icon className="animate-spin" />
              ) : (
                <TrashIcon strokeWidth={1.5} />
              )}
              {isPending ? "Deleting" : `Delete ${kind}`}
            </Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

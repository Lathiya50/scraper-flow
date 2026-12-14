"use client";
import React from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DialogIconTile, DialogTone } from "@/components/CustomDialogHeader";
import { Loader2Icon, LucideIcon } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  icon: LucideIcon;
  tone: DialogTone;
  title: string;
  description: string;
  points: string[];
  confirmLabel: string;
  pendingLabel: string;
  isPending: boolean;
  onConfirm: () => void;
}

// Confirmation for actions that change a workflow's state, like publish
export default function ConfirmActionDialog(props: Props) {
  const { open, onOpenChange, icon, tone, isPending } = props;
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return;
        onOpenChange(next);
      }}
    >
      <AlertDialogContent className="gap-0 p-0">
        <div className="flex items-start gap-3 border-b px-6 py-5">
          <DialogIconTile icon={icon} tone={tone} />
          <div className="flex min-w-0 flex-col gap-1">
            <AlertDialogTitle className="leading-6">{props.title}</AlertDialogTitle>
            <AlertDialogDescription>{props.description}</AlertDialogDescription>
          </div>
        </div>
        <ul className="flex flex-col gap-2 px-6 py-5 text-[13px] text-muted-foreground">
          {props.points.map((p) => (
            <li key={p} className="flex gap-2">
              <span className="mt-[7px] size-1 shrink-0 rounded-full bg-muted-foreground" />
              {p}
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-end gap-2 border-t px-6 py-4">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled={isPending} onClick={props.onConfirm}>
            {isPending && <Loader2Icon className="animate-spin" />}
            {isPending ? props.pendingLabel : props.confirmLabel}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

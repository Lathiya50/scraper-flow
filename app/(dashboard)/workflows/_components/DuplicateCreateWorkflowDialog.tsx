"use client";
import React, { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CopyIcon, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import CustomDialogHeader, {
  DialogActions,
} from "@/components/CustomDialogHeader";
import {
  duplicateWorkflowSchema,
  duplicateWorkflowSchemaType,
} from "@/schema/workflow";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { DuplicateWorkflow } from "@/actions/workflows/duplicateWorkflow";
import { cn } from "@/lib/utils";

interface Props {
  triggerText?: string;
  workflowId: string;
}

export default function DuplicateCreateWorkflowDialog({ workflowId }: Props) {
  const [open, setOpen] = useState(false);
  const form = useForm<duplicateWorkflowSchemaType>({
    resolver: zodResolver(duplicateWorkflowSchema),
    defaultValues: { workflowId, name: "", description: "" },
  });

  // Set at once, unlike isPending: stops a second submit before the button is
  // disabled, which would end in a false "already exists" error
  const submitting = useRef(false);
  const { mutate, isPending } = useMutation({
    mutationFn: DuplicateWorkflow,
    onSuccess: (result) => {
      if (result?.error) {
        toast.error(result.error, { id: "duplicate-workflow" });
        form.setError("name", { message: result.error });
        return;
      }
      toast.success("Duplicate workflow created successfully", {
        id: "duplicate-workflow",
      });
      setOpen(false);
    },
    onError: () => {
      toast.error("Failed to duplicate workflow", {
        id: "duplicate-workflow",
      });
    },
    onSettled: () => {
      submitting.current = false;
    },
  });
  const onSubmit = useCallback(
    (values: duplicateWorkflowSchemaType) => {
      if (submitting.current) return;
      submitting.current = true;
      toast.loading("Duplicating workflow…", {
        id: "duplicate-workflow",
      });
      mutate(values);
    },
    [mutate]
  );
  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        form.reset();
        setOpen(open);
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant={"ghost"}
          size={"icon"}
          className={cn(
            "h-7 w-7 coarse:size-10 shrink-0 text-muted-foreground opacity-0 transition-[opacity,background-color] duration-150 ease-out focus-visible:opacity-100 group-hover/card:opacity-100",
            // Touch screens have no hover: always show it there
            "[@media(hover:none)]:opacity-100"
          )}
          title="Duplicate workflow"
          aria-label="Duplicate workflow"
        >
          <CopyIcon strokeWidth={1.5} />
        </Button>
      </DialogTrigger>
      <DialogContent className="px-0">
        <CustomDialogHeader
          icon={CopyIcon}
          title="Duplicate workflow"
          subtitle="Creates a copy of this workflow as a new draft"
        />
        <div className="px-6 pt-1">
          <Form {...form}>
            <form
              className="w-full space-y-5"
              onSubmit={form.handleSubmit(onSubmit)}
            >
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Daily price check copy"
                        autoFocus
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Choose a descriptive and unique name
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      Description
                      <span className="font-normal text-muted-foreground">
                        (optional)
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        className="resize-none"
                        rows={3}
                        placeholder="What it scrapes and where the results go"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      A short note on what this workflow does
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogActions>
                <DialogClose asChild>
                  <Button type="button" variant="outline" disabled={isPending}>
                    Cancel
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="animate-spin" />}
                  {isPending ? "Duplicating…" : "Duplicate"}
                </Button>
              </DialogActions>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

"use client";
import React, { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, PlusIcon, WorkflowIcon } from "lucide-react";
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
  createWorkflowSchema,
  createWorkflowSchemaType,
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
import { CreateWorkFlow } from "@/actions/workflows/createWorkflow";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

interface CreateWorkflowDialogProps {
  triggerText?: string;
}

function CreateWorkflowDialog(props: CreateWorkflowDialogProps) {
  const { triggerText } = props;
  const [open, setOpen] = useState(false);
  const form = useForm<createWorkflowSchemaType>({
    resolver: zodResolver(createWorkflowSchema),
    defaultValues: { name: "", description: "" },
  });

  // Set at once, unlike isPending: stops a second submit before the button is
  // disabled, which would end in a false "already exists" error
  const submitting = useRef(false);
  const { mutate, isPending } = useMutation({
    mutationFn: CreateWorkFlow,
    onSuccess: (result) => {
      if (result?.error) {
        toast.error(result.error, { id: "create-workflow-success" });
        form.setError("name", { message: result.error });
        return;
      }
      toast.success("Workflow created, opening the editor", {
        id: "create-workflow-success",
      });
    },
    onError: () => {
      toast.error("Failed to create workflow", {
        id: "create-workflow-success",
      });
    },
    onSettled: () => {
      submitting.current = false;
    },
  });
  const onSubmit = useCallback(
    (values: createWorkflowSchemaType) => {
      if (submitting.current) return;
      submitting.current = true;
      toast.loading("Creating workflow…", {
        id: "create-workflow-success",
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
        {/* Wraps when the browser's text size is very large */}
        <Button className="h-auto min-h-9 max-w-full whitespace-normal coarse:min-h-10">
          <PlusIcon strokeWidth={1.5} />
          {triggerText ?? "Create workflow"}
        </Button>
      </DialogTrigger>
      <DialogContent className="px-0">
        <CustomDialogHeader
          icon={WorkflowIcon}
          title="Create workflow"
          subtitle="Name it, then build the steps in the editor"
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
                        placeholder="e.g. Daily price check"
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
                  {isPending ? "Creating…" : "Create and open editor"}
                </Button>
              </DialogActions>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default CreateWorkflowDialog;

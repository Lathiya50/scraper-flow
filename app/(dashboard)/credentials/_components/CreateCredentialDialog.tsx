"use client";
import React, { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Mail,
  Key,
  Settings,
  KeyRoundIcon,
  PlusIcon,
} from "lucide-react";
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
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CreateCredential } from "@/actions/credentials/createCredential";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  createCredentialSchema,
  createCredentialSchemaType,
  CredentialType,
  CredentialTypeValue,
} from "@/schema/credential";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface Props {
  triggerText?: string;
}

export default function CreateCredentialDialog(props: Props) {
  const { triggerText } = props;
  const [open, setOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<CredentialTypeValue>(
    CredentialType.SMTP_EMAIL
  );
  const form = useForm<createCredentialSchemaType>({
    resolver: zodResolver(createCredentialSchema),
    defaultValues: {
      name: "",
      description: "",
      credentialData: {
        type: CredentialType.SMTP_EMAIL,
        data: {
          email: "",
          password: "",
        },
      },
    },
  });
  const resetForm = () => {
    form.reset({
      name: "",
      description: "",
      credentialData: {
        type: CredentialType.SMTP_EMAIL,
        data: {
          email: "",
          password: "",
        },
      },
    });
    setSelectedType(CredentialType.SMTP_EMAIL);
  };
  const queryClient = useQueryClient();
  // Set at once, unlike isPending: stops a second submit before the button is
  // disabled, which would end in a false "already exists" error
  const submitting = useRef(false);
  const { mutate, isPending } = useMutation({
    mutationFn: CreateCredential,
    onSuccess: (result) => {
      if (result?.error) {
        toast.error(result.error, { id: "create-credential" });
        form.setError("name", { message: result.error });
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["credentials-for-user"] });
      toast.success("Credential saved", {
        id: "create-credential",
      });
      resetForm();
      setOpen(false);
    },
    // Thrown messages are replaced by a generic one in production
    onError: () => {
      toast.error("Could not save the credential, try again", {
        id: "create-credential",
      });
    },
    onSettled: () => {
      submitting.current = false;
    },
  });

  const onSubmit = useCallback(
    (values: createCredentialSchemaType) => {
      if (submitting.current) return;
      submitting.current = true;
      toast.loading("Saving credential…", {
        id: "create-credential",
      });
      mutate(values);
    },
    [mutate]
  );
  const handleTypeChange = (type: CredentialTypeValue) => {
    setSelectedType(type);
    form.setValue("credentialData.type", type);

    switch (type) {
      case CredentialType.SMTP_EMAIL:
        form.setValue("credentialData.data", {
          email: "",
          password: "",
        });
        break;
      case CredentialType.API_KEY:
        form.setValue("credentialData.data", {
          apiKey: "",
          apiSecret: "",
          baseUrl: "",
          headers: {},
        });
        break;
      case CredentialType.CUSTOM:
        form.setValue("credentialData.data", {
          value: "",
        });
        break;
    }
  };
  const credentialTypes = [
    {
      value: CredentialType.SMTP_EMAIL,
      label: "Gmail account",
      description: "Send email from a Gmail address",
      namePlaceholder: "e.g. Reports Gmail",
      icon: Mail,
    },
    {
      value: CredentialType.API_KEY,
      label: "API key",
      description: "Key and secret for an API",
      namePlaceholder: "e.g. Weather API key",
      icon: Key,
    },
    {
      value: CredentialType.CUSTOM,
      label: "Custom",
      description: "Any other secret value",
      namePlaceholder: "e.g. Proxy login",
      icon: Settings,
    },
  ];

  // Radio groups move with the arrow keys and are one Tab stop
  const handleTypeKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = ["ArrowRight", "ArrowDown"].includes(e.key)
      ? 1
      : ["ArrowLeft", "ArrowUp"].includes(e.key)
        ? -1
        : 0;
    if (!step) return;
    e.preventDefault();
    const count = credentialTypes.length;
    const current = credentialTypes.findIndex((t) => t.value === selectedType);
    const next = (current + step + count) % count;
    handleTypeChange(credentialTypes[next].value);
    e.currentTarget
      .querySelectorAll<HTMLButtonElement>('[role="radio"]')
      [next]?.focus();
  };

  const renderTypeSpecificFields = () => {
    switch (selectedType) {
      case CredentialType.SMTP_EMAIL:
        return (
          <div className="space-y-4">
            <p className="rounded-lg border bg-secondary px-4 py-3 text-sm text-muted-foreground">
              Only Gmail accounts are supported for sending email for now. Use
              an address ending in @gmail.com or @googlemail.com
            </p>
            <FormField
              control={form.control}
              name="credentialData.data.email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gmail address</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="your-email@gmail.com"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="credentialData.data.password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gmail app password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="16-character app password"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Use a Gmail app password, not your regular password.{" "}
                    <a
                      href="https://support.google.com/accounts/answer/185833"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-sm text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Learn how to create one
                    </a>
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      case CredentialType.API_KEY:
        return (
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="credentialData.data.apiKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>API key</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Your API key"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="credentialData.data.apiSecret"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-1">
                    API secret
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Your API secret"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="credentialData.data.baseUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-1">
                    Base URL
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="https://api.example.com/v1"
                      className="font-mono"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    For an AI provider compatible with OpenAI. Leave empty to
                    use OpenAI
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      case CredentialType.CUSTOM:
        return (
          <FormField
            control={form.control}
            name="credentialData.data.value"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Credential value</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Secret value, JSON recommended for structured data"
                    className="min-h-[100px] resize-none font-mono"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  For structured data, use JSON
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        );

      default:
        return null;
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Don't keep typed secrets around after Cancel / close
        if (!next) resetForm();
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        {/* Wraps when the browser's text size is very large */}
        <Button className="h-auto min-h-9 max-w-full whitespace-normal coarse:min-h-10">
          <PlusIcon strokeWidth={1.5} />
          {triggerText ?? "Create"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto px-0 pb-0">
        <CustomDialogHeader
          icon={KeyRoundIcon}
          title="Add credential"
          subtitle="Save an account or key for your workflows to use"
        />
        <div className="px-6 pt-1">
          <Form {...form}>
            <form
              className="space-y-6 w-full"
              onSubmit={form.handleSubmit(onSubmit)}
            >
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={
                            credentialTypes.find((t) => t.value === selectedType)
                              ?.namePlaceholder
                          }
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        A unique name to identify this credential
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
                        <Input placeholder="What this credential is for" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <p className="text-sm font-medium" id="credential-type-label">
                    Type
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Choose what kind of credential to save
                  </p>
                </div>
                <div
                  role="radiogroup"
                  aria-labelledby="credential-type-label"
                  className="grid gap-2 sm:grid-cols-3"
                  onKeyDown={handleTypeKeyDown}
                >
                  {credentialTypes.map((type) => {
                    const Icon = type.icon;
                    const selected = selectedType === type.value;
                    return (
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        tabIndex={selected ? 0 : -1}
                        key={type.value}
                        className={cn(
                          "flex flex-col gap-1 rounded-lg border p-3 text-left transition-colors duration-150 ease-out hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background",
                          selected && "border-primary bg-primary/5 hover:bg-primary/5"
                        )}
                        onClick={() => handleTypeChange(type.value)}
                      >
                        <span className="flex items-center gap-2 text-sm font-medium">
                          <Icon
                            size={16}
                            strokeWidth={1.5}
                            className="text-muted-foreground"
                          />
                          {type.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {type.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4 border-t pt-6">
                {renderTypeSpecificFields()}
              </div>

              <DialogActions className="sticky bottom-0 z-10 bg-card pb-6">
                <DialogClose asChild>
                  <Button type="button" variant="outline" disabled={isPending}>
                    Cancel
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="animate-spin" />}
                  {isPending ? "Saving…" : "Save credential"}
                </Button>
              </DialogActions>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

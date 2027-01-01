"use client";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { Download, Loader2Icon } from "lucide-react";
import React from "react";
import { toast } from "sonner";
import { DownloadInvoice } from "../downloadInvoice";

function InvoiceBtn({ id }: { id: string }) {
  const mutation = useMutation({
    mutationFn: DownloadInvoice,
    onSuccess: (data) => {
      if (!data) {
        toast.error("Invoice is not available yet", {
          id: "invoice-download",
        });
        return;
      }
      window.location.href = data;
    },
    onError: (error) => {
      toast.error("Download invoice failed. Please try again later", {
        id: "invoice-download",
      });
    },
  });
  return (
    <Button
      variant={"ghost"}
      size={"sm"}
      className="h-7 coarse:h-10 coarse:min-w-10 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
      disabled={mutation.isPending}
      onClick={() => mutation.mutate(id)}
    >
      {mutation.isPending ? (
        <Loader2Icon className="animate-spin" strokeWidth={1.5} />
      ) : (
        <Download strokeWidth={1.5} />
      )}
      <span className="max-sm:sr-only">Invoice</span>
    </Button>
  );
}

export default InvoiceBtn;

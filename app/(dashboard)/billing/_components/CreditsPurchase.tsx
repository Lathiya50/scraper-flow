"use client";
import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CreditsPack, PackId } from "@/types/billing";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { PurchaseCredits } from "@/actions/billing/purchaseCredits";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ZapIcon } from "lucide-react";

const packTag: Partial<Record<PackId, string>> = {
  [PackId.SMALL]: "Starter",
  [PackId.LARGE]: "Most credits",
};

function CreditsPurchase() {
  const [selectedPack, setSelectedPack] = React.useState(PackId.MEDIUM);
  const packRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const mutation = useMutation({
    mutationFn: async (packId: PackId) => {
      const url = await PurchaseCredits(packId);
      // A failed request can resolve with nothing instead of throwing
      if (!url) throw new Error("No checkout URL");
      return url;
    },
    onSuccess: (url) => {
      window.location.href = url;
    },
    // Production builds hide server error messages, so don't show them
    onError: () => {
      toast.error("Could not start checkout. Please try again", {
        id: "purchase-credits",
      });
    },
  });
  // Still busy after success: the browser is opening Stripe
  const isOpening = mutation.isPending || mutation.isSuccess;

  // Back from Stripe can restore this page exactly as it was left
  const { reset } = mutation;
  React.useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) reset();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [reset]);

  const selected =
    CreditsPack.find((pack) => pack.id === selectedPack) ?? CreditsPack[0];

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (index + 1) % CreditsPack.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (index - 1 + CreditsPack.length) % CreditsPack.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = CreditsPack.length - 1;
    }
    if (next === -1) return;
    event.preventDefault();
    setSelectedPack(CreditsPack[next].id);
    packRefs.current[next]?.focus();
  };

  return (
    <Card>
      <CardHeader className="space-y-1 p-6 pb-4">
        <CardTitle>Buy credits</CardTitle>
        <CardDescription>
          Choose a credit pack. Checkout is handled by Stripe
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 px-6 pb-6">
        <div
          role="radiogroup"
          aria-label="Credit pack"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3"
        >
          {CreditsPack.map((pack, index) => {
            const isSelected = selectedPack === pack.id;
            return (
              <button
                key={pack.id}
                ref={(el) => {
                  packRefs.current[index] = el;
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelectedPack(pack.id)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className={cn(
                  "flex flex-col gap-1 rounded-xl border p-4 text-left ring-offset-background transition-colors duration-150 ease-out hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  isSelected && "border-primary bg-primary/5 hover:bg-primary/5"
                )}
              >
                <span className="mb-2 flex min-h-5 flex-wrap items-center justify-between gap-2">
                  <ZapIcon
                    aria-hidden
                    size={16}
                    strokeWidth={1.5}
                    className="text-muted-foreground"
                  />
                  {isSelected ? (
                    <span className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
                      Selected
                    </span>
                  ) : (
                    packTag[pack.id] && (
                      <span className="rounded-md border px-2 py-0.5 text-[11px] text-muted-foreground">
                        {packTag[pack.id]}
                      </span>
                    )
                  )}
                </span>
                <span className="text-sm font-medium">{pack.name}</span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {pack.label}
                </span>
                <span className="mt-2 text-2xl font-medium tabular-nums">
                  ${(pack.price / 100).toFixed(2)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground sm:flex-1">
            {selected.name} ·{" "}
            <span className="font-mono tabular-nums">
              {selected.credits.toLocaleString("en-US")}
            </span>{" "}
            credits · checkout by Stripe
          </p>
          <Button
            disabled={isOpening}
            onClick={() => mutation.mutate(selectedPack)}
          >
            {isOpening ? "Opening Stripe…" : "Continue to checkout"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default CreditsPurchase;

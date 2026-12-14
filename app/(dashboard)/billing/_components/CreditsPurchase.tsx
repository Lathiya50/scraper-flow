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

const packStyle: Record<PackId, { iconClassName: string; tag?: string }> = {
  [PackId.SMALL]: {
    iconClassName: "text-blue-600 dark:text-blue-400",
    tag: "Starter",
  },
  [PackId.MEDIUM]: {
    iconClassName: "text-purple-600 dark:text-purple-400",
  },
  [PackId.LARGE]: {
    iconClassName: "text-amber-600 dark:text-amber-400",
    tag: "Most credits",
  },
};

function CreditsPurchase() {
  const [selectedPack, setSelectedPack] = React.useState(PackId.MEDIUM);
  const packRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const mutation = useMutation({
    mutationFn: PurchaseCredits,
    onError: (error) => {
      toast.error(error.message || "Failed to start checkout", {
        id: "purchase-credits",
      });
    },
  });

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
          className="grid gap-3 sm:grid-cols-3"
        >
          {CreditsPack.map((pack, index) => {
            const isSelected = selectedPack === pack.id;
            const style = packStyle[pack.id];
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
                <span className="mb-2 flex h-5 items-center justify-between gap-2">
                  <ZapIcon
                    aria-hidden
                    size={16}
                    strokeWidth={1.5}
                    className={style.iconClassName}
                  />
                  {isSelected ? (
                    <span className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
                      Selected
                    </span>
                  ) : (
                    style.tag && (
                      <span className="rounded-md border px-2 py-0.5 text-[11px] text-muted-foreground">
                        {style.tag}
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

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {selected.name} ·{" "}
            <span className="font-mono tabular-nums">
              {selected.credits.toLocaleString("en-US")}
            </span>{" "}
            credits · checkout by Stripe
          </p>
          <Button
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(selectedPack)}
          >
            Continue to checkout
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default CreditsPurchase;

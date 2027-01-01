"use client";
import { ConfirmCheckout } from "@/actions/billing/confirmCheckout";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

const TOAST_ID = "checkout-return";
const MAX_ATTEMPTS = 8;
const RETRY_MS = 2000;

// Tells the user how their Stripe checkout ended when they come back from it
export default function CheckoutReturn() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const cancelled = searchParams.get("checkout") === "cancelled";
  // Clearing the URL re-renders this with no params, and dev runs effects twice
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current || (!sessionId && !cancelled)) return;
    handled.current = true;
    // So a reload or a bookmark doesn't show the message again
    router.replace("/billing", { scroll: false });

    if (!sessionId) {
      toast.info("Checkout cancelled. You were not charged", { id: TOAST_ID });
      return;
    }

    const confirm = async () => {
      let processing = false;
      // Clears what an earlier try left on the same toast
      toast.loading("Confirming your payment…", {
        id: TOAST_ID,
        description: undefined,
        action: undefined,
        duration: undefined,
        closeButton: undefined,
      });
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        if (attempt > 0) await new Promise((r) => setTimeout(r, RETRY_MS));
        const result = await ConfirmCheckout(sessionId).catch(() => null);
        if (result?.status === "credited") {
          toast.success(
            // Also shown when an old return link is opened again
            `Payment confirmed. This purchase added ${result.credits.toLocaleString("en-US")} credits`,
            { id: TOAST_ID }
          );
          queryClient.invalidateQueries({
            queryKey: ["user-available-credits"],
          });
          router.refresh();
          return;
        }
        if (result?.status === "not_found") {
          toast.error("This payment could not be found", { id: TOAST_ID });
          return;
        }
        processing = result?.status === "pending";
      }
      if (processing) {
        toast.info("Your payment is still processing", {
          id: TOAST_ID,
          description: "Credits are added as soon as Stripe confirms it",
        });
        return;
      }
      toast.error("Could not confirm your payment", {
        id: TOAST_ID,
        description: "If you were charged, try again in a moment",
        duration: Infinity,
        closeButton: true,
        action: { label: "Try again", onClick: retry },
      });
    };
    // Sonner closes a toast when its action is clicked, unless prevented
    const retry = (event: React.MouseEvent) => {
      event.preventDefault();
      confirm();
    };
    confirm();
  }, [sessionId, cancelled, router, queryClient]);

  return null;
}

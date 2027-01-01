"use client";
import { UserButton } from "@clerk/nextjs";
import useHydrated from "./hooks/useHydrated";

// Clerk renders nothing on the server but its button as soon as its script has
// loaded. If that happens before React hydrates, the page fails to hydrate and
// is rendered again from scratch, so wait for hydration. The box keeps the
// header from shifting when the button appears
export function HeaderUserButton() {
  const hydrated = useHydrated();
  return (
    <div className="flex size-7 items-center justify-center coarse:size-10">
      {hydrated && (
        <UserButton
          appearance={{ elements: { userButtonTrigger: "coarse:!p-1.5" } }}
        />
      )}
    </div>
  );
}

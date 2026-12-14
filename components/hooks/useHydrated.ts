import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// false while rendering on the server and during hydration, true afterwards
// (and immediately for components mounted later on the client). No effect or
// extra state: React re-renders once after hydration when the snapshots differ.
export default function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}

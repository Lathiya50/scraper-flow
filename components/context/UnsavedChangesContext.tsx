"use client";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Edge, useReactFlow, useStore } from "@xyflow/react";
import { TriangleAlertIcon } from "lucide-react";
import { toast } from "sonner";
import { UpdateWorkflow } from "@/actions/workflows/updateWorkflow";
import ConfirmActionDialog from "@/components/ConfirmActionDialog";
import { setHistoryBlocker } from "@/components/providers/HistoryGuard";
import { AppNode } from "@/types/appNode";

interface UnsavedChangesContextType {
  isDirty: boolean;
  isSaving: boolean;
  save: () => void;
  // Call when this definition was stored some other way (publishing)
  markSaved: (definition: string) => void;
  // Runs the action now, or after the user confirms if there are unsaved steps
  guard: (leave: () => void) => void;
}

const UnsavedChangesContext = createContext<UnsavedChangesContextType | null>(
  null
);

// Null outside the editor (the runs pages share the top bar)
export function useUnsavedChanges() {
  return useContext(UnsavedChangesContext);
}

// Only what the user edits. Panning, selecting and measuring also change the
// flow, and focusing an empty field stores "" for it: none of these count.
function fingerprint(nodes: AppNode[], edges: Edge[]) {
  return JSON.stringify([
    nodes.map((node) => [
      node.id,
      node.data.type,
      node.position.x,
      node.position.y,
      Object.entries(node.data.inputs ?? {})
        .filter(([, value]) => value)
        .sort(([a], [b]) => (a < b ? -1 : 1)),
    ]),
    edges
      .map((edge) =>
        [edge.source, edge.sourceHandle, edge.target, edge.targetHandle].join()
      )
      .sort(),
  ]);
}

function fingerprintDefinition(definition: string) {
  try {
    const flow = JSON.parse(definition);
    return fingerprint(flow?.nodes ?? [], flow?.edges ?? []);
  } catch {
    return fingerprint([], []);
  }
}

export function UnsavedChangesProvider({
  workflowId,
  definition,
  readOnly,
  children,
}: {
  workflowId: string;
  definition: string;
  readOnly: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { toObject } = useReactFlow<AppNode, Edge>();
  const [saved, setSaved] = useState(() => fingerprintDefinition(definition));

  // The store updates on every pan and mouse move; only recompute when the
  // nodes or edges themselves changed
  const cache = useRef<{ nodes?: AppNode[]; edges?: Edge[]; value: string }>({
    value: "",
  });
  const current = useStore((state) => {
    const nodes = state.nodes as AppNode[];
    if (
      cache.current.nodes !== nodes ||
      cache.current.edges !== state.edges
    ) {
      cache.current = {
        nodes,
        edges: state.edges,
        // Empty until the canvas mounts: the entry point can't be deleted
        value: nodes.length ? fingerprint(nodes, state.edges) : "",
      };
    }
    return cache.current.value;
  });
  // Fields store their value on blur, so text still being typed counts too
  const [isTyping, setIsTyping] = useState(false);
  const isDirty =
    !readOnly && (isTyping || (current !== "" && current !== saved));

  const markSaved = useCallback(
    (stored: string) => setSaved(fingerprintDefinition(stored)),
    []
  );

  const [pendingLeave, setPendingLeave] = useState<{ go: () => void } | null>(
    null
  );
  // Set at once, unlike isPending, so a double click saves once
  const saving = useRef(false);
  const { mutate, isPending } = useMutation({
    mutationFn: UpdateWorkflow,
    // Offline, fail right away instead of waiting with the dialog locked
    networkMode: "always",
    onSuccess: (_, variables) => {
      markSaved(variables.definition);
      toast.success("Workflow saved", { id: "save-workflow" });
      // Also covers a save already running when the dialog opened. Stay if
      // something changed since that save started.
      if (
        pendingLeave &&
        cache.current.value === fingerprintDefinition(variables.definition)
      ) {
        leaveNow();
      }
    },
    onError: () => {
      toast.error("Failed to save workflow", { id: "save-workflow" });
    },
    onSettled: () => {
      saving.current = false;
    },
  });
  const save = useCallback(() => {
    if (saving.current) return;
    saving.current = true;
    toast.loading("Saving workflow…", { id: "save-workflow" });
    mutate({ id: workflowId, definition: JSON.stringify(toObject()) });
  }, [mutate, toObject, workflowId]);

  const dirtyRef = useRef(isDirty);
  dirtyRef.current = isDirty;
  // Set once the user chose to leave, so the navigation itself isn't blocked
  const leaving = useRef(false);

  const guard = useCallback((leave: () => void) => {
    if (dirtyRef.current && !leaving.current) setPendingLeave({ go: leave });
    else leave();
  }, []);

  const leaveNow = () => {
    leaving.current = true;
    setPendingLeave(null);
    pendingLeave?.go();
  };

  // Using the page again means the navigation didn't happen
  useEffect(() => {
    const stillHere = () => {
      leaving.current = false;
    };
    window.addEventListener("pointerdown", stillHere, true);
    window.addEventListener("keydown", stillHere, true);
    return () => {
      window.removeEventListener("pointerdown", stillHere, true);
      window.removeEventListener("keydown", stillHere, true);
    };
  }, []);

  // In-app links. The App Router has no "before navigation" event, so catch
  // the click on window, before next/link sees it.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!dirtyRef.current || leaving.current) return;
      if (event.button !== 0 || event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const link = (event.target as Element | null)?.closest?.("a[href]") as
        | HTMLAnchorElement
        | null
        | undefined;
      if (!link || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href, window.location.href);
      // Other sites are a full page load, which beforeunload covers
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;
      event.preventDefault();
      event.stopPropagation();
      setPendingLeave({
        go: () => router.push(url.pathname + url.search + url.hash),
      });
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [router]);

  // Browser back/forward. The URL has already changed when popstate fires, so
  // return to the editor's entry and ask first. That entry is read once, on
  // mount: later the URL can briefly be the page the user was heading for.
  useEffect(() => {
    if (readOnly) return;
    const { navigation } = window as {
      navigation?: {
        currentEntry: { key: string; index: number } | null;
        entries: () => { key: string }[];
      };
    };
    // Not its index: that shifts once the browser drops its oldest entries
    // (Chrome keeps 50)
    const editorKey = navigation?.currentEntry?.key;
    const editorState = window.history.state;
    const editorUrl = window.location.href;
    const onPopState = (event: PopStateEvent) => {
      if (!dirtyRef.current || leaving.current) return;
      if (window.location.href === editorUrl) return;
      event.stopImmediatePropagation();
      const index = navigation?.currentEntry?.index;
      const editorIndex =
        navigation?.entries().findIndex((entry) => entry.key === editorKey) ??
        -1;
      if (editorIndex !== -1 && index !== undefined) {
        const steps = index - editorIndex;
        window.history.go(-steps);
        setPendingLeave({ go: () => window.history.go(steps) });
        return;
      }
      // Without the Navigation API the direction is unknown: put the editor
      // back on top, so going back leads to the page the user was heading for
      window.history.pushState(editorState, "", editorUrl);
      setPendingLeave({ go: () => window.history.back() });
    };
    setHistoryBlocker(onPopState);
    return () => setHistoryBlocker(null);
  }, [readOnly]);

  // Reload, closing the tab, or another site
  useEffect(() => {
    if (readOnly) return;
    const onInput = (event: Event) => {
      if ((event.target as Element).closest?.(".react-flow__node")) {
        setIsTyping(true);
      }
    };
    const onFocusOut = () => setIsTyping(false);
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (leaving.current || !dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    document.addEventListener("input", onInput);
    document.addEventListener("focusout", onFocusOut);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("input", onInput);
      document.removeEventListener("focusout", onFocusOut);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [readOnly]);

  // Cmd/Ctrl+S saves instead of opening the browser's save dialog
  useEffect(() => {
    if (readOnly) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) {
        return;
      }
      if (event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      if (event.repeat || isPending || pendingLeave) return;
      // Store the field being typed in first, then save on the next frame
      const field = document.activeElement as HTMLElement | null;
      if (field?.closest(".react-flow__node")) {
        field.blur();
        field.focus();
      }
      requestAnimationFrame(save);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [readOnly, isPending, pendingLeave, save]);

  const value = useMemo(
    () => ({
      isDirty,
      isSaving: isPending,
      save,
      markSaved,
      guard,
    }),
    [isDirty, isPending, save, markSaved, guard]
  );

  return (
    <UnsavedChangesContext.Provider value={value}>
      {children}
      <ConfirmActionDialog
        open={!!pendingLeave}
        onOpenChange={(open) => !open && setPendingLeave(null)}
        icon={TriangleAlertIcon}
        title="Unsaved changes"
        description="Your latest changes to this workflow are not saved. If you leave now, they are lost"
        cancelLabel="Keep editing"
        secondaryLabel="Leave without saving"
        onSecondary={leaveNow}
        confirmLabel="Save and leave"
        pendingLabel="Saving"
        isPending={isPending}
        onConfirm={save}
      />
    </UnsavedChangesContext.Provider>
  );
}

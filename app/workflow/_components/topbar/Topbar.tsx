"use client";
import TooltipWrapper from "@/components/TooltipWrapper";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import React from "react";
import SaveBtn from "./SaveBtn";
import ExecuteBtn from "./ExecuteBtn";
import NavigationTabs from "./NavigationTabs";
import PublishBtn from "./PublishBtn";
import UnpublishBtn from "./UnpublishBtn";
import LiveRunStatus from "./LiveRunStatus";
import { useUnsavedChanges } from "@/components/context/UnsavedChangesContext";

interface Props {
  title: string;
  subtitle?: string;
  workflowId: string;
  hideButtons?: boolean;
  isPublished?: boolean;
}
// Opened in a new tab there is nothing to go back to. history.length also
// counts forward entries, so prefer the Navigation API where it exists.
export function goBack(router: ReturnType<typeof useRouter>) {
  const { navigation } = window as { navigation?: { canGoBack: boolean } };
  if (navigation?.canGoBack ?? window.history.length > 1) router.back();
  else router.push("/workflows");
}

function Topbar({
  title,
  subtitle,
  workflowId,
  hideButtons = false,
  isPublished = false,
}: Props) {
  const router = useRouter();
  const unsaved = useUnsavedChanges();
  const back = () => goBack(router);
  return (
    <header className="sticky top-0 z-10 flex w-full shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b bg-sidebar px-3 py-2.5 md:grid md:h-14 md:grid-cols-[1fr_auto_1fr] md:gap-4 md:py-0">
      {/* Keeps room for the name on phones: a run status wraps below instead */}
      <div className="flex min-w-32 flex-1 items-center gap-2 md:min-w-0">
        <TooltipWrapper content="Back">
          <Button
            variant={"ghost"}
            size={"icon"}
            className="h-8 w-8 shrink-0 coarse:h-10 coarse:w-10 text-muted-foreground"
            onClick={() => (unsaved ? unsaved.guard(back) : back())}
            aria-label="Back"
          >
            <ChevronLeftIcon size={16} strokeWidth={1.5} />
          </Button>
        </TooltipWrapper>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-medium leading-5">{title}</h1>
          {subtitle && (
            <p className="truncate font-mono text-[11px] leading-4 text-muted-foreground">
              {subtitle}
              {unsaved?.isDirty && " · Unsaved changes"}
            </p>
          )}
        </div>
      </div>
      <NavigationTabs workflowId={workflowId} />
      <div className="ml-auto flex items-center justify-end gap-2 max-[359px]:gap-1 coarse:[&_a]:h-10 coarse:[&_button]:h-10">
        {hideButtons === false && (
          <>
            <LiveRunStatus workflowId={workflowId} />
            {isPublished && <UnpublishBtn workflowId={workflowId} />}
            {!isPublished && (
              <>
                <SaveBtn />
                <PublishBtn workflowId={workflowId} />
              </>
            )}
            <ExecuteBtn workflowId={workflowId} isPublished={isPublished} />
          </>
        )}
      </div>
    </header>
  );
}

export default Topbar;

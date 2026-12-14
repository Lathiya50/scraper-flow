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

interface Props {
  title: string;
  subtitle?: string;
  workflowId: string;
  hideButtons?: boolean;
  isPublished?: boolean;
}
function Topbar({
  title,
  subtitle,
  workflowId,
  hideButtons = false,
  isPublished = false,
}: Props) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-10 grid h-14 w-full shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 border-b bg-sidebar px-3">
      <div className="flex min-w-0 items-center gap-2">
        <TooltipWrapper content="Back">
          <Button
            variant={"ghost"}
            size={"icon"}
            className="h-8 w-8 shrink-0 text-muted-foreground"
            onClick={() => router.back()}
            aria-label="Back"
          >
            <ChevronLeftIcon size={16} strokeWidth={1.5} />
          </Button>
        </TooltipWrapper>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium leading-5">{title}</p>
          {subtitle && (
            <p className="truncate font-mono text-[11px] leading-4 text-muted-foreground">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      <NavigationTabs workflowId={workflowId} />
      <div className="flex items-center justify-end gap-2">
        {hideButtons === false && (
          <>
            <LiveRunStatus workflowId={workflowId} />
            {isPublished && <UnpublishBtn workflowId={workflowId} />}
            {!isPublished && (
              <>
                <SaveBtn workflowId={workflowId} />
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

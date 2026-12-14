"use client";

import React, { useEffect, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { TaskType } from "@/types/TaskType";
import { TaskRegistry } from "@/lib/workflow/task/registry";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import TooltipWrapper from "@/components/TooltipWrapper";
import { taskColor } from "@/lib/workflow/task/colors";
import { cn } from "@/lib/utils";

const sectionTriggerClass =
  "rounded-md px-2 py-2 text-xs font-normal text-muted-foreground hover:text-foreground hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&>svg]:h-3.5 [&>svg]:w-3.5";
const sectionContentClass = "flex flex-col gap-0.5 pb-2";

function TaskMenu() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  // Sections start open; skip the accordion's open animation on the first
  // paint so the list doesn't grow from zero height on load (layout shift).
  // Toggling a section later still animates.
  const [animateSections, setAnimateSections] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimateSections(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };
  if (isCollapsed) {
    return (
      <aside className="flex h-full w-12 min-w-12 max-w-12 flex-col items-center border-r bg-sidebar py-3">
        <TooltipWrapper content="Expand task menu" side="right">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleCollapse}
            aria-label="Expand task menu"
            className="h-8 w-8 text-muted-foreground"
          >
            <ChevronRight size={16} strokeWidth={1.5} />
          </Button>
        </TooltipWrapper>
      </aside>
    );
  }
  return (
    <aside className="flex h-full w-[272px] min-w-[272px] max-w-[272px] flex-col border-r bg-sidebar">
      <div className="flex h-12 shrink-0 items-center justify-between pl-4 pr-2">
        <p className="text-sm font-medium">Tasks</p>
        <TooltipWrapper content="Collapse task menu" side="right">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleCollapse}
            aria-label="Collapse task menu"
            className="h-8 w-8 text-muted-foreground"
          >
            <ChevronLeft size={16} strokeWidth={1.5} />
          </Button>
        </TooltipWrapper>
      </div>
      <div className="flex-1 overflow-auto px-2 pb-4">
        <Accordion
          type="multiple"
          className={cn(
            "flex w-full flex-col gap-1",
            !animateSections && "[&_[data-state=open]]:!animate-none"
          )}
          defaultValue={[
            "extraction",
            "interactions",
            "timing",
            "results",
            "storage",
            "advanced",
            "communication",
          ]}
        >
          <AccordionItem className="border-none" value="interactions">
            <AccordionTrigger className={sectionTriggerClass}>
              User interactions
            </AccordionTrigger>
            <AccordionContent className={sectionContentClass}>
              <TaskMenuBtn taskType={TaskType.NAVIGATE_URL} />
              <TaskMenuBtn taskType={TaskType.FILL_INPUT} />
              <TaskMenuBtn taskType={TaskType.CLICK_ELEMENT} />
              <TaskMenuBtn taskType={TaskType.SCROLL_TO_ELEMENT} />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem className="border-none" value="extraction">
            <AccordionTrigger className={sectionTriggerClass}>
              Data extraction
            </AccordionTrigger>
            <AccordionContent className={sectionContentClass}>
              <TaskMenuBtn taskType={TaskType.PAGE_TO_HTML} />
              <TaskMenuBtn taskType={TaskType.EXTRACT_TEXT_FROM_ELEMENT} />
              <TaskMenuBtn taskType={TaskType.EXTRACT_DATA_WITH_AI} />
              <TaskMenuBtn taskType={TaskType.EXTRACT_TABLE_DATA} />
              <TaskMenuBtn taskType={TaskType.TAKE_SCREENSHOT} />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem className="border-none" value="storage">
            <AccordionTrigger className={sectionTriggerClass}>
              Data storage
            </AccordionTrigger>
            <AccordionContent className={sectionContentClass}>
              <TaskMenuBtn taskType={TaskType.READ_PROPERTY_FROM_JSON} />
              <TaskMenuBtn taskType={TaskType.ADD_PROPERTY_TO_JSON} />
              <TaskMenuBtn taskType={TaskType.DOWNLOAD_FILE} />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem className="border-none" value="timing">
            <AccordionTrigger className={sectionTriggerClass}>
              Timing controls
            </AccordionTrigger>
            <AccordionContent className={sectionContentClass}>
              <TaskMenuBtn taskType={TaskType.WAIT_FOR_ELEMENT} />
              <TaskMenuBtn taskType={TaskType.WAIT_DELAY} />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem className="border-none" value="results">
            <AccordionTrigger className={sectionTriggerClass}>
              Result delivery
            </AccordionTrigger>
            <AccordionContent className={sectionContentClass}>
              <TaskMenuBtn taskType={TaskType.DELIVER_VIA_WEBHOOK} />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem className="border-none" value="advanced">
            <AccordionTrigger className={sectionTriggerClass}>
              Advanced operations
            </AccordionTrigger>
            <AccordionContent className={sectionContentClass}>
              <TaskMenuBtn taskType={TaskType.CONDITIONAL_LOGIC} />
              <TaskMenuBtn taskType={TaskType.DATA_TRANSFORM} />
              {/* Loop is hidden: it doesn't actually repeat later steps. The
                  task and executor stay so existing workflows still run. */}
              <TaskMenuBtn taskType={TaskType.FILTER_DATA} />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem className="border-none" value="communication">
            <AccordionTrigger className={sectionTriggerClass}>
              Communication
            </AccordionTrigger>
            <AccordionContent className={sectionContentClass}>
              <TaskMenuBtn taskType={TaskType.SEND_EMAIL} />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </aside>
  );
}

export default TaskMenu;

function TaskMenuBtn({ taskType }: { taskType: TaskType }) {
  const task = TaskRegistry[taskType];
  const onDragStart = (event: React.DragEvent, type: TaskType) => {
    event.dataTransfer.setData("application/reactflow", type);
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <button
      type="button"
      draggable
      onDragStart={(event) => {
        onDragStart(event, taskType);
      }}
      className="flex h-9 w-full cursor-grab items-center gap-2 rounded-lg px-2 text-left text-[13px] text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
    >
      <task.icon
        size={16}
        strokeWidth={1.5}
        className={cn("shrink-0", taskColor(taskType).text)}
      />
      <span className="flex-1 truncate">{task.label}</span>
      <span
        className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground"
        aria-label={`${task.credits} credits`}
      >
        {task.credits} cr
      </span>
    </button>
  );
}

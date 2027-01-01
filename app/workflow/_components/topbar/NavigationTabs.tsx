"use client";
import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

function NavigationTabs({ workflowId }: { workflowId: string }) {
  const pathname = usePathname();
  const activeValue = pathname.split("/")[2];
  const tabs = [
    {
      value: "editor",
      label: "Editor",
      href: `/workflow/editor/${workflowId}`,
    },
    { value: "runs", label: "Runs", href: `/workflow/runs/${workflowId}` },
  ];
  return (
    <nav
      aria-label="Workflow views"
      className="order-last flex h-8 w-full coarse:h-11 items-center rounded-lg border bg-secondary p-0.5 md:order-none md:w-auto"
    >
      {tabs.map((tab) => {
        const isActive = activeValue === tab.value;
        return (
          <Link
            key={tab.value}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex h-full flex-1 items-center justify-center rounded-md border md:w-16 md:flex-none lg:w-24 border-transparent text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive && "border-border bg-card text-foreground"
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default NavigationTabs;

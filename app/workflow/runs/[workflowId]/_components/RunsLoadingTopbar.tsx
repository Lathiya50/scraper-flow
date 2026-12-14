"use client";

import React from "react";
import { useParams } from "next/navigation";
import Topbar from "@/app/workflow/_components/topbar/Topbar";

/**
 * The runs pages render the real Topbar with static titles, so loading.tsx
 * can render it too. loading.tsx gets no params, so read them here.
 */
export default function RunsLoadingTopbar({
  title,
  subtitle,
  subtitleFromExecutionId = false,
}: {
  title: string;
  subtitle?: string;
  /** Use the executionId route param as the subtitle (run detail page) */
  subtitleFromExecutionId?: boolean;
}) {
  const params = useParams<{ workflowId: string; executionId?: string }>();
  return (
    <Topbar
      workflowId={params?.workflowId ?? ""}
      title={title}
      subtitle={subtitleFromExecutionId ? params?.executionId : subtitle}
      hideButtons
    />
  );
}

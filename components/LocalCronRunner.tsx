"use client";

import { useEffect, useState } from "react";

/**
 * This component provides support for scheduled workflows in both development and production
 * It periodically fetches the cron API endpoint to check for scheduled workflows
 * In production, this works alongside Vercel cron jobs for reliable scheduling
 */
export function LocalCronRunner() {
  const [lastRun, setLastRun] = useState<Date | null>(null);
  const [workflowsTriggered, setWorkflowsTriggered] = useState(0);
  const [isRunnerActive, setIsRunnerActive] = useState(false);

  useEffect(() => {
    // Determine if we should enable the runner
    // Always enable in development, conditionally in production
    const shouldEnableRunner =
      process.env.NODE_ENV === "development" ||
      process.env.NEXT_PUBLIC_ENABLE_LOCAL_CRON === "true";

    if (shouldEnableRunner) {
      setIsRunnerActive(true);

      const checkCron = async () => {
        try {
          const response = await fetch("/api/workflows/cron", {
            // Prevent caching to ensure fresh checks
            cache: "no-store",
            headers: {
              pragma: "no-cache",
              "cache-control": "no-cache",
            },
          });

          if (response.ok) {
            const data = await response.json();
            setWorkflowsTriggered((prev) => prev + (data.workflowsToRun || 0));
            setLastRun(new Date());
            console.log(
              `Cron check completed: ${
                data.workflowsToRun || 0
              } workflows triggered`
            );
          } else {
            console.error(`Cron check failed with status ${response.status}`);
          }
        } catch (error) {
          console.error("Error checking cron:", error);
        }
      };

      // Run immediately on mount
      checkCron();

      // Set interval to run every 15 seconds for more frequent checks
      // This ensures workflows run closer to their scheduled times
      const intervalId = setInterval(checkCron, 60000);

      return () => clearInterval(intervalId);
    }
  }, []);

  // Don't render anything if runner is not active
  if (!isRunnerActive) return null;

  return (
    <div className="hidden">
      {/* Hidden component with data attributes for debugging */}
      <span data-last-cron-run={lastRun?.toISOString()} />
      <span data-workflows-triggered={workflowsTriggered} />
    </div>
  );
}

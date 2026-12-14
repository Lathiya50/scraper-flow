"use client";

import { useEffect, useState, useRef } from "react";
import { useAuth } from "@clerk/nextjs";

// Polling twice as often as the shortest schedule (1 minute) means timing
// jitter between polls can never skip a slot.
const POLLING_INTERVAL_MS = 30_000;

/**
 * Runs scheduled workflows during local development by polling the cron API
 * from the browser. In production an external cron calls the API instead.
 */
export function LocalCronRunner() {
  const [lastRun, setLastRun] = useState<Date | null>(null);
  const [workflowsTriggered, setWorkflowsTriggered] = useState(0);
  const [isRunnerActive, setIsRunnerActive] = useState(false);
  const failedAttemptsRef = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const backoffRef = useRef<NodeJS.Timeout | null>(null);

  // The cron route accepts a session in development, so only poll when signed
  // in (signed-out pages such as the landing page would just get 401s)
  const { isSignedIn } = useAuth();

  useEffect(() => {
    if (process.env.NODE_ENV === "development" && isSignedIn) {
      setIsRunnerActive(true);
      let unmounted = false;
      // One request at a time: a slow cron run must not stack up polls
      let inFlight = false;
      const abortController = new AbortController();

      const checkCron = async () => {
        if (unmounted || inFlight) return;
        inFlight = true;
        try {
          // Add a unique timestamp to prevent any API route caching
          const timestamp = Date.now();
          const response = await fetch(`/api/workflows/cron?ts=${timestamp}`, {
            cache: "no-store",
            signal: abortController.signal,
            headers: {
              pragma: "no-cache",
              "cache-control": "no-cache",
            },
          });

          if (response.ok) {
            const data = await response.json();
            if (unmounted) return;
            setWorkflowsTriggered((prev) => prev + (data.workflowsRun || 0));
            setLastRun(new Date());
            failedAttemptsRef.current = 0;
            console.log(
              `Cron check completed: ${
                data.workflowsRun || 0
              } workflows triggered. Next check in ${POLLING_INTERVAL_MS / 1000}s`
            );
            return;
          }
          failedAttemptsRef.current += 1;
          console.error(`Cron check failed with status ${response.status}`);
        } catch (error) {
          // Aborted because the component unmounted: not a failure
          if (unmounted) return;
          failedAttemptsRef.current += 1;
          console.error("Error checking cron:", error);
        } finally {
          inFlight = false;
        }

        // If we've had multiple consecutive failures (network errors or
        // non-2xx such as 401 when signed out), implement exponential backoff
        if (failedAttemptsRef.current > 3 && !unmounted) {
          const backoffTime = Math.min(
            POLLING_INTERVAL_MS * 2 ** (failedAttemptsRef.current - 3),
            900000
          ); // Max 15 minutes
          console.log(
            `Backing off cron checks for ${
              backoffTime / 1000
            }s due to repeated failures`
          );

          if (intervalRef.current) {
            clearInterval(intervalRef.current);
          }

          if (backoffRef.current) {
            clearTimeout(backoffRef.current);
          }
          backoffRef.current = setTimeout(() => {
            backoffRef.current = null;
            if (unmounted) return;
            checkCron();
            intervalRef.current = setInterval(checkCron, POLLING_INTERVAL_MS);
          }, backoffTime);

          return;
        }
      };

      checkCron();

      intervalRef.current = setInterval(checkCron, POLLING_INTERVAL_MS);

      return () => {
        unmounted = true;
        abortController.abort();
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
        // Also cancel a pending backoff, otherwise it would start a new
        // interval after unmount that nothing ever clears
        if (backoffRef.current) {
          clearTimeout(backoffRef.current);
        }
      };
    }
  }, [isSignedIn]);

  if (!isRunnerActive) return null;

  return (
    <div className="hidden">
      {/* Hidden component with data attributes for debugging */}
      <span data-last-cron-run={lastRun?.toISOString()} />
      <span data-workflows-triggered={workflowsTriggered} />
    </div>
  );
}

import { Period } from "@/types/analytics";
import { endOfMonth, intervalToDuration, startOfMonth } from "date-fns";

export function DatesToDurationString(
  end: Date | null | undefined,
  start: Date | null | undefined
) {
  if (!end || !start) return null;
  const timeElapsed = end.getTime() - start.getTime();
  if (timeElapsed < 1000) return `${timeElapsed}ms`;
  const duration = intervalToDuration({ start: 0, end: timeElapsed });
  // Runs longer than an hour would otherwise show only the leftover minutes
  const hours = (duration?.days || 0) * 24 + (duration?.hours || 0);
  return `${hours ? `${hours}h ` : ""}${duration?.minutes || 0}m ${
    duration?.seconds || 0
  }s`;
}

export function PeriodToDateRange(period: Period) {
  const startDate = startOfMonth(new Date(period.year, period.month));
  const endDate = endOfMonth(new Date(period.year, period.month));
  return {
    startDate,
    endDate,
  };
}

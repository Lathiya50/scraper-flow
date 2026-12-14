import parser from "cron-parser";
import cronstrue from "cronstrue";

/** Parses and validates a schedule: a standard cron expression or an interval like "5m". */
export function parseWorkflowSchedule(
  scheduleExpression: string,
  // The previous scheduled run: intervals advance from it instead of from now,
  // so a 5m schedule does not drift by up to one poll period every run
  previousRunAt?: Date | null
): {
  isValid: boolean;
  type: "cron" | "interval" | "invalid";
  readableDescription: string;
  nextRunDate: Date | null;
} {
  const intervalMatch = scheduleExpression.match(/^(\d+)([smhd])$/);
  if (intervalMatch) {
    const [, valueStr, unit] = intervalMatch;
    const value = parseInt(valueStr);

    if (isNaN(value) || value <= 0) {
      return {
        isValid: false,
        type: "invalid",
        readableDescription: "Invalid interval value",
        nextRunDate: null,
      };
    }
    // The scheduler polls once a minute, so shorter intervals cannot be honored
    if (unit === "s" && value < 60) {
      return {
        isValid: false,
        type: "invalid",
        readableDescription: "Interval must be at least 1 minute",
        nextRunDate: null,
      };
    }

    let unitLabel = "";
    switch (unit) {
      case "s":
        unitLabel = value === 1 ? "second" : "seconds";
        break;
      case "m":
        unitLabel = value === 1 ? "minute" : "minutes";
        break;
      case "h":
        unitLabel = value === 1 ? "hour" : "hours";
        break;
      case "d":
        unitLabel = value === 1 ? "day" : "days";
        break;
    }

    const nextRunDate = calculateNextRunForInterval(value, unit, previousRunAt);
    if (isNaN(nextRunDate.getTime())) {
      return {
        isValid: false,
        type: "invalid",
        readableDescription: "Interval is too large",
        nextRunDate: null,
      };
    }

    return {
      isValid: true,
      type: "interval",
      readableDescription: `Every ${value} ${unitLabel}`,
      nextRunDate,
    };
  }
  // A 6-field expression has a seconds field ("*/10 * * * * *"); the
  // scheduler polls once a minute, so only minute-level cron is supported
  if (scheduleExpression.trim().split(/\s+/).length > 5) {
    return {
      isValid: false,
      type: "invalid",
      readableDescription:
        "Cron expressions with a seconds field are not supported",
      nextRunDate: null,
    };
  }
  try {
    const interval = parser.parseExpression(scheduleExpression, { utc: true });
    const nextDate = interval.next().toDate();
    const readableDescription = cronstrue.toString(scheduleExpression, {
      verbose: true,
    });

    return {
      isValid: true,
      type: "cron",
      readableDescription: readableDescription,
      nextRunDate: nextDate,
    };
  } catch (error) {
    return {
      isValid: false,
      type: "invalid",
      readableDescription: "Invalid schedule expression",
      nextRunDate: null,
    };
  }
}

function calculateNextRunForInterval(
  value: number,
  unit: string,
  previousRunAt?: Date | null
): Date {
  const now = new Date();
  let ms = 0;

  switch (unit) {
    case "s":
      ms = value * 1000;
      break;
    case "m":
      ms = value * 60 * 1000;
      break;
    case "h":
      ms = value * 60 * 60 * 1000;
      break;
    case "d":
      ms = value * 24 * 60 * 60 * 1000;
      break;
  }

  if (!previousRunAt) {
    return new Date(now.getTime() + ms);
  }
  // First slot after now on the previous run's grid; missed slots are skipped,
  // not run in a burst
  const elapsed = now.getTime() - previousRunAt.getTime();
  const periods = Math.max(Math.floor(elapsed / ms) + 1, 1);
  return new Date(previousRunAt.getTime() + periods * ms);
}

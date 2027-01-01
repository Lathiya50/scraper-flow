"use server";

import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { parseWorkflowSchedule } from "@/lib/cron/scheduleParser";
import { revalidatePath } from "next/cache";

export async function UpdateWorkflowCron({
  id,
  cron,
}: {
  id: string;
  cron: string;
}) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("User not found");
  }

  // The declared type is not checked at runtime: any value can be posted here
  if (typeof cron !== "string" || cron.length > 100) {
    throw new Error("Invalid schedule format");
  }

  const parsedSchedule = parseWorkflowSchedule(cron);

  if (!parsedSchedule.isValid || !parsedSchedule.nextRunDate) {
    // Specific reasons (e.g. sub-minute interval such as "30s", which older
    // versions accepted) are shown as is; otherwise explain the formats
    const reason = parsedSchedule.readableDescription;
    throw new Error(
      reason && reason !== "Invalid schedule expression"
        ? `${reason}. Use a cron expression (e.g. '*/5 * * * *') or an interval of at least 1 minute (e.g. '5m', '1h', '1d')`
        : "Invalid schedule format. Use either a valid cron expression (e.g. '*/5 * * * *') " +
            "or a simple interval (e.g. '5m', '1h', '1d')"
    );
  }

  try {
    await prisma.workflow.update({
      where: {
        id,
        userId,
      },
      data: {
        cron,
        nextRunAt: parsedSchedule.nextRunDate,
      },
    });
  } catch (error: any) {
    throw new Error("Failed to update workflow schedule");
  }

  revalidatePath(`/workflows`);
}

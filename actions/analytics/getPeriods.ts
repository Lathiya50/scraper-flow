"use server";
import prisma from "@/lib/prisma";
import { Period } from "@/types/analytics";
import { auth } from "@clerk/nextjs/server";

export const GetPeriods = async () => {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("unauthorized");
  }
  const years = await prisma.workflowExecution.aggregate({
    where: {
      userId,
    },
    _min: {
      startedAt: true,
    },
  });
  const now = new Date();
  const currentYear = now.getFullYear();
  const minYear = years._min?.startedAt?.getFullYear() || currentYear;
  const periods: Period[] = [];

  for (let year = minYear; year <= currentYear; year++) {
    // No months that haven't started yet
    const lastMonth = year === currentYear ? now.getMonth() : 11;
    for (let month = 0; month <= lastMonth; month++) {
      periods.push({
        year,
        month,
      });
    }
  }
  return periods;
};

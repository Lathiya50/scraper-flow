"use server";

import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

export async function GetCredentialsForUser() {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("User not found");
  }
  return prisma.credential.findMany({
    where: {
      userId,
    },
    // Never send the encrypted value to the client
    select: {
      id: true,
      name: true,
      type: true,
      description: true,
      createdAt: true,
    },
    orderBy: {
      name: "asc",
    },
  });
}

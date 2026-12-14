"use server";

import { symmetricEncrypt } from "@/lib/encryption";
import prisma from "@/lib/prisma";
import {
  createCredentialSchema,
  createCredentialSchemaType,
} from "@/schema/credential";
import { Prisma } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

// Server action errors are hidden from the browser in production, so a name
// clash is returned as a value the dialog can show instead of thrown.
export async function CreateCredential(form: createCredentialSchemaType) {
  const { success, data } = createCredentialSchema.safeParse(form);
  if (!success) {
    throw new Error("Invalid form data");
  }
  const { userId } = await auth();
  if (!userId) {
    throw new Error("unauthorized");
  }

  const duplicateError = {
    error: `A credential named "${data.name}" already exists`,
  };
  const nameTaken = await prisma.credential.findFirst({
    where: { userId, name: data.name },
    select: { id: true },
  });
  if (nameTaken) {
    return duplicateError;
  }

  const credentialValue = JSON.stringify(data.credentialData.data);
  const encryptedValue = symmetricEncrypt(credentialValue);

  let result;
  try {
    result = await prisma.credential.create({
      data: {
        userId,
        name: data.name,
        value: encryptedValue,
        type: data.credentialData.type,
        description: data.description,
      },
    });
  } catch (error) {
    // Another request created the same name between the check and the insert
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return duplicateError;
    }
    throw error;
  }
  if (!result) {
    throw new Error("Failed to create credential");
  }
  revalidatePath("/credentials");
}

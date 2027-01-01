import { createFakePrisma } from "./fakePrisma";

// Shared by the jest.mock() factories in the test files
export const prisma = createFakePrisma();
export const session: { userId: string | null } = { userId: null };

export const prismaModule = { __esModule: true, default: prisma };
export const clerkModule = { auth: async () => ({ userId: session.userId }) };

export class RedirectError extends Error {
  constructor(public url: string) {
    super(`NEXT_REDIRECT ${url}`);
  }
}
export const navigationModule = {
  redirect: (url: string) => {
    throw new RedirectError(url);
  },
};

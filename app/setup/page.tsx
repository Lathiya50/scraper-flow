import type { Metadata } from "next";
import { SetupUser } from "@/actions/billing/setupUser";

// Signed-in app pages: never index (crawlers also get 404 from the auth guard)
export const metadata: Metadata = { robots: { index: false, follow: false } };


async function SetupPage() {
  return await SetupUser();
}

export default SetupPage;

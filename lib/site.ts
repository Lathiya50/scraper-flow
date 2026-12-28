// App name and descriptions used in page metadata and the web manifest.
export const SITE_NAME = "ScraperFlow";
export const SITE_DESCRIPTION =
  "ScraperFlow is a no-code, visual web scraping workflow builder. Connect tasks on a canvas and run the workflow on demand or on a cron schedule.";

/** Absolute site origin without a trailing slash. */
export function siteUrl() {
  const url = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return url.replace(/\/+$/, "");
}

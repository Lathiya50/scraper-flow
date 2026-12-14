import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/marketing/content";

// The landing page and auth pages are public; everything else needs a
// signed-in account, so crawlers are kept to the public surface. Each app
// path is matched exactly ("/billing$") or as a folder ("/billing/"), so a
// future public page such as /billing-faq is not blocked by accident.
// /landing is not listed: it 308-redirects to "/", and the screenshots in
// /landing/*.webp (used in the JSON-LD) must stay fetchable.
const PRIVATE_PATHS = [
  "/api/",
  "/home$",
  "/home/",
  "/workflow/",
  "/workflows$",
  "/workflows/",
  "/credentials$",
  "/credentials/",
  "/billing$",
  "/billing/",
  "/setup$",
  "/setup/",
];

// Search and answer engines: they decide whether ScraperFlow can be found
// and cited in AI search. Always allowed. (Googlebot and Bingbot are covered
// by the "*" group.)
const SEARCH_AGENTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
];

// Crawlers that collect content for model training only. Blocking them does
// not affect search or AI-search citations, which come from the agents above.
// Switch: true = allowed (the current choice), false = "Disallow: /" for all.
const ALLOW_AI_TRAINING = true;
const TRAINING_AGENTS = [
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Meta-ExternalAgent",
  "Bytespider",
  "Amazonbot",
];

export default function robots(): MetadataRoute.Robots {
  const url = siteUrl();
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: SEARCH_AGENTS, allow: "/", disallow: PRIVATE_PATHS },
      ALLOW_AI_TRAINING
        ? { userAgent: TRAINING_AGENTS, allow: "/", disallow: PRIVATE_PATHS }
        : { userAgent: TRAINING_AGENTS, disallow: "/" },
    ],
    sitemap: `${url}/sitemap.xml`,
  };
}

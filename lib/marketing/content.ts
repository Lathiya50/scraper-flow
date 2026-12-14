// Facts the public landing page, its structured data and /llms.txt share.
// Task names, credit costs, packs and free credits come from the app's own
// definitions, so the marketing copy can't drift from what the product does.
import { TaskRegistry } from "@/lib/workflow/task/registry";
import { TaskType } from "@/types/TaskType";
import { CreditsPack } from "@/types/billing";
import { INITIAL_FREE_CREDITS } from "@/lib/billing/userBalance";

export const SITE_NAME = "ScraperFlow";
export const SITE_TAGLINE = "No-code web scraping workflows, run on a schedule";
export const SITE_DESCRIPTION =
  "ScraperFlow is a no-code, visual web scraping workflow builder. Connect tasks such as Launch browser, Extract data with AI and Deliver via webhook on a canvas, run the workflow on demand or on a cron schedule, and pay per step in credits.";

export const FREE_CREDITS = INITIAL_FREE_CREDITS;

// Search results cut descriptions at roughly 155-160 characters, so the
// <meta name="description"> and social cards use this shorter version.
export const META_DESCRIPTION = `No-code, scheduled web scraping on a visual canvas: chain browser, extraction and delivery tasks and run them on cron. Start with ${FREE_CREDITS} free credits.`;

/** Absolute site origin without a trailing slash. */
export function siteUrl() {
  const url = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return url.replace(/\/+$/, "");
}

// Who builds ScraperFlow and where to reach them: the public GitHub repo and
// its owner. GitHub Issues is the only contact channel (no email is published).
export const AUTHOR_NAME = "Lathiya50";
export const AUTHOR_URL = "https://github.com/Lathiya50";
export const REPO_URL = "https://github.com/Lathiya50/scraper-flow";
export const ISSUES_URL = `${REPO_URL}/issues`;

// When the public copy last changed: shown in the landing footer and used as
// the sitemap's lastmod. Bump it when the landing content changes.
export const LAST_UPDATED = "2026-12-14";

// Same groups and order as the editor's task menu (TaskMenu.tsx), plus the
// Launch browser entry point. Loop is left out because the editor hides it.
const TASK_GROUPS: { name: string; types: TaskType[] }[] = [
  // Every workflow starts with this one; the editor adds it for you
  { name: "Browser", types: [TaskType.LAUNCH_BROWSER] },
  {
    name: "User interactions",
    types: [
      TaskType.NAVIGATE_URL,
      TaskType.FILL_INPUT,
      TaskType.CLICK_ELEMENT,
      TaskType.SCROLL_TO_ELEMENT,
    ],
  },
  {
    name: "Data extraction",
    types: [
      TaskType.PAGE_TO_HTML,
      TaskType.EXTRACT_TEXT_FROM_ELEMENT,
      TaskType.EXTRACT_DATA_WITH_AI,
      TaskType.EXTRACT_TABLE_DATA,
      TaskType.TAKE_SCREENSHOT,
    ],
  },
  {
    name: "Data storage",
    types: [
      TaskType.READ_PROPERTY_FROM_JSON,
      TaskType.ADD_PROPERTY_TO_JSON,
      TaskType.DOWNLOAD_FILE,
    ],
  },
  {
    name: "Timing controls",
    types: [TaskType.WAIT_FOR_ELEMENT, TaskType.WAIT_DELAY],
  },
  { name: "Result delivery", types: [TaskType.DELIVER_VIA_WEBHOOK] },
  {
    name: "Advanced operations",
    types: [
      TaskType.CONDITIONAL_LOGIC,
      TaskType.DATA_TRANSFORM,
      TaskType.FILTER_DATA,
    ],
  },
  { name: "Communication", types: [TaskType.SEND_EMAIL] },
];

export const taskGroups = TASK_GROUPS.map((group) => ({
  name: group.name,
  tasks: group.types.map((type) => ({
    type,
    label: TaskRegistry[type].label,
    credits: TaskRegistry[type].credits,
  })),
}));

export const taskCount = taskGroups.reduce((n, g) => n + g.tasks.length, 0);
export const launchBrowserCredits = TaskRegistry[TaskType.LAUNCH_BROWSER].credits;

export const packs = CreditsPack.map((pack) => ({
  name: pack.name,
  credits: pack.credits,
  priceUsd: pack.price / 100,
}));

// A typical workflow, priced from the registry, for the pricing example.
const exampleTypes = [
  TaskType.LAUNCH_BROWSER,
  TaskType.NAVIGATE_URL,
  TaskType.PAGE_TO_HTML,
  TaskType.EXTRACT_TEXT_FROM_ELEMENT,
  TaskType.DELIVER_VIA_WEBHOOK,
];
export const exampleWorkflow = {
  steps: exampleTypes.map((type) => ({
    label: TaskRegistry[type].label,
    credits: TaskRegistry[type].credits,
  })),
  get credits() {
    return this.steps.reduce((n, s) => n + s.credits, 0);
  },
};

export const howItWorks = [
  {
    title: "Start with a browser",
    body: `Every workflow begins with Launch browser and a website URL. ScraperFlow opens the page in a headless Chromium-based browser, so pages that render with JavaScript work too.`,
  },
  {
    title: "Connect tasks on the canvas",
    body: `Drag tasks from the menu and connect their inputs and outputs: click, fill forms, wait for elements, read text by CSS selector, pull tables as JSON or CSV, or describe the data you want and let Extract data with AI return it.`,
  },
  {
    title: "Deliver the result",
    body: `Send the output to your own endpoint with Deliver via webhook, email it with Send email, or save a file or screenshot. Encrypted credentials keep SMTP passwords and API keys out of your workflow.`,
  },
  {
    title: "Run it on a schedule",
    body: `Publish the workflow and give it a cron expression or an interval such as every 30 minutes. Every run is logged phase by phase, with inputs, outputs, credits used and errors.`,
  },
];

// "What you can build": each one is made only of existing tasks (labels come
// from the registry), so the section can't promise a task that doesn't exist.
const useCaseDefs: { id: string; title: string; body: string; types: TaskType[] }[] = [
  {
    id: "price-checks",
    title: "Price and stock checks",
    body: "Read a price or stock label by CSS selector every hour and post it to your own API as JSON.",
    types: [
      TaskType.PAGE_TO_HTML,
      TaskType.EXTRACT_TEXT_FROM_ELEMENT,
      TaskType.DELIVER_VIA_WEBHOOK,
    ],
  },
  {
    id: "listings-to-json",
    title: "Job and product listings to JSON",
    body: "Pull a listing table as a JSON array, or describe the fields you want and let Extract data with AI return them.",
    types: [
      TaskType.EXTRACT_TABLE_DATA,
      TaskType.EXTRACT_DATA_WITH_AI,
      TaskType.DELIVER_VIA_WEBHOOK,
    ],
  },
  {
    id: "condition-alerts",
    title: "Alerts when a condition is met",
    body: "Check a value on every scheduled run and send an email or a webhook only when it passes, such as a price below a limit or a page that contains a phrase.",
    types: [
      TaskType.CONDITIONAL_LOGIC,
      TaskType.SEND_EMAIL,
      TaskType.DELIVER_VIA_WEBHOOK,
    ],
  },
  {
    id: "csv-exports",
    title: "Table exports to CSV",
    body: "Turn an HTML table into CSV on a schedule and send it in an email or post it to your API.",
    types: [
      TaskType.EXTRACT_TABLE_DATA,
      TaskType.SEND_EMAIL,
      TaskType.DELIVER_VIA_WEBHOOK,
    ],
  },
];

export const useCases = useCaseDefs.map((u) => ({
  id: u.id,
  title: u.title,
  body: u.body,
  tasks: u.types.map((type) => TaskRegistry[type].label),
}));

const label = (type: TaskType) => TaskRegistry[type].label;

export function faqs() {
  const [small, , large] = packs;
  const maxTaskCredits = Math.max(
    ...taskGroups.flatMap((g) => g.tasks.map((t) => t.credits)),
    launchBrowserCredits
  );
  const freeRuns = Math.floor(FREE_CREDITS / exampleWorkflow.credits);
  return [
    {
      q: "What can't ScraperFlow do?",
      a: `${SITE_NAME} has no built-in proxy rotation or CAPTCHA solving, and it only opens http and https URLs. Each step runs once per run, so a ${SITE_NAME} workflow can't loop through every page of a paginated list. ${TaskRegistry[TaskType.EXTRACT_DATA_WITH_AI].label} also needs your own OpenAI API key.`,
    },
    {
      q: "Do I need to write code to build a scraper?",
      a: `No. In ${SITE_NAME} you build a workflow by connecting tasks on a visual canvas and filling in fields such as a URL or a CSS selector. The ${taskCount} built-in tasks cover browsing, extraction, storage, timing, logic and delivery. Run it with one click or on a schedule.`,
    },
    {
      q: "Can ScraperFlow scrape pages that load with JavaScript?",
      a: `Yes. Every ${SITE_NAME} workflow runs in a headless Chromium-based browser, so it sees the page after scripts have run. ${label(TaskType.WAIT_FOR_ELEMENT)} pauses until the content you need appears, and ${label(TaskType.CLICK_ELEMENT)}, ${label(TaskType.FILL_INPUT)} and ${label(TaskType.SCROLL_TO_ELEMENT)} let a workflow interact with the page the way a visitor would.`,
    },
    {
      q: "How does pricing work?",
      a: `${SITE_NAME} charges per step in credits, with no subscription. Each task has a fixed cost between 1 and ${maxTaskCredits} credits, charged when the step runs; steps that never run cost nothing. Credit packs start at ${small.credits.toLocaleString("en-US")} credits for $${small.priceUsd.toFixed(2)} and go up to ${large.credits.toLocaleString("en-US")} for $${large.priceUsd.toFixed(2)}.`,
    },
    {
      q: "Can I try ScraperFlow for free?",
      a: `Yes. Every new ${SITE_NAME} account starts with ${FREE_CREDITS} free credits, and no card is needed. That covers ${freeRuns} runs of the ${exampleWorkflow.credits}-credit example workflow before you buy a pack. The free balance works like a bought one: every task is available, including schedules and ${label(TaskType.EXTRACT_DATA_WITH_AI)}.`,
    },
    {
      q: "How do I schedule a scraper?",
      a: `Publish the workflow, then set a cron expression such as 0 9 * * 1-5 (09:00 on weekdays) or an interval such as 30m. Schedules run in UTC. A cron expression is a five-field schedule: minute, hour, day of month, month and day of week.`,
    },
    {
      q: "Where does the scraped data go?",
      a: `${SITE_NAME} sends it wherever you choose: a webhook to your own API, an email, a downloaded file or a screenshot. ${label(TaskType.DATA_TRANSFORM)}, ${label(TaskType.FILTER_DATA)} and the JSON tasks can reshape it first. ${label(TaskType.DELIVER_VIA_WEBHOOK)} sends the result as JSON in a POST request to the URL you enter.`,
    },
    {
      q: "What do I need to use Extract data with AI?",
      a: `Your own OpenAI API key, saved as a ${SITE_NAME} credential. The task sends the page content and your prompt to OpenAI and returns the data it extracts, which the model is asked to format as JSON. It costs ${TaskRegistry[TaskType.EXTRACT_DATA_WITH_AI].credits} credits per run; OpenAI bills API usage to you separately.`,
    },
    {
      q: "How are passwords and API keys stored?",
      a: `${SITE_NAME} encrypts credentials with AES-256 before storing them and never shows them again. A workflow keeps only the credential's id, so the secret never appears in the workflow. A credential is a named secret, such as an SMTP password or an OpenAI API key, reused across workflows.`,
    },
  ];
}

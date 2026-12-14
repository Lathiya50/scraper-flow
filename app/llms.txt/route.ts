import {
  FREE_CREDITS,
  AUTHOR_NAME,
  AUTHOR_URL,
  ISSUES_URL,
  LAST_UPDATED,
  META_DESCRIPTION,
  REPO_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  exampleWorkflow,
  faqs,
  howItWorks,
  packs,
  siteUrl,
  taskCount,
  taskGroups,
  useCases,
} from "@/lib/marketing/content";

// llms.txt (llmstxt.org): a plain-markdown summary of the product for AI
// assistants and answer engines, built from the same facts as the landing
// page. Shape: H1, a short blockquote, a paragraph, then H2 sections that are
// link lists ("[name](url): notes"), ending with an "Optional" section.
export const dynamic = "force-static";

const credits = (n: number) => `${n} ${n === 1 ? "credit" : "credits"}`;

export function GET() {
  const url = siteUrl();
  const nf = new Intl.NumberFormat("en-US");
  const minPack = packs[0];
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${META_DESCRIPTION}`,
    "",
    `${SITE_DESCRIPTION} Every workflow starts with Launch browser and runs in a headless Chromium-based browser; schedules take a cron expression or an interval (UTC), and each run is logged phase by phase.`,
    "",
    `Last updated: ${LAST_UPDATED}`,
    "",
    "## Product",
    "",
    `- [What is ${SITE_NAME}](${url}/): definition, how it works, tasks, pricing and FAQ on one page`,
    `- [How to build a web scraper with ${SITE_NAME}](${url}/#how-it-works): ${howItWorks.map((s) => s.title.toLowerCase()).join(", then ")}`,
    `- [What you can build](${url}/#use-cases): ${useCases.map((u) => u.title).join("; ")}`,
    `- [Tasks](${url}/#tasks): the ${taskCount} built-in tasks and what each step costs in credits`,
    `- [Pricing](${url}/#pricing): ${FREE_CREDITS} free credits, ${packs.length} credit packs and a priced example run`,
    `- [FAQ](${url}/#faq): ${faqs().length} questions and answers`,
    "",
    "## What you can build",
    "",
    ...useCases.map(
      (u) => `- [${u.title}](${url}/#use-cases): ${u.body} Tasks: ${u.tasks.join(", ")}.`
    ),
    "",
    `## Tasks (${taskCount}; credits charged each time the step runs)`,
    "",
    ...taskGroups.map(
      (g) =>
        `- [${g.name}](${url}/#tasks): ${g.tasks.map((t) => `${t.label} (${credits(t.credits)})`).join(", ")}`
    ),
    "",
    "## Pricing",
    "",
    `- [Free credits](${url}/sign-up): ${FREE_CREDITS} credits for every new account, no card needed`,
    ...packs.map(
      (p) =>
        `- [${p.name}](${url}/#pricing): ${nf.format(p.credits)} credits for $${p.priceUsd.toFixed(2)} ($${((p.priceUsd / p.credits) * 1000).toFixed(2)} per 1,000 credits)`
    ),
    `- [Example run](${url}/#pricing): ${exampleWorkflow.steps.map((s) => `${s.label} (${credits(s.credits)})`).join(" + ")} = ${exampleWorkflow.credits} credits per run; the free credits cover ${Math.floor(FREE_CREDITS / exampleWorkflow.credits)} runs and the ${nf.format(minPack.credits)}-credit pack covers ${Math.floor(minPack.credits / exampleWorkflow.credits)}`,
    "",
    "## FAQ",
    "",
    ...faqs().map((f) => `- [${f.q}](${url}/#faq): ${f.a}`),
    "",
    "## About",
    "",
    `- [About](${url}/about): what ${SITE_NAME} is, who builds it (${AUTHOR_NAME}) and what it is built with`,
    `- [Contact](${url}/contact): bugs and questions go to GitHub Issues; there is no email support`,
    `- [Privacy policy](${url}/privacy): what the app stores and which services (Clerk, Stripe, OpenAI) see data`,
    `- [Terms of use](${url}/terms): prepaid credits charged per step, acceptable use, provided as is`,
    `- [Source code on GitHub](${REPO_URL}): the public repository, maintained by [${AUTHOR_NAME}](${AUTHOR_URL})`,
    `- [GitHub Issues](${ISSUES_URL}): report a bug or ask a question`,
    "",
    "## Optional",
    "",
    `- [Sign up](${url}/sign-up): create a free ${SITE_NAME} account with ${FREE_CREDITS} free credits`,
    ...howItWorks.map(
      (s, i) => `- [Step ${i + 1}: ${s.title}](${url}/#how-it-works): ${s.body}`
    ),
    `- [Sitemap](${url}/sitemap.xml): the pages meant for search results`,
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

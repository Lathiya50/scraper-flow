import {
  AUTHOR_NAME,
  AUTHOR_URL,
  ISSUES_URL,
  REPO_URL,
  SITE_NAME,
  taskCount,
} from "@/lib/marketing/content";
import { subpageGraph } from "@/lib/marketing/jsonld";
import { Section, Subpage, proseLink, subpageMetadata } from "../_components/Subpage";

const TITLE = `About ${SITE_NAME}`;
const DESCRIPTION = `${SITE_NAME} is a no-code web scraping workflow builder by ${AUTHOR_NAME}, with its source code public on GitHub. What it is, who builds it and what it runs on.`;

export const metadata = subpageMetadata("/about", "About", DESCRIPTION);

// Each entry is a dependency in package.json (or prisma/schema.prisma for the database)
const stack = [
  { name: "Next.js", href: "https://nextjs.org", role: "the web app and its server (App Router)" },
  { name: "Clerk", href: "https://clerk.com", role: "sign-up, sign-in and sessions" },
  { name: "Stripe", href: "https://stripe.com", role: "credit pack payments through Stripe Checkout" },
  { name: "Prisma and PostgreSQL", href: "https://www.prisma.io", role: "workflows, runs, logs, balances and encrypted credentials" },
  { name: "Puppeteer", href: "https://pptr.dev", role: "drives the headless Chromium browser every workflow runs in" },
  { name: "OpenAI API", href: "https://platform.openai.com", role: "Extract data with AI, using your own API key" },
];

export default function AboutPage() {
  return (
    <Subpage
      crumb="About"
      title={TITLE}
      lead={
        <>
          {SITE_NAME} is a no-code, visual web scraping workflow builder. It is
          built by{" "}
          <a href={AUTHOR_URL} rel="noopener" className={proseLink}>
            {AUTHOR_NAME}
          </a>
          , and its source code is public on GitHub.
        </>
      }
      jsonLd={subpageGraph({ path: "/about", crumb: "About", type: "AboutPage", name: TITLE, description: DESCRIPTION })}
    >
      <Section id="what-it-is" title="What ScraperFlow is">
        <p>
          You build a scraper by connecting tasks on a canvas: open a page in a
          headless browser, click, fill in forms, read text by CSS selector or
          pull a table, then send the result to a webhook or an inbox. There
          are {taskCount} built-in tasks. A workflow runs on demand or on a cron
          schedule, and every run is logged step by step.
        </p>
        <p>
          Pricing is per step in prepaid credits, with no subscription. See{" "}
          <a href="/#how-it-works" className={proseLink}>how it works</a>, the{" "}
          <a href="/#tasks" className={proseLink}>task list</a> and{" "}
          <a href="/#pricing" className={proseLink}>pricing</a> on the home page.
        </p>
      </Section>

      <Section id="who-builds-it" title="Who builds it">
        <p>
          {SITE_NAME} is built and maintained by{" "}
          <a href={AUTHOR_URL} rel="noopener" className={proseLink}>{AUTHOR_NAME}</a>{" "}
          on GitHub. The code, its history and open issues are in the public
          repository{" "}
          <a href={REPO_URL} rel="noopener" className={proseLink}>Lathiya50/scraper-flow</a>.
        </p>
        <p>
          To report a bug or ask a question, open an issue on{" "}
          <a href={ISSUES_URL} rel="noopener" className={proseLink}>GitHub Issues</a>{" "}
          or see the <a href="/contact" className={proseLink}>contact page</a>.
        </p>
      </Section>

      <Section id="built-with" title="What it is built with">
        <ul>
          {stack.map((item) => (
            <li key={item.name}>
              <a href={item.href} rel="noopener" className={proseLink}>{item.name}</a>: {item.role}.
            </li>
          ))}
        </ul>
      </Section>

      <Section id="policies" title="Policies">
        <p>
          The <a href="/privacy" className={proseLink}>privacy policy</a> lists
          what the app stores and who it shares data with. The{" "}
          <a href="/terms" className={proseLink}>terms</a> cover credits and
          acceptable use.
        </p>
      </Section>
    </Subpage>
  );
}

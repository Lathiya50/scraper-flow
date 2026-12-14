import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarClockIcon,
  ChevronDownIcon,
  GlobeIcon,
  KeyRoundIcon,
  ListChecksIcon,
  SendIcon,
  WorkflowIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { WebMcpTools } from "./_components/WebMcpTools";
import { FaqSearch } from "./_components/FaqSearch";
import { MarketingFooter, MarketingHeader, MobileSignIn, SkipLink } from "./_components/MarketingChrome";
import { LiveRunCanvas } from "./_components/LiveRunCanvas";
import { Reveal } from "./_components/Reveal";
import { TaskFilter } from "./_components/TaskFilter";
import { SectionHead, TaskChip, TaskIcon, nf, typeForLabel } from "./_components/landing-kit";
import "./landing.css";
import {
  authorNode,
  ids,
  ldJson,
  organizationNode,
  sourceCodeNode,
  websiteNode,
} from "@/lib/marketing/jsonld";
import {
  FREE_CREDITS,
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

// The public landing page at "/", for everyone (signed in or not). It uses no
// Clerk components, so it ships no Clerk JS; the dashboard home is /home.
const TITLE = "ScraperFlow: extract data and run no-code web scraping";

// Stable, unique heading ids for deep links ("#faq-how-does-pricing-work")
const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const faqId = (q: string) => `faq-${slug(q)}`;

// Elements a voice assistant can read aloud (WebPage speakable in the JSON-LD)
const SPEAKABLE = ["#page-title", "#page-lead", "#definition"];

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: META_DESCRIPTION,
  alternates: { canonical: "/" },
  // A page's openGraph replaces the root layout's, so the shared fields are repeated
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    url: "/",
    title: TITLE,
    description: META_DESCRIPTION,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: META_DESCRIPTION,
    images: [{ url: "/opengraph-image", alt: TITLE }],
  },
};

// "How to schedule a workflow": each step matches the app (PublishBtn,
// SchedulerDialog, actions/workflows/updateWorkflowCron.ts, lib/workflow/eligibility.ts)
const scheduleSteps = [
  {
    title: "Publish it.",
    body: "Select Publish in the editor. A published workflow is a workflow with a fixed execution plan; drafts can't be scheduled.",
  },
  {
    title: "Open the schedule.",
    body: "On the Workflows page, select Set schedule on that workflow.",
  },
  {
    title: "Enter the timing.",
    body: (
      <>
        Pick Interval, such as <code className="font-mono text-[0.9em]">30m</code>, or Cron
        expression, such as <code className="whitespace-nowrap font-mono text-[0.9em]">0 9 * * 1-5</code>.
        The dialog spells out what it means.
      </>
    ),
  },
  {
    title: "Save it.",
    body: "Select Save schedule. Before each scheduled run, ScraperFlow checks that the workflow is still published and that your balance covers it.",
  },
];

function jsonLd() {
  const url = siteUrl();
  const faq = faqs();
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationNode(),
      authorNode(),
      websiteNode(),
      sourceCodeNode(),
      {
        "@type": "SoftwareApplication",
        "@id": `${url}/#app`,
        name: SITE_NAME,
        url,
        description: SITE_DESCRIPTION,
        applicationCategory: "DeveloperApplication",
        applicationSubCategory: "Web scraping",
        operatingSystem: "Web browser",
        author: { "@id": ids(url).author },
        sameAs: [REPO_URL],
        image: `${url}/landing/editor.webp`,
        screenshot: ["editor", "workflows", "run-details"].map(
          (name) => `${url}/landing/${name}.webp`
        ),
        publisher: { "@id": `${url}/#organization` },
        featureList: taskGroups.flatMap((g) => g.tasks.map((t) => t.label)),
        offers: [
          {
            "@type": "Offer",
            name: "Free credits",
            price: "0.00",
            priceCurrency: "USD",
            url: `${url}/sign-up`,
            description: `${FREE_CREDITS} free credits for every new account`,
          },
          ...packs.map((p) => ({
            "@type": "Offer",
            name: p.name,
            price: p.priceUsd.toFixed(2),
            priceCurrency: "USD",
            url: `${url}/#pricing`,
            description: `${nf.format(p.credits)} credits`,
          })),
        ],
      },
      {
        "@type": "WebPage",
        "@id": `${url}/#webpage`,
        url,
        name: TITLE,
        description: META_DESCRIPTION,
        isPartOf: { "@id": `${url}/#website` },
        about: { "@id": `${url}/#app` },
        author: { "@id": ids(url).author },
        publisher: { "@id": ids(url).organization },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${url}/landing/editor.webp`,
          width: 1727,
          height: 971,
        },
        // LAST_UPDATED is also the date this page was first published
        datePublished: LAST_UPDATED,
        dateModified: LAST_UPDATED,
        speakable: { "@type": "SpeakableSpecification", cssSelector: SPEAKABLE },
        breadcrumb: { "@id": `${url}/#breadcrumb` },
        inLanguage: "en",
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}/#breadcrumb`,
        itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${url}/` }],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}/#faq`,
        name: `${SITE_NAME} questions and answers`,
        description: `Answers about what ${SITE_NAME} can and can't do, pricing in credits, schedules, data delivery and how credentials are stored.`,
        isPartOf: { "@id": `${url}/#webpage` },
        mainEntity: faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          text: f.q,
          url: `${url}/#${faqId(f.q)}`,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

// Underlined links inside running copy
const inlineLink =
  "rounded-sm text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 ease-out hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

// Authoritative references for things the copy mentions
const CRON_REFERENCE = "https://man7.org/linux/man-pages/man5/crontab.5.html";
const OPENAI_KEYS = "https://platform.openai.com/api-keys";
const STRIPE_CHECKOUT = "https://stripe.com/payments/checkout";

const STEP_ICONS = [GlobeIcon, WorkflowIcon, SendIcon, CalendarClockIcon];

// Numbered marker shared by the two how-to lists
function StepMarker({ n, icon: Icon }: { n: number; icon?: typeof GlobeIcon }) {
  return (
    <span
      aria-hidden
      className="relative flex size-10 shrink-0 items-center justify-center rounded-full border bg-background font-mono text-sm tabular-nums text-muted-foreground"
    >
      {Icon ? <Icon size={18} strokeWidth={1.75} className="text-foreground" /> : n}
    </span>
  );
}

const section = "mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20";

export default function LandingPage() {
  const faq = faqs();
  const total = exampleWorkflow.credits;
  const minPack = packs[0];
  const maxStep = Math.max(...exampleWorkflow.steps.map((s) => s.credits));
  const maxRuns = Math.max(...packs.map((p) => Math.floor(p.credits / total)));
  const filterTasks = taskGroups.flatMap((g) =>
    g.tasks.map((t) => ({ ...t, group: g.name, icon: <TaskIcon type={t.type} size={16} /> }))
  );
  return (
    <div className="landing min-h-screen bg-background text-foreground">
      <script
        type="application/ld+json"
        // JSON.stringify output with "<" escaped, so no tag can break out
        dangerouslySetInnerHTML={{
          __html: ldJson(jsonLd()),
        }}
      />
      <SkipLink />
      <MarketingHeader onLanding />

      <main id="main">
        {/* Hero: the example workflow running on a canvas */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:pb-20">
          <div className="max-w-4xl">
            <h1 id="page-title" className="text-balance text-[2rem] font-semibold leading-tight tracking-tight sm:text-5xl sm:leading-none">
              Extract data with no-code web scraping workflows you build on a canvas and run on a schedule
            </h1>
            <p id="page-lead" className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">
              With {SITE_NAME}, scheduled web scraping becomes a no-code
              workflow you can see: open a page in a headless browser, extract
              the data you need, and send it to a webhook or an inbox. No
              servers to run.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/sign-up" className={buttonVariants({ size: "lg" })}>
                Start free with {FREE_CREDITS} credits
                <ArrowRightIcon aria-hidden />
              </Link>
              <a href="#how-it-works" className={buttonVariants({ variant: "outline", size: "lg" })}>
                See how it works
              </a>
            </div>
            <MobileSignIn className="mt-3" />
          </div>
          <div className="mt-10">
            <LiveRunCanvas />
          </div>
          <dl className="mt-6 grid grid-cols-3 gap-4 sm:max-w-xl">
            {[
              ["Built-in tasks", String(taskCount)],
              ["Free credits", String(FREE_CREDITS)],
              ["This run", `${total} cr`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="mt-0.5 font-mono text-xl tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Definition, written to be quotable on its own */}
        <section aria-labelledby="what-heading" className="border-t bg-card">
          {/* h2 and paragraphs are siblings so the answer directly follows the question */}
          <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-3 px-4 py-14 text-[15px] leading-relaxed text-muted-foreground sm:px-6 lg:grid-cols-[1fr_2fr]">
            <h2 id="what-heading" className="mb-2 text-2xl font-semibold leading-tight tracking-tight text-foreground lg:row-span-2 lg:mb-0">
              What is {SITE_NAME}?
            </h2>
            <p id="definition">
              <strong className="font-medium text-foreground">
                {SITE_NAME} is a no-code, visual web scraping workflow builder.
              </strong>{" "}
              A workflow is a chain of <a href="#tasks" className={inlineLink}>tasks</a>{" "}
              on a canvas, starting with Launch browser. Each task does one job,
              such as clicking a button or reading text by CSS selector, and
              passes its output to the next.
            </p>
            <p className="lg:col-start-2">
              Workflows run in a headless Chromium-based browser, on demand or on
              a cron schedule. A phase is a single step of a run: {SITE_NAME}{" "}
              records each phase with its inputs, outputs, logs and{" "}
              <a href="#pricing" className={inlineLink}>what it cost</a>, so you
              can see exactly where a scraper stopped and why.
            </p>
          </div>
        </section>

        {/* How it works: horizontal stepper */}
        <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-16 border-t">
          <div className={section}>
            <SectionHead
              id="how-heading"
              title={<>How to build a web scraper with {SITE_NAME}</>}
              lead={
                <>
                  To build a web scraper with {SITE_NAME}, you start from a URL,
                  connect tasks on the canvas, choose where the result goes and put
                  it on a schedule. The four steps below use only the{" "}
                  <a href="#tasks" className={inlineLink}>built-in tasks</a>, and none
                  of them needs code or a server of your own.
                </>
              }
            />
            <Reveal as="ol" still className="relative mt-10 grid gap-8 md:grid-cols-2 md:gap-x-10 lg:grid-cols-4 lg:gap-6">
              <span aria-hidden className="absolute left-5 right-5 top-5 hidden h-px bg-border lg:block">
                <span className="rv-line absolute inset-0 origin-left bg-primary" />
              </span>
              {howItWorks.map((step, i) => (
                <li key={step.title} className="rv-step relative flex gap-4 lg:block" style={{ ["--i" as string]: i }}>
                  <StepMarker n={i + 1} icon={STEP_ICONS[i]} />
                  <div className="lg:mt-4">
                    <div aria-hidden className="font-mono text-xs tabular-nums text-muted-foreground">
                      0{i + 1}
                    </div>
                    <h3 id={`step-${slug(step.title)}`} className="mt-0.5 font-medium">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                  </div>
                </li>
              ))}
            </Reveal>
          </div>
        </section>

        {/* Scheduling: steps match PublishBtn, SchedulerDialog and lib/workflow/eligibility.ts */}
        <section id="scheduling" aria-labelledby="schedule-heading" className="scroll-mt-16 border-t bg-card">
          <div className={`${section} grid gap-x-12 gap-y-8 lg:grid-cols-2`}>
            <SectionHead
              id="schedule-heading"
              title="How to schedule a workflow"
              lead={
                <>
                  A schedule is a rule that tells {SITE_NAME} when to run a
                  published workflow without you: either a{" "}
                  <a href={CRON_REFERENCE} rel="noopener" className={inlineLink}>cron expression</a>{" "}
                  or an interval of at least one minute. Schedules use UTC. Setting
                  one takes four steps, and you can edit or remove it later.
                </>
              }
            />
            <ol className="space-y-5 text-sm leading-relaxed">
              {scheduleSteps.map((step, i) => (
                <li key={step.title} className="relative flex gap-4">
                  {/* connector down to the next marker */}
                  {i < scheduleSteps.length - 1 && (
                    <span aria-hidden className="absolute -bottom-5 left-5 top-10 w-px bg-border" />
                  )}
                  <StepMarker n={i + 1} />
                  <span className="pt-2.5">
                    <span className="font-medium">{step.title}</span>{" "}
                    <span className="text-muted-foreground">{step.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Tasks */}
        <section id="tasks" aria-labelledby="tasks-heading" className="scroll-mt-16 border-t">
          <div className={section}>
            <SectionHead
              id="tasks-heading"
              title={`${taskCount} tasks, priced per step`}
              lead={
                <>
                  Every workflow starts with Launch browser; add any of the others
                  after it. Pick a group to filter. The number next to each task is
                  what one run of that step costs in{" "}
                  <a href="#pricing" className={inlineLink}>credits</a>.
                </>
              }
            />
            <div className="mt-8">
              <TaskFilter tasks={filterTasks} groups={taskGroups.map((g) => g.name)} />
            </div>
            <ul className="mt-10 grid gap-6 border-t pt-8 text-sm sm:grid-cols-3">
              <li className="flex gap-3">
                <CalendarClockIcon aria-hidden size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted-foreground" />
                <span>
                  <span className="font-medium">Scheduled web scraping.</span>{" "}
                  <span className="text-muted-foreground">
                    <a href={CRON_REFERENCE} rel="noopener" className={inlineLink}>Cron expressions</a>{" "}
                    or intervals: every 30 minutes or 09:00 on weekdays, in UTC.
                  </span>
                </span>
              </li>
              <li className="flex gap-3">
                <KeyRoundIcon aria-hidden size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted-foreground" />
                <span>
                  <span className="font-medium">Encrypted credentials.</span>{" "}
                  <span className="text-muted-foreground">
                    SMTP passwords and API keys, such as your{" "}
                    <a href={OPENAI_KEYS} rel="noopener" className={inlineLink}>OpenAI API key</a>,
                    are stored with AES-256.
                  </span>
                </span>
              </li>
              <li className="flex gap-3">
                <ListChecksIcon aria-hidden size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted-foreground" />
                <span>
                  <span className="font-medium">Logged runs.</span>{" "}
                  <span className="text-muted-foreground">Inputs, outputs, errors and cost for every phase.</span>
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* Use cases: each one is built only from existing tasks */}
        <section id="use-cases" aria-labelledby="uses-heading" className="scroll-mt-16 border-t bg-card">
          <div className={section}>
            <SectionHead
              id="uses-heading"
              title="What you can build"
              lead={
                <>
                  You can build scheduled scrapers that check prices and stock, turn
                  job or product listings into JSON, send an alert when a condition
                  is met, or export HTML tables to CSV. Each one below is made from
                  the <a href="#tasks" className={inlineLink}>built-in tasks</a>{" "}
                  shown in it.
                </>
              }
            />
            <ul className="mt-8 grid gap-4 md:grid-cols-2">
              {useCases.map((useCase, i) => (
                <Reveal
                  as="li"
                  key={useCase.id}
                  style={{ ["--rv-delay" as string]: `${(i % 2) * 80}ms` }}
                  className="rounded-xl border bg-background p-5"
                >
                  <h3 id={`use-case-${useCase.id}`} className="font-medium">
                    {useCase.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{useCase.body}</p>
                  <div aria-label="Tasks" className="mt-4 flex flex-wrap items-center gap-1.5">
                    {useCase.tasks.map((label, j) => (
                      <span key={label} className="inline-flex items-center gap-1.5">
                        {j > 0 && <ArrowRightIcon aria-hidden size={12} className="text-muted-foreground" />}
                        <TaskChip label={label} />
                      </span>
                    ))}
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        {/* Pricing: cost chart + packs */}
        <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-16 border-t">
          <div className={section}>
            <SectionHead
              id="pricing-heading"
              title="Pay per step, no subscription"
              lead={
                <>
                  New accounts get {FREE_CREDITS} free credits. A credit is a unit{" "}
                  {SITE_NAME} uses to price work: each task costs a fixed number,
                  taken from your balance when that step runs. Buy a pack through{" "}
                  <a href={STRIPE_CHECKOUT} rel="noopener" className={inlineLink}>Stripe Checkout</a>{" "}
                  when you need one; your balance doesn&apos;t expire with a billing
                  cycle.
                </>
              }
            />
            <div className="mt-10 grid gap-6 lg:grid-cols-12">
              <Reveal still className="rounded-xl border bg-card p-5 lg:col-span-5">
                <h3 id="what-a-run-costs" className="font-medium">What a run costs</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  One run costs the sum of the steps it runs. The example below
                  opens a page, reads a headline by CSS selector and posts it to
                  your API, which adds up to{" "}
                  {total} credits per run. If a step fails, the
                  steps after it don&apos;t run and cost nothing.
                </p>
                <table className="mt-2 w-full text-sm">
                  <caption className="sr-only">Cost of one run of the example workflow, step by step</caption>
                  <thead className="sr-only">
                    <tr>
                      <th scope="col">Step</th>
                      <th scope="col">Credits</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exampleWorkflow.steps.map((step, i) => (
                      <tr key={step.label}>
                        <th scope="row" className="pt-4 text-left font-normal">
                          <span className="flex items-center gap-2">
                            <TaskIcon type={typeForLabel(step.label)} size={14} />
                            {step.label}
                          </span>
                          <span aria-hidden className="mt-1.5 block h-2 rounded-sm bg-secondary">
                            <span
                              className="rv-bar block h-full origin-left rounded-sm bg-foreground/80"
                              style={{ width: `${(step.credits / maxStep) * 100}%`, ["--i" as string]: i }}
                            />
                          </span>
                        </th>
                        <td
                          className="rv-val w-12 pt-4 text-right align-bottom font-mono tabular-nums"
                          style={{ ["--i" as string]: i }}
                        >
                          {step.credits}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row" className="pt-4 text-left font-medium">One run</th>
                      <td className="pt-4 text-right font-mono text-lg font-semibold tabular-nums">{total}</td>
                    </tr>
                  </tfoot>
                </table>
              </Reveal>
              <div className="lg:col-span-7">
                <Reveal as="ul" still className="grid gap-4 sm:grid-cols-3">
                  {packs.map((pack, i) => {
                    const runs = Math.floor(pack.credits / total);
                    return (
                      <li key={pack.name} className="flex flex-col rounded-xl border bg-card p-5">
                        <h3 id={`pack-${slug(pack.name)}`} className="font-medium">
                          {pack.name}
                        </h3>
                        <div className="mt-0.5 font-mono text-sm tabular-nums text-muted-foreground">
                          {nf.format(pack.credits)} credits
                        </div>
                        <div className="mt-5 font-mono text-3xl font-semibold tabular-nums tracking-tight">
                          ${pack.priceUsd.toFixed(2)}
                        </div>
                        <div className="font-mono text-xs tabular-nums text-muted-foreground">
                          ${((pack.priceUsd / pack.credits) * 1000).toFixed(2)} per 1,000
                        </div>
                        <div className="mt-5 border-t pt-4">
                          <div className="font-mono text-sm tabular-nums">≈ {nf.format(runs)} runs</div>
                          <div aria-hidden className="mt-2 h-1.5 rounded-sm bg-secondary">
                            <span
                              className="rv-bar block h-full origin-left rounded-sm bg-primary"
                              style={{ width: `${(runs / maxRuns) * 100}%`, ["--i" as string]: i + 1 }}
                            />
                          </div>
                          <div className="mt-1.5 text-xs text-muted-foreground">of the {total}-credit run</div>
                        </div>
                      </li>
                    );
                  })}
                </Reveal>
                <p className="mt-4 rounded-xl border border-dashed px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                  The {nf.format(minPack.credits)}-credit pack covers{" "}
                  <span className="font-mono tabular-nums text-foreground">
                    {Math.floor(minPack.credits / total)}
                  </span>{" "}
                  runs of it, and the {FREE_CREDITS} free credits cover{" "}
                  <span className="font-mono tabular-nums text-foreground">
                    {Math.floor(FREE_CREDITS / total)}
                  </span>
                  , so you can test a workflow like this before you pay.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-16 border-t bg-card">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-20">
            <h2 id="faq-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Questions and answers
            </h2>
            <div className="mt-6">
              <FaqSearch />
            </div>
            {/* Native accordion: answers stay in the server HTML (and match the
                FAQ JSON-LD) while only the questions show until opened */}
            <div className="mt-2 border-t">
              {faq.map((item) => (
                <details key={item.q} data-faq-item className="group border-b">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                    <h3 id={faqId(item.q)} className="scroll-mt-20 text-[15px] font-medium">
                      {item.q}
                    </h3>
                    <ChevronDownIcon
                      aria-hidden
                      size={16}
                      strokeWidth={1.75}
                      className="shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-open:rotate-180 motion-reduce:transition-none"
                    />
                  </summary>
                  <p className="pb-5 pr-8 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing call to action */}
        <section className="border-t">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <h2 id="get-started" className="text-2xl font-semibold tracking-tight">
                Build your first scraper
              </h2>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
                Start with {FREE_CREDITS} free credits and no card. Build a
                workflow in the editor, run it once to check the log, then
                publish it and give it a schedule. Questions first? Read the{" "}
                <a href="#faq" className={inlineLink}>answers</a>.
              </p>
            </div>
            <Link href="/sign-up" className={buttonVariants({ size: "lg" })}>
              Start free
              <ArrowRightIcon aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <MarketingFooter mobileSignIn={false} />
      <WebMcpTools
        faqs={faq}
        pricing={{
          freeCredits: FREE_CREDITS,
          packs,
          tasks: taskGroups.flatMap((g) =>
            g.tasks.map((t) => ({ group: g.name, label: t.label, credits: t.credits }))
          ),
        }}
      />
    </div>
  );
}

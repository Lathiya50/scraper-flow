import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { LAST_UPDATED, SITE_NAME } from "@/lib/marketing/content";
import { ldJson } from "@/lib/marketing/jsonld";
import { MarketingFooter, MarketingHeader, SkipLink } from "./MarketingChrome";

// Layout for the plain-text public pages (/about, /contact, /privacy,
// /terms): shared header and footer, a visible breadcrumb that matches the
// BreadcrumbList in the JSON-LD, the title, a lead and the last-updated date.

export function Subpage({
  crumb,
  title,
  lead,
  jsonLd,
  children,
}: {
  crumb: string;
  title: string;
  lead: React.ReactNode;
  jsonLd: unknown;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
      <SkipLink />
      <MarketingHeader />
      <main id="main" className="flex-1">
        <article className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <li>
                <Link href="/" className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  Home
                </Link>
              </li>
              <li aria-hidden>
                <ChevronRightIcon size={14} strokeWidth={1.5} />
              </li>
              <li>
                <span aria-current="page" className="text-foreground">
                  {crumb}
                </span>
              </li>
            </ol>
          </nav>
          <h1 id="page-title" className="mt-6 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p id="page-lead" className="mt-4 text-pretty text-lg leading-relaxed text-muted-foreground">
            {lead}
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Last updated{" "}
            <time dateTime={LAST_UPDATED} className="font-mono tabular-nums">
              {LAST_UPDATED}
            </time>
          </p>
          <div className="mt-10 space-y-10 border-t pt-10">{children}</div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}

/** One titled block of a subpage, with a stable heading id for deep links. */
export function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="scroll-mt-20 text-xl font-semibold tracking-tight">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-base leading-relaxed text-muted-foreground [&_li]:pl-1 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

export const proseLink =
  "rounded-sm text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 ease-out hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** "Not legal advice" note for the privacy policy and terms. */
export function NotLegalAdvice({ what }: { what: string }) {
  return (
    <p className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
      This {what} describes how the software works; it is not legal advice.
    </p>
  );
}

/** Metadata for a subpage: title (the root template adds " · ScraperFlow"), description, canonical, social cards. */
export function subpageMetadata(path: string, title: string, description: string): Metadata {
  const full = `${title} · ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    // A page's openGraph replaces the root layout's, so the shared fields are repeated
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      url: path,
      title: full,
      description,
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: {
      card: "summary_large_image",
      title: full,
      description,
      images: [{ url: "/opengraph-image", alt: SITE_NAME }],
    },
  };
}

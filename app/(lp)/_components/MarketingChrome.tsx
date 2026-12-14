import Link from "next/link";
import { SquareDashedMousePointer } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ThemeModeToggle } from "@/components/ThemeModeToggle";
import { cn } from "@/lib/utils";
import { REPO_URL, SITE_NAME, SITE_TAGLINE } from "@/lib/marketing/content";

// Header, footer and skip link shared by the public pages ("/", /about,
// /contact, /privacy, /terms). On "/" the section links are plain fragments
// ("#pricing"); on the subpages they point back to the landing page.
// Below 640px the header drops "Sign in"; MobileSignIn puts it back in the page.

const ring =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const sections = [
  { id: "how-it-works", label: "How it works" },
  { id: "tasks", label: "Tasks" },
  { id: "use-cases", label: "Use cases" },
  { id: "pricing", label: "Pricing" },
  { id: "faq", label: "FAQ" },
];

const sectionLinks = (onLanding: boolean) =>
  sections.map((s) => ({ href: `${onLanding ? "" : "/"}#${s.id}`, label: s.label }));

export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:ring-2 focus:ring-ring"
    >
      Skip to content
    </a>
  );
}

export function MarketingHeader({ onLanding = false }: { onLanding?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="ScraperFlow home"
          className="flex items-center gap-2.5 rounded-md font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex items-center justify-center rounded-lg bg-primary p-1.5 text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
            <SquareDashedMousePointer size={16} strokeWidth={1.75} aria-hidden />
          </span>
          {SITE_NAME}
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {sectionLinks(onLanding).map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground",
                ring
              )}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* 44px touch targets on phones */}
          <span className="[&_button]:size-11 sm:[&_button]:size-9">
            <ThemeModeToggle />
          </span>
          <Link
            href="/sign-in"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}
          >
            Sign in
          </Link>
          <Link href="/sign-up" className={cn(buttonVariants({ size: "sm" }), "h-11 px-4 sm:h-8 sm:px-3")}>
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Phone-only sign-in line, since the header hides "Sign in" below 640px. */
export function MobileSignIn({ className }: { className?: string }) {
  return (
    <div className={cn("text-sm text-muted-foreground sm:hidden", className)}>
      Have an account?{" "}
      <Link
        href="/sign-in"
        className={cn("inline-flex min-h-11 items-center rounded-sm font-medium text-foreground underline underline-offset-4", ring)}
      >
        Sign in
      </Link>
    </div>
  );
}

const footerGroups = [
  {
    label: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: REPO_URL, label: "GitHub", external: true },
    ],
  },
  {
    label: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

// Flat and quiet: no repeats of the header's section links. Pages that already
// show MobileSignIn (the landing hero) pass mobileSignIn={false}.
export function MarketingFooter({ mobileSignIn = true }: { mobileSignIn?: boolean }) {
  return (
    <footer className="border-t text-[13px] text-muted-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="space-y-2">
          {mobileSignIn && <MobileSignIn className="-mt-2 mb-4 border-b pb-4" />}
          <Link
            href="/"
            aria-label="ScraperFlow home"
            className="inline-flex items-center gap-2 rounded-md text-sm font-semibold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex items-center justify-center rounded-md bg-primary p-1 text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
              <SquareDashedMousePointer size={14} strokeWidth={1.75} aria-hidden />
            </span>
            {SITE_NAME}
          </Link>
          <div>{SITE_TAGLINE}</div>
          <div>© 2026 {SITE_NAME}</div>
        </div>
        <div className="flex gap-12">
          {footerGroups.map((group) => (
            <nav key={group.label} aria-labelledby={`footer-${group.label.toLowerCase()}`}>
              <div id={`footer-${group.label.toLowerCase()}`} className="font-medium text-foreground">
                {group.label}
              </div>
              <ul className="mt-1">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      rel={"external" in link && link.external ? "noopener" : undefined}
                      className={cn(
                        "-mx-1 inline-flex min-h-11 items-center rounded-md px-1 transition-colors duration-150 ease-out hover:text-foreground sm:min-h-9",
                        ring
                      )}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
    </footer>
  );
}

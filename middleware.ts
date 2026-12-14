import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher([
  // The landing page. It uses no Clerk at all, and the matcher below already
  // skips "/", so it is listed only as a safeguard.
  "/",
  // The other public pages (about, contact, privacy, terms): also skipped by
  // the matcher, listed here as the same safeguard
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/workflows/(.*)*",
  "/api/webhooks/stripe",
  // Crawler and metadata files (robots.txt, sitemap.xml, llms.txt, the
  // manifest, icons, the OG image, /.well-known/*) never reach this
  // middleware: the matcher below skips them. /landing is a permanent
  // redirect to "/" in next.config.mjs.
]);

const isAuthRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  if (isAuthRoute(request)) {
    // Signed-in users have nothing to do on the auth pages: send them to the
    // dashboard. This is also what the landing page's static "Sign in" and
    // "Start free" links rely on for signed-in visitors.
    const { userId } = await auth();
    if (userId) {
      return NextResponse.redirect(new URL("/home", request.url));
    }
    return;
  }
  if (!isPublicRoute(request)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip "/" (the public landing page: ".+" needs at least one character
    // after the slash), the static public pages /about, /contact, /privacy
    // and /terms (no Clerk on them either), Next.js internals, crawler and metadata files,
    // /.well-known/* and all static files, unless found in search params.
    // Crawlers fetch these without cookies, so Clerk must not answer them with
    // a redirect; an unknown /.well-known/ path gets Next's own 404.
    "/((?!_next|\\.well-known/|opengraph-image|twitter-image|(?:about|contact|privacy|terms)$|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|txt|xml|md)).+)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};

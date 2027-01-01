import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

// Clerk's live keys expect clerk.<domain>, which can't exist under vercel.app.
// When NEXT_PUBLIC_CLERK_PROXY_URL is set, Clerk's browser requests come to
// /__clerk on this site instead, and are passed on to Clerk from here.
const CLERK_PROXY_PATH = "/__clerk";

function proxyToClerk(request: NextRequest, proxyUrl: string) {
  const { pathname, search } = request.nextUrl;
  const target = new URL("https://frontend-api.clerk.dev");
  target.pathname = pathname.slice(CLERK_PROXY_PATH.length) || "/";
  target.search = search;

  const headers = new Headers(request.headers);
  headers.set("Clerk-Proxy-Url", proxyUrl);
  headers.set("Clerk-Secret-Key", process.env.CLERK_SECRET_KEY ?? "");
  const clientIp =
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (clientIp) headers.set("X-Forwarded-For", clientIp);

  return NextResponse.rewrite(target, { request: { headers } });
}

const isPublicRoute = createRouteMatcher([
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/workflows/(.*)*",
  "/api/webhooks/stripe",
]);

const isAuthRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);

// The site's entry points ("/" redirects to "/home" in next.config.mjs)
const isEntryRoute = createRouteMatcher(["/", "/home"]);

const withClerk = clerkMiddleware(async (auth, request) => {
  if (isAuthRoute(request)) {
    // Signed-in users have nothing to do on the auth pages: send them to the
    // dashboard.
    const { userId } = await auth();
    if (userId) {
      return NextResponse.redirect(new URL("/home", request.url));
    }
    return;
  }
  if (isEntryRoute(request)) {
    // auth.protect() answers 404 to signed-out requests that don't look like a
    // page load (uptime checks, link previews), so redirect these explicitly.
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.redirect(new URL("/sign-in", request.url));
    }
  }
  if (!isPublicRoute(request)) {
    await auth.protect();
  }
  // Without these, auth.protect() sends people to Clerk's hosted pages: the
  // props on ClerkProvider don't reach the middleware.
}, { signInUrl: "/sign-in", signUpUrl: "/sign-up" });

export default function middleware(request: NextRequest, event: NextFetchEvent) {
  const proxyUrl = process.env.NEXT_PUBLIC_CLERK_PROXY_URL;
  if (proxyUrl && request.nextUrl.pathname.startsWith(`${CLERK_PROXY_PATH}/`)) {
    return proxyToClerk(request, proxyUrl);
  }
  return withClerk(request, event);
}

export const config = {
  matcher: [
    // Skip Next.js internals, /.well-known/* and all static files, unless found
    // in search params
    "/((?!_next|\\.well-known/|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|txt|xml|md)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
    // Clerk proxy, including its .js files
    "/__clerk/(.*)",
  ],
};

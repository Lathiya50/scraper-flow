import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher([
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/workflows/(.*)*",
  "/api/webhooks/stripe",
]);

const isAuthRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);

// The site's entry points ("/" redirects to "/home" in next.config.mjs)
const isEntryRoute = createRouteMatcher(["/", "/home"]);

export default clerkMiddleware(async (auth, request) => {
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

export const config = {
  matcher: [
    // Skip Next.js internals, /.well-known/* and all static files, unless found
    // in search params
    "/((?!_next|\\.well-known/|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|txt|xml|md)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};

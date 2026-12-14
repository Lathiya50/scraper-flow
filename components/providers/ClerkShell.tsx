import { ClerkProvider } from "@clerk/nextjs";

// Clerk's client JS (about 300 KB) only loads under this provider, so it wraps
// the layouts that use Clerk components or hooks (auth pages, dashboard,
// workflow editor) instead of the root layout: the public landing page never
// downloads it. clerkMiddleware and server-side auth() don't need it.
export function ClerkShell({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      // After sign-in: the page that sent the user to /sign-in if there was
      // one (redirect_url), otherwise the dashboard home
      signInFallbackRedirectUrl="/home"
      // /setup gives new users their free credits
      signUpForceRedirectUrl="/setup"
      afterSignOutUrl={"/"}
      appearance={{
        // Colours come from the app's CSS variables (app/globals.css), so the
        // Clerk UI flips with next-themes' light/dark class on <html> by itself
        variables: {
          colorPrimary: "hsl(var(--primary))",
          colorTextOnPrimaryBackground: "hsl(var(--primary-foreground))",
          colorDanger: "hsl(var(--destructive))",
          colorBackground: "hsl(var(--card))",
          colorText: "hsl(var(--foreground))",
          colorTextSecondary: "hsl(var(--muted-foreground))",
          colorInputBackground: "hsl(var(--background))",
          colorInputText: "hsl(var(--foreground))",
          colorNeutral: "hsl(var(--foreground))",
          fontFamily: "var(--font-geist-sans)",
          borderRadius: "0.5rem",
        },
        // DESIGN.md: in-page surfaces are flat (border, no shadow)
        elements: {
          rootBox: "!shadow-none",
          cardBox: "!shadow-none border border-border",
          card: "!shadow-none",
          footer: "!shadow-none",
          // Clerk draws this outline with box-shadow, so it becomes a real
          // border. Clerk sets its own --border variable on this element, so
          // the colour uses the app's --input token instead.
          socialButtonsBlockButton:
            "!shadow-none !border !border-solid !border-[hsl(var(--input))]",
          // Clerk adds a gradient overlay; DESIGN.md: flat emerald, no gradients
          formButtonPrimary: "text-sm !shadow-none after:!hidden",
          userButtonPopoverCard: "!shadow-none border border-border",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}

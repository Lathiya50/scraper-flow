#!/usr/bin/env node
/**
 * Checks that every environment variable the app needs is set.
 *
 * - The list of variables comes from `.env.example`. Variables listed after the
 *   "Optional" section header are optional; everything above it is required.
 * - Values are loaded the same way Next.js loads them (.env, .env.local,
 *   .env.development / .env.production, and the real process environment).
 * - The source code is scanned for `process.env.X` so a variable used in code
 *   but missing from `.env.example` is reported too.
 *
 * Exits with code 1 if a required variable is missing, so `npm run dev` and
 * `npm run build` stop early instead of failing later at runtime.
 *
 * Usage: npm run check-env
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const isDev = process.env.NODE_ENV !== "production" && !process.argv.includes("--prod");
nextEnv.loadEnvConfig(root, isDev, { info: () => {}, error: console.error });

// Set by Node / Vercel at runtime, never by the user.
const PLATFORM_VARS = new Set(["NODE_ENV", "VERCEL", "VERCEL_ENV"]);

const examplePath = path.join(root, ".env.example");
if (!fs.existsSync(examplePath)) {
  console.error("✖ .env.example not found");
  process.exit(1);
}
const required = [];
const optional = [];
const exampleValues = new Map(); // name -> value in .env.example (quotes removed)
let inOptional = false;
for (const line of fs.readFileSync(examplePath, "utf8").split("\n")) {
  const trimmed = line.trim();
  if (/^#\s*optional\b/i.test(trimmed)) inOptional = true;
  const match = trimmed.match(/^([A-Z][A-Z0-9_]*)\s*=\s*(.*)$/);
  if (match) {
    (inOptional ? optional : required).push(match[1]);
    exampleValues.set(match[1], match[2].trim().replace(/^(["'])(.*)\1$/, "$2"));
  }
}
const documented = new Set([...required, ...optional]);

const SKIP_DIRS = new Set(["node_modules", ".next", ".git", ".cache", "public", "scripts"]);
const usedInCode = new Map(); // name -> first file it appears in
function scan(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) scan(full);
    else if (/\.(c|m)?(t|j)sx?$/.test(entry.name)) {
      const src = fs.readFileSync(full, "utf8");
      for (const m of src.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) {
        if (!usedInCode.has(m[1])) usedInCode.set(m[1], path.relative(root, full));
      }
    }
  }
}
scan(root);
const prismaSchema = path.join(root, "prisma", "schema.prisma");
if (fs.existsSync(prismaSchema)) {
  for (const m of fs.readFileSync(prismaSchema, "utf8").matchAll(/env\("([A-Z0-9_]+)"\)/g)) {
    if (!usedInCode.has(m[1])) usedInCode.set(m[1], "prisma/schema.prisma");
  }
}

const isSet = (name) => (process.env[name] ?? "").trim() !== "";
// Any all-x value ("x", "xxx", "XXXX") is a placeholder, like the ones in .env.example.
const looksLikePlaceholder = (v) => /\.\.\.|^your-|^x+$|^changeme$/i.test(v.trim());

// Billing is needed in production, but local development works without it.
const PROD_ONLY = new Set(required.filter((n) => n.startsWith("STRIPE_")));
const missingRequired = required.filter(
  (n) => !isSet(n) && !(isDev && PROD_ONLY.has(n))
);
const missingDevOnly = required.filter((n) => !isSet(n) && isDev && PROD_ONLY.has(n));
const missingOptional = optional.filter((n) => !isSet(n));
const placeholders = [...documented].filter(
  (n) => isSet(n) && looksLikePlaceholder(process.env[n])
);
const undocumented = [...usedInCode.entries()].filter(
  ([n]) => !documented.has(n) && !PLATFORM_VARS.has(n)
);

const problems = [];
// A secret still holding an example value is readable by anyone with the repo.
// A secret copied unchanged from .env.example counts as a placeholder too.
const isExampleSecret = (name) => {
  const example = exampleValues.get(name);
  return !!example && process.env[name].trim() === example;
};
for (const name of ["API_SECRET", "ENCRYPTION_SECRET"]) {
  if (
    !isDev &&
    isSet(name) &&
    (looksLikePlaceholder(process.env[name]) || isExampleSecret(name))
  ) {
    problems.push(`${name} still has an example value; replace it with your own random value`);
  }
}
const secret = process.env.ENCRYPTION_SECRET;
if (secret && !/^[0-9a-fA-F]{64}$/.test(secret)) {
  problems.push("ENCRYPTION_SECRET must be 64 characters, using only 0-9 and a-f");
}
// A Clerk publishable key is "pk_test_" / "pk_live_" + base64("<frontend-api-host>$").
// Anything else (e.g. a Stripe pk_test_51... key pasted by mistake) makes Clerk's
// middleware throw "Publishable key not valid" and every page returns 500.
const clerkPk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
if (clerkPk) {
  const body = clerkPk.replace(/^pk_(test|live)_/, "");
  const decoded = Buffer.from(body, "base64").toString("utf8");
  if (body === clerkPk || !decoded.endsWith("$") || !decoded.includes(".")) {
    problems.push(
      "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is not a valid Clerk key. Copy it from Clerk dashboard → Configure → API Keys (it is not your Stripe key)"
    );
  }
}
for (const [name, prefix] of [
  ["CLERK_SECRET_KEY", /^sk_(test|live)_/],
  ["STRIPE_SECRET_KEY", /^sk_(test|live)_/],
  ["STRIPE_WEBHOOK_SECRET", /^whsec_/],
]) {
  const v = process.env[name];
  if (v && !prefix.test(v)) problems.push(`${name} has the wrong format (expected ${prefix.source})`);
}
const appUrl = process.env.NEXT_PUBLIC_APP_URL;
if (appUrl && !/^https?:\/\//.test(appUrl)) {
  problems.push("NEXT_PUBLIC_APP_URL must start with http:// or https://");
} else if (
  appUrl &&
  process.env.VERCEL_ENV === "production" &&
  (!appUrl.startsWith("https://") ||
    /localhost|127\.0\.0\.1|ngrok/i.test(appUrl))
) {
  // Scheduled runs are sent here together with API_SECRET, and Stripe sends
  // buyers back here
  problems.push(
    "NEXT_PUBLIC_APP_URL must be the public https address of the live site, not localhost or an ngrok address. Set it in Vercel, Settings, Environment Variables, Production"
  );
}

console.log(`Checking environment (${isDev ? "development" : "production"})…`);
const okCount = required.length - missingRequired.length - missingDevOnly.length;
console.log(`✔ ${okCount}/${required.length} required variables set`);

if (missingDevOnly.length) {
  console.warn(`⚠ Not set (billing won't work, required for production): ${missingDevOnly.join(", ")}`);
}
if (missingOptional.length) {
  console.log(`ℹ Optional, not set: ${missingOptional.join(", ")}`);
}
if (placeholders.length) {
  console.warn(`⚠ Still have placeholder values: ${placeholders.join(", ")}`);
}
for (const [name, file] of undocumented) {
  console.warn(`⚠ ${name} is used in ${file} but missing from .env.example`);
}

if (missingRequired.length || problems.length) {
  for (const name of missingRequired) console.error(`✖ Missing required variable: ${name}`);
  for (const p of problems) console.error(`✖ ${p}`);
  console.error("\nAdd them to .env (see .env.example), then run again.");
  process.exit(1);
}
console.log("✔ Environment looks good");

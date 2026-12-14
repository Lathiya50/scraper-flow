#!/usr/bin/env node
/**
 * Captures the README screenshots in docs/screenshots: each page at 2x, then
 * framed in a macOS-style window on a 1920x1080 canvas.
 *
 * Needs the dev server on http://localhost:3000 (`npm run dev`) and the demo
 * account that owns the "Daily news digest", "Product price tracker" and
 * "Job listings to JSON" workflows. It signs in as that account with a Clerk
 * sign-in token (CLERK_SECRET_KEY), so no password is needed.
 *
 * Note: the live-run shot executes "Daily news digest", which spends the demo
 * account's credits and adds a run to the database.
 *
 * Usage: npm run screenshots [-- <outDir>]   (default outDir: docs/screenshots)
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(root, "package.json"));
const puppeteer = require("puppeteer");
const { PrismaClient } = require("@prisma/client");

const OUT = path.resolve(root, process.argv[2] ?? "docs/screenshots");
// Raw captures and the browser profile live in the git-ignored .cache folder
const WORK = path.join(root, ".cache", "screenshots");
fs.mkdirSync(WORK, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
const BASE = "http://localhost:3000";

const CANVAS = { w: 1920, h: 1080 };
const TITLE_H = 40;
const WIN_W = 1728;
const WIN_H = 972; // 54px top/bottom margin
const VIEW = { width: WIN_W, height: WIN_H - TITLE_H };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const prisma = new PrismaClient();
const digest = await prisma.workflow.findFirst({ where: { name: "Daily news digest" } });
if (!digest) throw new Error('Demo workflow "Daily news digest" not found in the database');
const userId = digest.userId;
const mine = await prisma.workflow.findMany({ where: { userId } });
const byName = (n) => mine.find((w) => w.name === n);
const jobs = byName("Job listings to JSON");
await prisma.$disconnect();

const tokenRes = await fetch("https://api.clerk.com/v1/sign_in_tokens", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.CLERK_SECRET_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ user_id: userId, expires_in_seconds: 600 }),
});
if (!tokenRes.ok) throw new Error(`sign-in token: ${tokenRes.status} ${await tokenRes.text()}`);
const { token } = await tokenRes.json();

const MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await puppeteer.launch({
  headless: true,
  // Use installed Chrome on macOS; elsewhere Puppeteer's bundled browser
  executablePath: fs.existsSync(MAC_CHROME) ? MAC_CHROME : undefined,
  userDataDir: path.join(root, ".cache", "screenshots-profile"),
  args: ["--hide-scrollbars"],
});
const page = await browser.newPage();
await page.setViewport({ ...VIEW, deviceScaleFactor: 2 });

async function setTheme(theme) {
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
}
async function go(url) {
  await page.goto(BASE + url, { waitUntil: "networkidle2", timeout: 120000 });
  await settle();
}
async function settle(ms = 1200) {
  // Wait for skeletons and count-up animations to finish
  await page
    .waitForFunction(() => !document.querySelector(".animate-pulse"), { timeout: 30000 })
    .catch(() => {});
  await sleep(ms);
}
async function clickText(text, selector = "button") {
  const handles = await page.$$(selector);
  for (const h of handles) {
    const t = await h.evaluate((el) => el.textContent.trim());
    if (t === text || t.includes(text)) {
      await h.click();
      return h;
    }
  }
  throw new Error(`No ${selector} with text "${text}"`);
}

async function fitCanvas() {
  await page.waitForSelector(".react-flow__controls-fitview", { timeout: 30000 });
  await page.click(".react-flow__controls-fitview");
  await sleep(900);
  await page.click(".react-flow__controls-zoomin");
  await sleep(900);
}
async function hideToasts() {
  await page.addStyleTag({ content: "[data-sonner-toaster]{display:none!important}" });
}

await page.goto(`${BASE}/sign-in?__clerk_ticket=${token}`, { waitUntil: "networkidle2", timeout: 120000 });
await page.waitForFunction(() => !location.pathname.startsWith("/sign-in"), { timeout: 60000 });
await setTheme("dark");

const shots = [];
async function shot(name, title, theme = "dark") {
  const file = path.join(WORK, `${name}.png`);
  await page.mouse.move(0, VIEW.height - 1);
  await page.screenshot({ path: file });
  shots.push({ name, title, theme, file });
  console.log("captured", name);
}

await go("/");
await sleep(1500);
await shot("home", "Home");

await go("/workflows");
await shot("workflows", "Workflows");

await clickText("Create workflow");
await sleep(600);
await page.type('input[name="name"]', "Competitor price monitor", { delay: 10 }).catch(() => {});
const desc = await page.$("textarea");
if (desc) await desc.type("Check competitor product pages every morning and send changes to Slack", { delay: 5 });
await sleep(400);
await shot("create-workflow", "Workflows");
await page.keyboard.press("Escape");
await sleep(500);

// Schedule dialog on the published workflow
await go("/workflows");
{
  const trigger = await page.evaluateHandle(() => {
    const link = [...document.querySelectorAll("a[href^='/workflow/editor/']")].find((a) =>
      a.textContent.includes("Product price tracker")
    );
    let n = link;
    while (n) {
      const b = [...n.querySelectorAll("button[aria-haspopup='dialog']")].find(
        (x) => /schedule|every|at |cron/i.test(x.textContent) || x.querySelector("svg.lucide-calendar-plus, svg.lucide-clock")
      );
      if (b) return b;
      n = n.parentElement;
    }
    return null;
  });
  await trigger.asElement().click();
  await sleep(600);
  await clickText("Cron expression", "[role='dialog'] button");
  await sleep(300);
  const input = await page.waitForSelector("input[aria-label='Cron expression']", { visible: true });
  await input.click({ clickCount: 3 });
  await input.type("0 9 * * 1-5", { delay: 20 });
  await sleep(600);
  await shot("schedule", "Workflows");
  await page.keyboard.press("Escape");
}

await go(`/workflow/editor/${digest.id}`);
await sleep(1500);
await fitCanvas();
await shot("editor", "Daily news digest");

// Live run: execute, then capture while the run is in progress
await hideToasts();
await clickText("Execute");
await page
  .waitForFunction(
    () => {
      const m = document.body.innerText.match(/Running (\d+) of (\d+)/);
      const nodes = [...document.querySelectorAll(".react-flow__node")];
      const running = nodes.some((n) => /\bRunning\b/.test(n.innerText));
      const done = nodes.filter((n) => /\bDone\b/.test(n.innerText)).length;
      return m && running && done >= 3;
    },
    { timeout: 60000, polling: 100 }
  )
  .catch(() => console.warn("run progress text not seen"));
await sleep(300);
await shot("editor-run", "Daily news digest");
await sleep(8000);

await go(`/workflow/runs/${jobs.id}/${jobs.lastRunId}`);
{
  const phases = await page.$$("button");
  for (const b of phases) {
    const t = await b.evaluate((el) => el.textContent);
    if (t.includes("Read Property From JSON")) {
      await b.click();
      break;
    }
  }
  await settle(1000);
}
await shot("run-details", "Run details");

await go("/credentials");
await shot("credentials", "Credentials");

await go("/billing");
await sleep(1500);
await shot("billing", "Billing");

await setTheme("light");
await go("/workflows");
await shot("workflows-light", "Workflows", "light");
await setTheme("dark");

const framePage = await browser.newPage();
await framePage.setViewport({ width: CANVAS.w, height: CANVAS.h, deviceScaleFactor: 1 });
for (const s of shots) {
  const dark = s.theme === "dark";
  const html = `<!DOCTYPE html><html><head><style>
  html,body{margin:0;width:${CANVAS.w}px;height:${CANVAS.h}px;overflow:hidden}
  body{display:flex;align-items:center;justify-content:center;
    background:${
      dark
        ? "radial-gradient(1200px 700px at 15% 0%, #0f3d2e 0%, transparent 60%), radial-gradient(1000px 700px at 100% 100%, #10302a 0%, transparent 55%), #0b0c0d"
        : "radial-gradient(1200px 700px at 15% 0%, #c9f0dd 0%, transparent 60%), radial-gradient(1000px 700px at 100% 100%, #d7efe6 0%, transparent 55%), #eef2f1"
    };
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif}
  .win{width:${WIN_W}px;height:${WIN_H}px;border-radius:12px;overflow:hidden;
    background:${dark ? "#141415" : "#fafafa"};
    box-shadow:0 0 0 1px ${dark ? "rgba(255,255,255,.10)" : "rgba(0,0,0,.10)"},
      0 30px 80px ${dark ? "rgba(0,0,0,.6)" : "rgba(15,40,30,.22)"}, 0 8px 24px rgba(0,0,0,${dark ? ".35" : ".08"})}
  .bar{height:${TITLE_H}px;display:flex;align-items:center;position:relative;
    background:${dark ? "#1f1f21" : "#ececec"};
    border-bottom:1px solid ${dark ? "#2a2a2d" : "#d9d9d9"}}
  .dots{display:flex;gap:8px;padding-left:16px}
  .dots i{width:12px;height:12px;border-radius:50%;display:block;box-shadow:inset 0 0 0 .5px rgba(0,0,0,.2)}
  .title{position:absolute;left:0;right:0;text-align:center;font-size:13px;font-weight:600;
    color:${dark ? "#a1a1a6" : "#4b4b50"};letter-spacing:.1px}
  img{display:block;width:${VIEW.width}px;height:${VIEW.height}px}
  </style></head><body><div class="win"><div class="bar">
  <div class="dots"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></div>
  <div class="title">ScraperFlow — ${s.title}</div></div>
  <img src="file://${s.file}"></div></body></html>`;
  const htmlFile = path.join(WORK, `${s.name}.html`);
  fs.writeFileSync(htmlFile, html);
  await framePage.goto(`file://${htmlFile}`, { waitUntil: "load" });
  await framePage.screenshot({ path: path.join(OUT, `${s.name}.png`) });
  console.log("framed", s.name);
}

await browser.close();

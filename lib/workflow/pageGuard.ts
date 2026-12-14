import type { Browser, Page } from "puppeteer";
import type {
  Browser as BrowserCore,
  HTTPRequest,
  Page as PageCore,
} from "puppeteer-core";
import { getUrlError, isGuardActive } from "./urlGuard";

// Checking only the typed URL is not enough: Chromium follows redirects and
// loads subresources/fetch/XHR itself, so every page request is intercepted
// and run through getUrlError. Residual risk: Chromium resolves DNS after our
// check (DNS rebinding), and service-worker or early popup requests are unseen.

const ALLOWED_SCHEMES = new Set(["data:", "blob:", "about:"]);
const guardedPages = new WeakMap<object, Promise<void>>();
const guardedBrowsers = new WeakSet<object>();
const pagesWithListener = new WeakSet<object>();

type AnyPage = Page | PageCore;
type AnyBrowser = Browser | BrowserCore;

async function checkRequestUrl(rawUrl: string): Promise<string | null> {
  let protocol: string;
  try {
    protocol = new URL(rawUrl).protocol;
  } catch {
    return `Invalid URL: ${rawUrl}`;
  }
  if (ALLOWED_SCHEMES.has(protocol)) return null;
  return getUrlError(rawUrl, { cacheHost: true });
}

async function handleRequest(request: HTTPRequest): Promise<void> {
  if (request.isInterceptResolutionHandled()) return;
  let error: string | null;
  try {
    error = await checkRequestUrl(request.url());
  } catch (e: any) {
    error = `URL check failed: ${e?.message ?? e}`;
  }
  // Another handler (or a closed page) may have resolved it meanwhile
  if (request.isInterceptResolutionHandled()) return;
  try {
    if (error) {
      console.warn(`[pageGuard] blocked ${request.url()}: ${error}`);
      await request.abort("blockedbyclient");
    } else {
      await request.continue();
    }
  } catch {
    // Page/target closed while the check ran: nothing left to resolve
  }
}

// Idempotent: the page created by Launch browser is reused by later nodes,
// which may call this again. Concurrent callers share one setup and all wait
// for interception to be on before they navigate.
export function guardPage(page: AnyPage): Promise<void> {
  if (!isGuardActive()) return Promise.resolve();
  const existing = guardedPages.get(page);
  if (existing) return existing;
  const setup = enableGuard(page as PageCore);
  guardedPages.set(page, setup);
  setup.catch(() => guardedPages.delete(page));
  return setup;
}

async function enableGuard(page: PageCore): Promise<void> {
  // Register before enabling interception so no paused request is missed;
  // only once, even if a failed setup is retried
  if (!pagesWithListener.has(page)) {
    pagesWithListener.add(page);
    page.on("request", (request) => {
      void handleRequest(request);
    });
  }
  // Let page requests reach the network (and our handler) instead of being
  // answered by a service worker
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
}

// Pages opened by the site itself (window.open, target=_blank) are new
// targets that the first page's interception does not cover.
export function guardBrowser(browser: AnyBrowser): void {
  if (!isGuardActive()) return;
  if (guardedBrowsers.has(browser)) return;
  guardedBrowsers.add(browser);
  (browser as BrowserCore).on("targetcreated", async (target) => {
    try {
      const page = await target.page();
      if (page) await guardPage(page);
    } catch (e) {
      console.warn("[pageGuard] could not guard new page:", e);
    }
  });
}

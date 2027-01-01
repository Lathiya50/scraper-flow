import type { Page } from "puppeteer";
import type {
  CDPSession,
  HTTPRequest,
  Page as PageCore,
} from "puppeteer-core";
import { getUrlError, isGuardActive } from "./urlGuard";

// Checking only the typed URL is not enough: Chromium follows redirects and
// loads subresources/fetch/XHR itself, so every page request is intercepted
// and run through getUrlError. What interception misses (DNS answers that change
// after the check, WebSockets) is stopped by browserProxy.ts.

const ALLOWED_SCHEMES = new Set(["data:", "blob:", "about:"]);
const guardedPages = new WeakMap<object, Promise<void>>();
const pagesWithListener = new WeakSet<object>();

type AnyPage = Page | PageCore;
type ChildSession = CDPSession & { parentSession(): CDPSession | undefined };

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
  await blockPopups(page);
}

// Pages opened by the site itself (window.open, target=_blank) are new tabs
// that the page's own interception does not cover, and puppeteer reports them
// only once they are loading. No task uses them, and workflows only ever use
// the guarded page, so any later tab is a popup: refuse all its requests.
// Chromium starts a new tab paused and puppeteer resumes it right away; that
// is held back here until the page inside the tab has been dealt with.
async function blockPopups(page: PageCore): Promise<void> {
  const client = await page.createCDPSession();
  const connection = client.connection();
  await client.detach();
  if (!connection) throw new Error("Browser connection closed");
  connection.on("sessionattached", (tab: CDPSession) => {
    // Frames and workers of the guarded page have a parent session; a new tab
    // has none (puppeteer then returns the session itself). Public at runtime,
    // but left out of puppeteer's types.
    if ((tab as ChildSession).parentSession() !== tab) return;
    const send = tab.send.bind(tab);
    let resumeTab = () => {};
    const mayResume = new Promise<void>((resolve) => (resumeTab = resolve));
    tab.send = async (method, ...args) => {
      if (method === "Runtime.runIfWaitingForDebugger") await mayResume;
      return send(method, ...args);
    };
    tab.on("Target.attachedToTarget", ({ sessionId, targetInfo }) => {
      const popup = connection.session(sessionId);
      if (!popup) return;
      console.warn("[pageGuard] blocked a popup");
      if (!targetInfo.canAccessOpener) {
        // noopener and target=_blank: the first request would leave before
        // interception is on, so the tab is closed without ever being resumed
        connection
          .send("Target.closeTarget", { targetId: targetInfo.targetId })
          .catch(() => {});
        return;
      }
      // The page that called window.open() hangs until the tab is resumed
      popup.on("Fetch.requestPaused", ({ requestId }) => {
        popup
          .send("Fetch.failRequest", {
            requestId,
            errorReason: "BlockedByClient",
          })
          .catch(() => {}); // the popup closed meanwhile
      });
      popup.send("Fetch.enable").catch(() => {});
      resumeTab();
    });
  });
}

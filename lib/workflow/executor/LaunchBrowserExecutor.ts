import puppeteer, { type Browser } from "puppeteer";
import puppeteerCore, {
  type Browser as BrowserCore,
  type Page as PageCore,
} from "puppeteer-core";
import chromium from "@sparticuz/chromium-min";
import { getChromiumPath } from "./chromiumPath";
import { startBrowserProxy } from "../browserProxy";
import { ExecutionEnvironment } from "@/types/executor";
import { LaunchBrowserTask } from "../task/LaunchBrowser";
import { existsSync } from "fs";
import { getUrlError, isGuardActive, withHttps } from "../urlGuard";
import { guardPage } from "../pageGuard";

const LOCAL_CHROME_PATHS = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser",
  "/usr/bin/chromium",
];

function findLocalChrome(): string | undefined {
  return LOCAL_CHROME_PATHS.find((p) => existsSync(p));
}

// Chromium opens untrusted pages: do not hand it the app's secrets. Names are
// removed by pattern instead of kept from a list, so what Chromium needs (PATH,
// HOME, TMPDIR, LD_LIBRARY_PATH, FONTCONFIG_*, ...) stays on every host.
const SECRET_ENV_NAME =
  /SECRET|KEY|TOKEN|PASS|CREDENTIAL|DATABASE|POSTGRES|^PG|STRIPE|CLERK|DSN|_UR[LI]$/i;

function browserEnv(): Record<string, string | undefined> {
  return Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !SECRET_ENV_NAME.test(name))
  );
}

export async function LaunchBrowserExecutor(
  environment: ExecutionEnvironment<typeof LaunchBrowserTask>
): Promise<boolean> {
  try {
    const input = environment.getInput("Website Url");
    if (!input) {
      environment.log.error("Input Website URL is required");
      return false;
    }
    const websiteUrl = withHttps(input);
    const urlError = await getUrlError(websiteUrl);
    if (urlError) {
      environment.log.error(urlError);
      return false;
    }
    // Only the last browser is closed when the run ends: a plan with a second
    // Launch browser step must not leave the first one running
    await environment.getBrowser()?.close();
    let browser: Browser | BrowserCore;
    console.log(
      "@process..........",
      process.env.NODE_ENV,
      process.env.VERCEL_ENV
    );
    if (
      process.env.NODE_ENV === "production" ||
      process.env.VERCEL_ENV === "production"
    ) {
      console.log("Launching in production mode...");
      // Keep this version equal to @sparticuz/chromium-min in package.json, and
      // upgrade puppeteer-core with it
      const arch = process.arch === "arm64" ? "arm64" : "x64";
      const executionPath = `https://github.com/Sparticuz/chromium/releases/download/v158.0.1/chromium-v158.0.1-pack.${arch}.tar`;

      const executablePath = await getChromiumPath(executionPath);
      const proxy = isGuardActive() ? await startBrowserProxy() : undefined;
      browser = await puppeteerCore.launch({
        executablePath,
        // Built here, not earlier: loading the library may set variables
        env: browserEnv(),
        args: [
          // Keep the same-origin policy: scraped pages must not read other sites
          ...chromium.args.filter((arg) => arg !== "--disable-web-security"),
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--hide-scrollbars",
          ...(proxy
            ? [
                `--proxy-server=${proxy.url}`,
                // Chromium would otherwise open loopback addresses directly
                "--proxy-bypass-list=<-loopback>",
                // WebRTC cannot use the proxy
                "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
              ]
            : []),
        ],
        defaultViewport: { width: 1920, height: 1080 },
        // The downloaded build is Chrome's headless shell
        headless: "shell",
      }).catch((error) => {
        proxy?.close();
        throw error;
      });
      if (proxy) (browser as BrowserCore).on("disconnected", proxy.close);
    } else {
      console.log("Launching in development mode...");
      browser = await puppeteer.launch({
        headless: true,
        env: browserEnv(),
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
        // Use an installed Chrome when one is found; otherwise puppeteer falls
        // back to the browser it downloads (`npx puppeteer browsers install chrome`).
        executablePath: findLocalChrome(),
      });
    }

    environment.log.info("Browser launched successfully.");
    environment.setBrowser(browser);
    const page = await browser.newPage();
    // Nobody can answer a dialog, and an open one blocks the page until the
    // step times out. "beforeunload" is accepted so navigation goes on.
    (page as PageCore).on("dialog", (dialog) => {
      const answer =
        dialog.type() === "beforeunload" ? dialog.accept() : dialog.dismiss();
      answer.catch(() => {});
    });
    // Tasks only use this page. Close tabs the site opens: they would put it in
    // the background, where clicks and screenshots can hang.
    (browser as BrowserCore).on("targetcreated", (target) => {
      if (target.type() !== "page") return;
      target
        .page()
        .then((popup) => popup?.close())
        .catch(() => {});
    });
    // Check every request the page makes, not only the typed URL:
    // redirects and subresources could otherwise reach internal addresses
    await guardPage(page);
    await page.setViewport({ width: 1080, height: 1024 });
    await page.goto(websiteUrl, { waitUntil: "domcontentloaded" });
    environment.setPage(page);
    environment.log.info(`Opened the website successfully. URL:${websiteUrl}`);

    return true;
  } catch (e: any) {
    environment.log.error(`Failed to launch browser: ${e.message}`);
    console.error("Error while launching puppeteer:", e);
    return false;
  }
}

import puppeteer, { type Browser } from "puppeteer";
import { type Browser as BrowserCore } from "puppeteer-core";
const puppeteerCore = require("puppeteer-core");
import chromium from "@sparticuz/chromium-min";
import { ExecutionEnvironment } from "@/types/executor";
import { LaunchBrowserTask } from "../task/LaunchBrowser";
import { existsSync } from "fs";
import { getUrlError } from "../urlGuard";
import { guardBrowser, guardPage } from "../pageGuard";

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

export async function LaunchBrowserExecutor(
  environment: ExecutionEnvironment<typeof LaunchBrowserTask>
): Promise<boolean> {
  try {
    const websiteUrl = environment.getInput("Website Url");
    if (!websiteUrl) {
      environment.log.error("Input Website Url is required");
      return false;
    }
    const urlError = await getUrlError(websiteUrl);
    if (urlError) {
      environment.log.error(urlError);
      return false;
    }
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
      const executionPath =
        "https://github.com/Sparticuz/chromium/releases/download/v123.0.1/chromium-v123.0.1-pack.tar";

      browser = await puppeteerCore.launch({
        executablePath: await chromium.executablePath(executionPath),
        args: [
          ...chromium.args,
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--hide-scrollbars",
          "--disable-web-security",
        ],
        defaultViewport: chromium.defaultViewport,
        headless: chromium.headless,
        // @ts-ignore
        ignoreHTTPSErrors: true,
      });
    } else {
      console.log("Launching in development mode...");
      browser = await puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
        // Use an installed Chrome when one is found; otherwise puppeteer falls
        // back to the browser it downloads (`npx puppeteer browsers install chrome`).
        executablePath: findLocalChrome(),
      });
    }

    environment.log.info("Browser launched successfully.");
    environment.setBrowser(browser);
    // Check every request the browser makes, not only the typed URL:
    // redirects and subresources could otherwise reach internal addresses
    guardBrowser(browser);
    const page = await browser.newPage();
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

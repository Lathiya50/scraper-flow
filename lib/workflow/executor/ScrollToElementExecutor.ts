import { ExecutionEnvironment } from "@/types/executor";
import { ScrollToElementTask } from "../task/ScrollToElement";
import { Page } from "puppeteer";
import { Page as PageCore } from "puppeteer-core";

export async function ScrollToElementExecutor(
  environment: ExecutionEnvironment<typeof ScrollToElementTask>
): Promise<boolean> {
  try {
    const selector = environment.getInput("Selector");
    if (!selector) {
      environment.log.error("Input Selector is required");
      return false;
    }

    const page = environment.getPage() as Page;
    if (!page) {
      environment.log.error("No page found");
      return false;
    }
    await page.evaluate((selector: string) => {
      const element = document.querySelector(selector);
      if (!element) {
        throw new Error(`Element with selector ${selector} not found`);
      }
      // Not "smooth": the next step would run before the animation ends
      const top = element.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top, behavior: "instant" });
      return true;
    }, selector);
    return true;
  } catch (e: any) {
    environment.log.error(e.message);
    return false;
  }
}

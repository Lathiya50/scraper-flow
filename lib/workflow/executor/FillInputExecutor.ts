import { ExecutionEnvironment } from "@/types/executor";
import { FillInputTask } from "../task/FillInput";
import { type Page as PageCore } from "puppeteer-core";

export async function FillInputExecutor(
  environment: ExecutionEnvironment<typeof FillInputTask>
): Promise<boolean> {
  try {
    const selector = environment.getInput("Selector");
    if (!selector) {
      environment.log.error("Input Selector is required");
      return false;
    }
    const value = environment.getInput("Value");
    if (!value) {
      environment.log.error("Input Value is required");
      return false;
    }
    const page = environment.getPage();
    if (!page) {
      environment.log.error("No page found");
      return false;
    }
    // Select what the field already holds so typing replaces it
    await (page as PageCore).$eval(selector, (el) =>
      (el as HTMLInputElement).select?.()
    );
    await page.type(selector, value);
    return true;
  } catch (e: any) {
    environment.log.error(e.message);
    return false;
  }
}

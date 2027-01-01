import { ExecutionEnvironment } from "@/types/executor";
import { ClickElementTask } from "../task/ClickElement";
import { NavigateUrlTask } from "../task/NavigateUrl";
import { getUrlError, withHttps } from "../urlGuard";
import { guardPage } from "../pageGuard";

export async function NavigateUrlExecutor(
  environment: ExecutionEnvironment<typeof NavigateUrlTask>
): Promise<boolean> {
  try {
    const input = environment.getInput("URL");
    if (!input) {
      environment.log.error("Input URL is required");
      return false;
    }
    const url = withHttps(input);
    const urlError = await getUrlError(url);
    if (urlError) {
      environment.log.error(urlError);
      return false;
    }
    const page = environment.getPage();
    if (!page) {
      environment.log.error("No page found");
      return false;
    }

    // No-op if Launch browser already guarded this page
    await guardPage(page);
    await page.goto(url);
    environment.log.info(`Visited to ${url}`);
    return true;
  } catch (e: any) {
    environment.log.error(e.message);
    return false;
  }
}

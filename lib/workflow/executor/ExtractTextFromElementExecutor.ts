import { ExecutionEnvironment } from "@/types/executor";
import { ExtractTextFromElementTask } from "../task/ExtractTextFromElement";
import * as cheerio from "cheerio";
import {
  getSizeError,
  MAX_HTML_LENGTH,
  MAX_TEXT_LENGTH,
  runWithTimeLimit,
} from "./limits";

export async function ExtractTextFromElementExecutor(
  environment: ExecutionEnvironment<typeof ExtractTextFromElementTask>
): Promise<boolean> {
  try {
    const selector = environment.getInput("Selector");
    if (!selector) {
      environment.log.error("Selector not found");
      return false;
    }
    const html = environment.getInput("Html");
    if (!html) {
      environment.log.error("HTML not found");
      return false;
    }
    const sizeError = getSizeError("Html", html, MAX_HTML_LENGTH);
    if (sizeError) {
      environment.log.error(sizeError);
      return false;
    }
    const lines = runWithTimeLimit(() => {
      const $ = cheerio.load(html);
      let element;
      try {
        element = $(selector);
      } catch {
        throw new Error(`"${selector}" is not a valid CSS selector`);
      }
      if (element.length === 0) return null;
      const found: string[] = [];
      let size = 0;
      element.each((_, el) => {
        const text = $(el).text().trim();
        if (!text) return;
        // Nested matches repeat the same text, which adds up quickly
        size += text.length;
        if (size > MAX_TEXT_LENGTH) {
          throw new Error("The extracted text is too large. Use a narrower selector");
        }
        found.push(text);
      });
      return found;
    });
    if (!lines) {
      environment.log.error(`No element found for selector "${selector}"`);
      return false;
    }
    // One line per matched element, so several matches don't run together
    const extractedText = lines.join("\n");
    if (!extractedText) {
      environment.log.error(`Extracted text not found`);
      return false;
    }
    environment.setOutput("Extracted text", extractedText);

    return true;
  } catch (e: any) {
    environment.log.error(e.message);
    return false;
  }
}

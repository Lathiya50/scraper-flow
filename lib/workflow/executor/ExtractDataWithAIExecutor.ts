import { ExecutionEnvironment } from "@/types/executor";
import { ExtractDataWithAITask } from "../task/ExtractDataWithAI";
import prisma from "@/lib/prisma";
import { symmetricDecrypt } from "@/lib/encryption";
import OpenAI from "openai";
import { getUrlError } from "../urlGuard";
import { readBodyLimited, safeFetch } from "../safeHttp";

const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;

// For a base URL typed by the user: refuses private addresses and redirects,
// and limits the size of the reply
async function fetchCustomApi(url: any, init: any = {}): Promise<Response> {
  const response = await safeFetch(String(url), {
    method: init.method,
    headers: Object.fromEntries(new Headers(init.headers).entries()),
    body: init.body ?? undefined,
    signal: init.signal ?? undefined,
  });
  const { body, truncated } = await readBodyLimited(
    response,
    MAX_RESPONSE_BYTES
  );
  if (truncated) throw new Error("The API response is too large");
  return new Response(body.length ? body : null, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

export async function ExtractDataWithAIExecutor(
  environment: ExecutionEnvironment<typeof ExtractDataWithAITask>
): Promise<boolean> {
  try {
    const credentials = environment.getInput("Credentials");
    if (!credentials) {
      environment.log.error("Input Credentials is required");
      return false;
    }
    const promt = environment.getInput("Prompt");
    if (!promt) {
      environment.log.error("Input Prompt is required");
      return false;
    }
    const content = environment.getInput("Content");
    if (!content) {
      environment.log.error("Input Content is required");
      return false;
    } // Extract API key from credentials (now properly formatted by credential system)
    let apiKey: string;
    let baseUrl: string | undefined;
    try {
      // Try to parse as JSON first (for structured API credentials)
      const apiConfig = JSON.parse(credentials);
      apiKey = apiConfig.apiKey || apiConfig.key;
      baseUrl = apiConfig.baseUrl || undefined;

      if (!apiKey) {
        environment.log.error("API key not found in structured credentials");
        return false;
      }
    } catch {
      // If parsing fails, treat credentials as plain API key string
      apiKey = credentials;
    }

    // The key must only go to the API it belongs to. OpenAI's own address may
    // have been typed without "/v1", so the default is used for it.
    let openai: OpenAI;
    if (baseUrl && new URL(baseUrl).hostname !== "api.openai.com") {
      const urlError = await getUrlError(baseUrl);
      if (urlError) {
        environment.log.error(`Base URL: ${urlError}`);
        return false;
      }
      openai = new OpenAI({ apiKey, baseURL: baseUrl, fetch: fetchCustomApi });
    } else {
      openai = new OpenAI({ apiKey });
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            " You are a webscraper helper that extracts data from HTML or text. You will be given a piece of text or HTML content as input and also the prompt with the data you have to extract. The response should always be only the extracted data as a JSON array or object, without any additional words or explanations. Analyze the input carefully and extract data precisely based on the prompt. If no data is found, return an empty JSON array. Work only with the provided content and ensure the output is always a valid JSON array without any surrounding text",
        },
        {
          role: "user",
          content: content,
        },
        {
          role: "user",
          content: promt,
        },
      ],
      temperature: 1,
    });
    environment.log.info(`Promt token ${response.usage?.prompt_tokens}`);
    environment.log.info(
      `Comletion token ${response.usage?.completion_tokens}`
    );
    const result = response.choices[0].message.content;
    if (!result) {
      environment.log.error("Empty response from AI");
      return false;
    }
    environment.setOutput("Extracted data", result);
    return true;
  } catch (e: any) {
    environment.log.error(e.message);
    return false;
  }
}

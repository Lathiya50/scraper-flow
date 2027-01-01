import { ExecutionEnvironment } from "@/types/executor";
import { DeliverViaWebhookTask } from "../task/DeliverViaWebhook";
import { getUrlError } from "../urlGuard";
import { readBodyLimited, safeFetchFollowRedirects } from "../safeHttp";

// Only the start of the reply is logged: the rest is not read
const MAX_RESPONSE_BYTES = 64 * 1024;

export async function DeliverViaWebhookExecutor(
  environment: ExecutionEnvironment<typeof DeliverViaWebhookTask>
): Promise<boolean> {
  try {
    const targetUrl = environment.getInput("Target URL");
    if (!targetUrl) {
      environment.log.error("Input Target URL is required");
      return false;
    }
    const body = environment.getInput("Body");
    if (!body) {
      environment.log.error("Input Body is required");
      return false;
    }
    const urlError = await getUrlError(targetUrl);
    if (urlError) {
      environment.log.error(urlError);
      return false;
    }
    // Redirects are followed by hand (up to 5), each hop checked like the
    // first URL; safeFetch also re-checks the address it actually connects to
    const resopnse = await safeFetchFollowRedirects(targetUrl, {
      method: "POST",
      // Do not hold the run (and its browser) open on an unresponsive endpoint
      signal: AbortSignal.timeout(30000),
      // Body that is already JSON (e.g. table or AI output) is sent as-is;
      // stringifying it again would deliver an escaped string instead of the data.
      body: isJson(body) ? body : JSON.stringify(body),
      headers: {
        "Content-Type": "application/json",
      },
    });
    const statusCode = resopnse.status;
    // Any 2xx is a successful delivery (201/202/204 are common for webhooks)
    if (!resopnse.ok) {
      await resopnse.body?.cancel().catch(() => {});
      environment.log.error(
        `Failed to deliver via webhook. Status code: ${statusCode}`
      );
      return false;
    }
    // The response body may be empty or not JSON; that is not a delivery failure
    const { body: resopnseBytes, truncated } = await readBodyLimited(
      resopnse,
      MAX_RESPONSE_BYTES
    );
    const resopnseBody = resopnseBytes.toString();
    environment.log.info(
      `Webhook delivered (status ${statusCode}). Response: ${resopnseBody.slice(0, 2000)}`
    );
    if (truncated) {
      environment.log.info(
        `The response is larger than ${MAX_RESPONSE_BYTES / 1024} KB; the rest was not read`
      );
    }
    return true;
  } catch (e: any) {
    environment.log.error(e.message);
    return false;
  }
}

function isJson(value: string): boolean {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

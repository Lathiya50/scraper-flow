import { ExecutionEnvironment } from "@/types/executor";
import { DownloadFileTask } from "../task/DownloadFile";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { getUrlError } from "../urlGuard";
import { guardPage } from "../pageGuard";
import { safeFetchFollowRedirects } from "../safeHttp";

// Fallback for downloads that need the page's session/cookies
async function downloadWithBrowser(
  page: any,
  url: string,
  environment: any
): Promise<Buffer | null> {
  try {
    // The fetch below runs inside Chromium: request interception checks it
    // and every redirect it follows (no-op if the page is already guarded)
    await guardPage(page);
    const base64Data = await page.evaluate(async (downloadUrl: string) => {
      try {
        const response = await fetch(downloadUrl);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const arrayBuffer = await response.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        let binary = "";
        for (let i = 0; i < uint8Array.length; i++) {
          binary += String.fromCharCode(uint8Array[i]);
        }
        return btoa(binary);
      } catch (error) {
        console.error("Browser fetch error:", error);
        return null;
      }
    }, url);

    if (!base64Data) {
      environment.log.error("Browser-based fetch returned no data");
      return null;
    }

    environment.log.info(
      `Browser fetch successful, base64 length: ${base64Data.length}`
    );
    return Buffer.from(base64Data, "base64");
  } catch (error: any) {
    environment.log.error(`Browser download error: ${error.message}`);
    return null;
  }
}

export async function DownloadFileExecutor(
  environment: ExecutionEnvironment<typeof DownloadFileTask>
): Promise<boolean> {
  try {
    const page = environment.getPage();
    const fileUrl = environment.getInput("File URL");
    const urlType = environment.getInput("URL type");
    const customFilename = environment.getInput("File name");

    if (!page || !fileUrl || !urlType) {
      environment.log.error("Web page, file URL, and URL type are required");
      return false;
    }

    let downloadUrl: string;
    let filename: string;
    if (urlType === "direct") {
      downloadUrl = fileUrl;

      try {
        new URL(fileUrl);
      } catch (urlError) {
        environment.log.error(`Invalid URL provided: ${fileUrl}`);
        return false;
      }

      filename =
        customFilename ||
        path.basename(new URL(fileUrl).pathname) ||
        "downloaded_file";

      environment.log.info(
        `Using direct URL: ${downloadUrl} with filename: ${filename}`
      );
    } else {
      try {
        const element = await page.$(fileUrl);
        if (!element) {
          environment.log.error(`Element not found with selector: ${fileUrl}`);
          return false;
        }

        const downloadUrl_temp = await (page as any).evaluate((el: any) => {
          return (
            el.href ||
            el.src ||
            el.getAttribute("href") ||
            el.getAttribute("src") ||
            el.getAttribute("data-url")
          );
        }, element);

        downloadUrl = downloadUrl_temp;
        if (!downloadUrl) {
          environment.log.error("Could not extract download URL from element");
          return false;
        }

        if (
          !downloadUrl.startsWith("http://") &&
          !downloadUrl.startsWith("https://")
        ) {
          const pageUrl = page.url();
          try {
            downloadUrl = new URL(downloadUrl, pageUrl).href;
            environment.log.info(`Resolved relative URL to: ${downloadUrl}`);
          } catch (urlError) {
            environment.log.error(
              `Failed to resolve relative URL: ${downloadUrl} against ${pageUrl}`
            );
            return false;
          }
        }

        try {
          new URL(downloadUrl);
        } catch (urlError) {
          environment.log.error(
            `Invalid URL extracted from element: ${downloadUrl}`
          );
          return false;
        }

        environment.log.info(`Extracted URL from selector: ${downloadUrl}`);

        filename = customFilename || `element_download_${Date.now()}`;
      } catch (error: any) {
        environment.log.error(
          `Failed to extract download URL: ${error.message}`
        );
        return false;
      }
    }

    const urlError = await getUrlError(downloadUrl);
    if (urlError) {
      environment.log.error(urlError);
      return false;
    }

    environment.log.info(`Starting download from: ${downloadUrl}`);

    // The file is handed on as base64 in "File data"; the disk copy is only a
    // convenience. Use the OS temp dir: the project folder is read-only on
    // serverless hosts (Vercel) and must not collect downloaded files.
    const downloadDir = path.join(os.tmpdir(), "scraperflow-downloads");
    // "File name" is user-controlled: strip any directory part so a value like
    // "../../.env" cannot write outside the downloads directory
    filename = path.basename(filename);
    if (!filename || filename === "." || filename === "..") {
      filename = `download_${Date.now()}`;
    }
    const filePath = path.join(downloadDir, filename);
    environment.log.info(`Attempting to fetch: ${downloadUrl}`);

    // Timeout covers reading the body too, so a slow stream cannot hang the run
    const signal = AbortSignal.timeout(30000);

    let response: Response | undefined;
    try {
      // Follow redirects by hand so each hop is checked like the first URL;
      // safeFetch also checks the address it connects to (DNS rebinding)
      response = await safeFetchFollowRedirects(downloadUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Accept: "*/*",
          "Accept-Language": "en-US,en;q=0.9",
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
        method: "GET",
        signal,
      });
    } catch (error: any) {
      if (error.name === "TimeoutError" || error.name === "AbortError") {
        environment.log.error("Download timed out after 30 seconds");
      } else {
        environment.log.error(`Fetch failed: ${error.message}`);
      }
      return false;
    }
    if (!response) return false;

    environment.log.info(
      `Fetch response status: ${response.status} ${response.statusText}`
    );
    environment.log.info(
      `Response headers: ${JSON.stringify(
        Object.fromEntries(response.headers.entries())
      )}`
    );

    let buffer: Buffer;

    if (!response.ok) {
      environment.log.error(
        `Direct fetch failed: ${response.status} ${response.statusText}`
      );

      environment.log.info("Attempting browser-based download as fallback...");
      try {
        const browserBuffer = await downloadWithBrowser(
          page,
          downloadUrl,
          environment
        );
        if (browserBuffer && browserBuffer.length > 0) {
          buffer = browserBuffer;
          environment.log.info(
            `Browser-based download successful, size: ${buffer.length} bytes`
          );
        } else {
          environment.log.error("Browser-based download also failed");
          return false;
        }
      } catch (browserError: any) {
        environment.log.error(
          `Browser-based download failed: ${browserError.message}`
        );
        return false;
      }
    } else {
      const contentLength = response.headers.get("content-length");
      if (contentLength) {
        environment.log.info(`Expected content length: ${contentLength} bytes`);
      } else {
        environment.log.info("Content length not provided by server");
      }

      try {
        const arrayBuffer = await response.arrayBuffer();
        environment.log.info(
          `ArrayBuffer received, size: ${arrayBuffer.byteLength} bytes`
        );

        if (arrayBuffer.byteLength === 0) {
          environment.log.error("Response arrayBuffer is empty");
          return false;
        }

        buffer = Buffer.from(arrayBuffer);
        environment.log.info(`Buffer created, size: ${buffer.length} bytes`);
      } catch (error: any) {
        environment.log.error(
          `Failed to convert response to buffer: ${error.message}`
        );
        return false;
      }
    }

    if (buffer.length === 0) {
      environment.log.error("Downloaded file is empty (0 bytes)");
      return false;
    }

    const fileSize = buffer.length;
    try {
      fs.mkdirSync(downloadDir, { recursive: true });
      fs.writeFileSync(filePath, buffer);
    } catch (writeError: any) {
      environment.log.info(
        `Could not save a disk copy (${writeError.message}); continuing with File data`
      );
    }
    environment.log.info(`File downloaded: ${filename} (${fileSize} bytes)`);

    let fileData = "";
    try {
      if (fileSize > 50 * 1024 * 1024) {
        environment.log.warning(
          `File ${filename} is very large (${fileSize} bytes), base64 conversion may be slow`
        );
      }
      fileData = buffer.toString("base64");
      environment.log.info(
        `File data converted to base64 (${fileData.length} characters)`
      );
      if (fileData.length === 0) {
        environment.log.error("Base64 conversion resulted in empty string");
        return false;
      }
    } catch (error: any) {
      environment.log.error(
        `Failed to convert file to base64: ${error.message}`
      );
      return false;
    }

    if (!fileData || fileData.length === 0) {
      environment.log.error("No file data available after processing");
      return false;
    }

    // Pass the browser instance through - don't serialize the page object
    environment.setOutput("Web page", environment.getInput("Web page"));
    environment.setOutput("File name", filename);
    environment.setOutput("File data", fileData);

    environment.log.info(
      `File download completed: ${filename} (${fileSize} bytes, ${
        fileData.length > 0 ? "base64 data available" : "no base64 data"
      })`
    );

    return true;
  } catch (e: any) {
    environment.log.error(`Failed to download file: ${e.message}`);
    return false;
  }
}

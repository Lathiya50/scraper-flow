import { rm } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import chromium from "@sparticuz/chromium-min";

let pending: Promise<string> | undefined;

// One download for all runs on this server: the library returns
// /tmp/chromium as soon as the file exists, even while it is still being written.
export function getChromiumPath(packUrl: string): Promise<string> {
  pending ??= chromium.executablePath(packUrl).catch(async (error) => {
    // Files left half written would be taken as complete by the next attempt
    await Promise.all(
      ["chromium", "chromium-pack", "al2023", "fonts"].map((name) =>
        rm(join(tmpdir(), name), { recursive: true, force: true }).catch(() => {})
      )
    );
    pending = undefined;
    throw error;
  });
  return pending;
}

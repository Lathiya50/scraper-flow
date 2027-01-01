import chromium from "@sparticuz/chromium-min";
import { getChromiumPath } from "@/lib/workflow/executor/chromiumPath";

jest.mock("@sparticuz/chromium-min", () => ({ __esModule: true, default: { executablePath: jest.fn() } }));
// The real one would delete files from the machine's temp folder
jest.mock("fs/promises", () => ({ rm: jest.fn(async () => {}) }));

it("shares one download, and downloads again after a failure", async () => {
  const download = chromium.executablePath as jest.Mock;
  download.mockRejectedValueOnce(new Error("offline")).mockResolvedValue("/tmp/chromium");
  const failed = await Promise.allSettled([getChromiumPath("u"), getChromiumPath("u")]);
  expect(failed.map((r) => r.status)).toEqual(["rejected", "rejected"]);
  expect(download).toHaveBeenCalledTimes(1);
  expect(await Promise.all([getChromiumPath("u"), getChromiumPath("u")])).toEqual(["/tmp/chromium", "/tmp/chromium"]);
  expect(download).toHaveBeenCalledTimes(2);
});

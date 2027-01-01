import http from "http";
import { AddressInfo } from "net";
import { lookup } from "dns/promises";
import { createLogCollector } from "@/lib/log";
import { getUrlError, isPrivateAddress } from "@/lib/workflow/urlGuard";
import { readBodyLimited, safeFetch, safeFetchFollowRedirects } from "@/lib/workflow/safeHttp";
import { DeliverViaWebhookExecutor } from "@/lib/workflow/executor/DeliverViaWebhookExecutor";

jest.mock("dns/promises", () => ({ lookup: jest.fn() }));
const resolvesTo = (...addresses: string[]) =>
  (lookup as unknown as jest.Mock).mockImplementation(async () => addresses.map((address) => ({ address, family: address.includes(":") ? 6 : 4 })));

const production = () => jest.replaceProperty(process, "env", { ...process.env, NODE_ENV: "production" });
afterEach(() => { jest.restoreAllMocks(); });

describe("in production", () => {
  beforeEach(() => { production(); resolvesTo("93.184.216.34"); });

  it("allows public web addresses", async () => {
    expect(await getUrlError("https://example.com/a?b=c")).toBeNull();
    expect(await getUrlError("http://8.8.8.8")).toBeNull();
  });

  it.each([
    "file:///etc/passwd", "javascript:alert(1)", "data:text/html,x", "ftp://example.com", "not a url",
    "http://127.0.0.1", "http://2130706433", "http://0x7f.1", "http://0177.0.0.1", "http://0.0.0.0", "http://10.1.2.3",
    "http://172.20.0.1", "http://192.168.1.1", "http://169.254.169.254/latest/meta-data", "http://100.100.100.200",
    "http://[::1]", "http://[::ffff:169.254.169.254]", "http://[64:ff9b::7f00:1]", "http://[fd00:ec2::254]", "http://[2002:7f00:1::]",
  ])("refuses %s", async (url) => expect(await getUrlError(url)).toEqual(expect.any(String)));

  it("refuses a name if any of its addresses is private, or it does not resolve", async () => {
    resolvesTo("93.184.216.34", "10.0.0.5");
    expect(await getUrlError("https://mixed.test")).toEqual(expect.any(String));
    (lookup as unknown as jest.Mock).mockRejectedValue(new Error("ENOTFOUND"));
    expect(await getUrlError("https://gone.test")).toEqual(expect.any(String));
  });

  it("refuses at connect time a name that changed to a private address after the check", async () => {
    expect(await getUrlError("http://rebind.test")).toBeNull();
    resolvesTo("127.0.0.1");
    await expect(safeFetch("http://rebind.test")).rejects.toThrow(/private/);
    await expect(safeFetch("http://127.0.0.1:1/")).rejects.toThrow(/private/);
  });
});

it("treats anything that is not a public IP as private", () => {
  for (const address of ["fe80::1%eth0", "224.0.0.1", "255.255.255.255", "hello", ""]) expect(isPrivateAddress(address)).toBe(true);
  for (const address of ["1.1.1.1", "172.32.0.1", "2606:4700::1111"]) expect(isPrivateAddress(address)).toBe(false);
});

describe("requests", () => {
  let server: http.Server;
  let base: string;
  let hits: { method?: string; url?: string; auth?: string; body: string }[];
  beforeEach(async () => {
    hits = [];
    server = http.createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        hits.push({ method: req.method, url: req.url, auth: req.headers.authorization, body });
        const to = req.url === "/loop" ? "/loop" : new URL(req.url!, "http://x").searchParams.get("to");
        const status = req.url === "/loop" ? 302 : Number(new URL(req.url!, "http://x").searchParams.get("status") ?? 200);
        res.writeHead(status, to ? { location: to } : {});
        res.end(req.url!.startsWith("/big") ? "x".repeat(200_000) : "ok");
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterEach(() => new Promise((resolve) => server.close(resolve)));

  it("refuse a redirect away from http and a redirect loop", async () => {
    await expect(safeFetchFollowRedirects(`${base}/?status=302&to=file:///etc/passwd`)).rejects.toThrow(/Redirect refused/);
    await expect(safeFetchFollowRedirects(`${base}/loop`)).rejects.toThrow(/Too many/);
  });

  it("keep the Authorization header on the same site only", async () => {
    const headers = { Authorization: "Bearer key" };
    await safeFetchFollowRedirects(`${base}/?status=307&to=/same`, { headers });
    await safeFetchFollowRedirects(`${base}/?status=307&to=${base.replace("127.0.0.1", "localhost")}/other`, { headers });
    expect(hits.find((h) => h.url === "/same")?.auth).toBe("Bearer key");
    expect(hits.find((h) => h.url === "/other")).toMatchObject({ method: "GET", auth: undefined });
  });

  it("stop reading a response at the limit", async () => {
    const { body, truncated } = await readBodyLimited(await safeFetch(`${base}/big`), 1000);
    expect([body.length, truncated]).toEqual([1000, true]);
  });

  const deliver = (url: string, body: string) =>
    DeliverViaWebhookExecutor({ getInput: (name: string) => ({ "Target URL": url, Body: body })[name], log: createLogCollector() } as any);

  it("deliver JSON unchanged, text as a JSON string, and fail on an error status", async () => {
    expect(await deliver(base, '[{"a":1}]')).toBe(true);
    expect(await deliver(base, "plain")).toBe(true);
    expect(hits.map((h) => [h.method, h.body])).toEqual([["POST", '[{"a":1}]'], ["POST", '"plain"']]);
    expect(await deliver(`${base}/?status=500`, "x")).toBe(false);
  });

  it("do not deliver to the server's own network in production", async () => {
    production();
    expect(await deliver(base, "x")).toBe(false);
    expect(hits).toHaveLength(0);
  });
});

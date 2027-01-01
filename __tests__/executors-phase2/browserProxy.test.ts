import http from "http";
import net, { AddressInfo } from "net";
import dns from "dns/promises";
import { startBrowserProxy } from "@/lib/workflow/browserProxy";

jest.mock("dns/promises", () => ({ lookup: jest.fn() }));

const env = process.env as Record<string, string | undefined>;
const original = env.NODE_ENV;
let hits = 0;
const target = http.createServer((_, res) => { hits++; res.end("secret"); });
target.on("upgrade", (_, socket) => { hits++; socket.destroy(); });
let port: number;
let proxy: Awaited<ReturnType<typeof startBrowserProxy>>;

beforeAll(async () => {
  env.NODE_ENV = "production";
  await new Promise<void>((resolve) => target.listen(0, "127.0.0.1", resolve));
  port = (target.address() as AddressInfo).port;
  proxy = await startBrowserProxy();
  // Every name answers with loopback, as a rebinding DNS server would
  (dns.lookup as unknown as jest.Mock).mockImplementation(async () => [{ address: "127.0.0.1", family: 4 }]);
});
afterAll(() => {
  env.NODE_ENV = original;
  proxy.close();
  target.close();
});

// Sends raw text to the proxy and returns what comes back before it hangs up
const send = (text: string) =>
  new Promise<string>((resolve) => {
    let reply = "";
    const socket = net.connect(Number(new URL(proxy.url).port), "127.0.0.1", () => socket.write(text));
    socket.on("data", (data) => (reply += data));
    socket.on("error", () => {});
    socket.on("close", () => resolve(reply));
  });

it.each(["127.0.0.1", "localhost", "rebind.test", "[::1]", "169.254.169.254", "[::ffff:127.0.0.1]"])(
  "never connects to %s",
  async (host) => {
    expect(await send(`CONNECT ${host}:${port} HTTP/1.1\r\nHost: ${host}\r\n\r\n`)).toBe("");
    expect(await send(`GET http://${host}:${port}/ HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`)).toBe("");
    expect(hits).toBe(0);
  }
);

it("drops malformed targets", async () => {
  expect(await send("GET /path HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n")).toBe("");
  expect(await send("CONNECT :::: HTTP/1.1\r\nHost: x\r\n\r\n")).toBe("");
});

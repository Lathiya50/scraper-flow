import "server-only";
import * as http from "http";
import * as net from "net";
import { CONNECT_ATTEMPT_MS, guardedLookup } from "./safeHttp";
import { isPrivateAddress } from "./urlGuard";

// Chromium resolves names itself after pageGuard has checked them, and request
// interception does not see WebSockets. With all its traffic going through this
// proxy, the address that was checked is the address connected to.
export async function startBrowserProxy(): Promise<{
  url: string;
  close: () => void;
}> {
  const sockets = new Set<net.Socket>();
  const track = (socket: net.Socket) => {
    sockets.add(socket);
    socket.on("error", () => socket.destroy());
    socket.on("close", () => sockets.delete(socket));
  };

  // Plain http:// pages
  const server = http.createServer((req, res) => {
    const target = parseTarget(req.url ?? "");
    if (!target || target.protocol !== "http:") {
      res.destroy();
      return;
    }
    const headers = { ...req.headers };
    delete headers["proxy-connection"];
    const upstream = http.request(
      {
        host: target.host,
        port: target.port || 80,
        method: req.method,
        path: target.path,
        headers,
        lookup: guardedLookup,
        autoSelectFamilyAttemptTimeout: CONNECT_ATTEMPT_MS,
        agent: false,
      } as http.RequestOptions,
      (reply) => {
        res.writeHead(reply.statusCode ?? 502, reply.statusMessage, reply.headers);
        reply.on("error", () => res.destroy());
        reply.pipe(res);
      }
    );
    // Dropped, not answered: an error page would look like the site's own page
    upstream.on("error", () => res.destroy());
    res.on("close", () => upstream.destroy());
    req.pipe(upstream);
  });

  // https:// pages and all WebSockets
  server.on("connect", (req, client: net.Socket, head: Buffer) => {
    const target = parseTarget(`http://${req.url}`);
    if (!target) {
      client.destroy();
      return;
    }
    const upstream = net.connect({
      host: target.host,
      port: Number(target.port || 80),
      lookup: guardedLookup,
      autoSelectFamilyAttemptTimeout: CONNECT_ATTEMPT_MS,
    });
    track(upstream);
    upstream.on("connect", () => {
      client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
      if (head.length > 0) upstream.write(head);
      upstream.pipe(client);
      client.pipe(upstream);
    });
    upstream.on("close", () => client.destroy());
    client.on("close", () => upstream.destroy());
  });

  server.on("connection", track);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address() as net.AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => {
      server.close();
      sockets.forEach((socket) => socket.destroy());
    },
  };
}

function parseTarget(rawUrl: string) {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  // An IP address never goes through the lookup: check it here
  if (net.isIP(host) && isPrivateAddress(host)) return null;
  return {
    protocol: url.protocol,
    host,
    port: url.port,
    path: url.pathname + url.search,
  };
}

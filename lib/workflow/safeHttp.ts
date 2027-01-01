import * as http from "http";
import * as https from "https";
import { isIP, type LookupFunction } from "net";
import { Readable } from "stream";
import * as zlib from "zlib";
import {
  getUrlError,
  isGuardActive,
  isPrivateAddress,
  pickConnectAddress,
  resolvePublicHost,
} from "./urlGuard";
import { lookup as dnsLookup } from "dns";

// fetch() would resolve the hostname again after getUrlError() checked it (DNS
// rebinding); resolving at connect time means the checked address is the one used.
export const guardedLookup: LookupFunction = (hostname, options, callback) => {
  if (!isGuardActive()) {
    dnsLookup(hostname, options, callback as any);
    return;
  }
  resolvePublicHost(hostname).then(
    (result) => {
      if ("error" in result) {
        const err: NodeJS.ErrnoException = new Error(result.error);
        err.code = "EADDRNOTAVAIL";
        (callback as any)(err, options.all ? [] : "", 4);
        return;
      }
      const wanted = options.family === 6 ? 6 : options.family === 4 ? 4 : 0;
      const list = wanted
        ? result.addresses.filter((a) => a.family === wanted)
        : result.addresses;
      if (list.length === 0) {
        const err: NodeJS.ErrnoException = new Error(
          `No IPv${wanted} address for ${hostname}`
        );
        err.code = "ENOTFOUND";
        (callback as any)(err, options.all ? [] : "", 4);
        return;
      }
      // IPv4 first: many hosts (Vercel) have no IPv6 egress
      if (options.all) {
        (callback as any)(null, [...list].sort((a, b) => a.family - b.family));
      } else {
        // A single address: prefer IPv4 (many hosts have no IPv6 egress)
        const picked = pickConnectAddress(list);
        callback(null, picked.address, picked.family);
      }
    },
    (err) => (callback as any)(err, options.all ? [] : "", 4)
  );
};

// Node gives each address 250 ms before it tries the next: too short for a far
// server, and the next one may be an IPv6 address this host cannot reach
export const CONNECT_ATTEMPT_MS = 3000;

const httpAgent = new http.Agent({ keepAlive: false, lookup: guardedLookup } as any);
const httpsAgent = new https.Agent({ keepAlive: false, lookup: guardedLookup } as any);

export type SafeFetchInit = {
  method?: string;
  headers?: Record<string, string>;
  body?: string | Buffer;
  signal?: AbortSignal;
};

// Minimal fetch() for user-supplied URLs: never follows redirects (callers check
// each hop) and refuses private addresses at connect time via guardedLookup.
export async function safeFetch(rawUrl: string, init: SafeFetchInit = {}): Promise<Response> {
  const url = new URL(rawUrl);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`Only http and https URLs are allowed (got ${url.protocol})`);
  }
  // An IP literal never goes through `lookup`: check it here
  const literal = url.hostname.replace(/^\[|\]$/g, "");
  if (isGuardActive() && isIP(literal) && isPrivateAddress(literal)) {
    throw new Error(`URL points to a private or local address: ${literal}`);
  }

  const isHttps = url.protocol === "https:";
  const headers: Record<string, string> = {
    "accept-encoding": "gzip, deflate, br",
    ...Object.fromEntries(
      Object.entries(init.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v])
    ),
  };
  if (init.body !== undefined && headers["content-length"] === undefined) {
    headers["content-length"] = String(Buffer.byteLength(init.body));
  }

  return new Promise<Response>((resolve, reject) => {
    const req = (isHttps ? https : http).request(
      url,
      {
        method: init.method ?? "GET",
        headers,
        agent: isHttps ? httpsAgent : httpAgent,
        lookup: guardedLookup,
        autoSelectFamilyAttemptTimeout: CONNECT_ATTEMPT_MS,
        signal: init.signal,
      } as https.RequestOptions,
      (res) => {
        const status = res.statusCode ?? 0;
        const responseHeaders = new Headers();
        for (const [key, value] of Object.entries(res.headers)) {
          if (value === undefined) continue;
          for (const v of Array.isArray(value) ? value : [value]) {
            responseHeaders.append(key, v);
          }
        }
        let stream: Readable = res;
        const encoding = String(res.headers["content-encoding"] ?? "").toLowerCase();
        if (encoding === "gzip" || encoding === "x-gzip") {
          stream = res.pipe(zlib.createGunzip());
        } else if (encoding === "deflate") {
          stream = res.pipe(zlib.createInflate());
        } else if (encoding === "br") {
          stream = res.pipe(zlib.createBrotliDecompress());
        }
        if (stream !== res) {
          res.on("error", (e) => stream.destroy(e));
          // Cancelling the body must also close the connection
          stream.on("close", () => res.destroy());
          responseHeaders.delete("content-encoding");
          responseHeaders.delete("content-length");
        }
        const noBody =
          status === 204 || status === 205 || status === 304 || init.method === "HEAD";
        if (noBody) res.resume();
        // Response() only accepts 200-599
        const safeStatus = status >= 200 && status <= 599 ? status : 502;
        resolve(
          new Response(
            noBody ? null : (Readable.toWeb(stream) as unknown as ReadableStream),
            {
              status: safeStatus,
              statusText: res.statusMessage ?? "",
              headers: responseHeaders,
            }
          )
        );
      }
    );
    req.on("error", reject);
    if (init.body !== undefined) req.write(init.body);
    req.end();
  });
}

// Reads at most maxBytes of a response body, counted after decompression, so
// a huge (or highly compressed) reply cannot exhaust the server's memory.
// `truncated` is true when there was more; the rest is not downloaded.
export async function readBodyLimited(
  response: Response,
  maxBytes: number
): Promise<{ body: Buffer; truncated: boolean }> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    if (size + value.byteLength > maxBytes) {
      chunks.push(value.subarray(0, maxBytes - size));
      await reader.cancel().catch(() => {});
      return { body: Buffer.concat(chunks), truncated: true };
    }
    chunks.push(value);
    size += value.byteLength;
  }
  return { body: Buffer.concat(chunks), truncated: false };
}

// safeFetch that follows up to `maxRedirects` redirects by hand, checking each
// hop's URL with getUrlError() like the first one (safeFetch then checks the
// address it connects to). Same method rules as fetch(): 307/308 keep method
// and body; 301/302 turn POST into GET and 303 turns anything but HEAD into
// GET, dropping the body. Throws on a refused hop or too many redirects.
export async function safeFetchFollowRedirects(
  rawUrl: string,
  init: SafeFetchInit = {},
  maxRedirects = 5
): Promise<Response> {
  let currentUrl = rawUrl;
  let currentInit: SafeFetchInit = { ...init };
  for (let hop = 0; ; hop++) {
    const response = await safeFetch(currentUrl, currentInit);
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || !location) {
      return response;
    }
    // Not handing this hop's body on: release it
    await response.body?.cancel().catch(() => {});
    if (hop >= maxRedirects) {
      throw new Error(`Too many redirects (more than ${maxRedirects})`);
    }
    const nextUrl = new URL(location, currentUrl).href;
    const redirectError = await getUrlError(nextUrl);
    if (redirectError) {
      throw new Error(`Redirect refused: ${redirectError}`);
    }
    const method = (currentInit.method ?? "GET").toUpperCase();
    const toGet =
      ((response.status === 301 || response.status === 302) && method === "POST") ||
      (response.status === 303 && method !== "GET" && method !== "HEAD");
    let headers = currentInit.headers;
    if (toGet && headers) {
      // The body is dropped, so are the headers that describe it
      headers = Object.fromEntries(
        Object.entries(headers).filter(
          ([k]) =>
            !["content-type", "content-length", "content-encoding", "content-language", "content-location"].includes(
              k.toLowerCase()
            )
        )
      );
    }
    if (headers && new URL(nextUrl).origin !== new URL(currentUrl).origin) {
      // As fetch() does: credentials are not sent on to another origin
      headers = Object.fromEntries(
        Object.entries(headers).filter(([k]) => k.toLowerCase() !== "authorization")
      );
    }
    currentInit = {
      ...currentInit,
      headers,
      ...(toGet ? { method: "GET", body: undefined } : {}),
    };
    currentUrl = nextUrl;
  }
}

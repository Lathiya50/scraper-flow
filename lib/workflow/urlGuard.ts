import { lookup } from "dns/promises";
import { BlockList, isIP } from "net";

// Workflow URLs are user input opened by the server: only web URLs are allowed
// (file:, data: etc. could read server files). In production, local/private
// addresses and cloud metadata are refused too; development allows them.
export function isGuardActive(): boolean {
  return process.env.NODE_ENV === "production";
}

// People type "example.com" without a scheme: open it as https. Anything else
// (file:, data:, plain text) is returned as it is, for getUrlError() to judge.
export function withHttps(rawUrl: string): string {
  const url = rawUrl.trim();
  return /^[\w-]+(\.[\w-]+)+(:\d+)?([/?#]|$)/.test(url) ? `https://${url}` : url;
}

// Per-hostname results, used when a browser page checks every request it
// makes (dozens of subresources per page): avoids one DNS lookup per request.
const HOST_CACHE_TTL_MS = 30_000;
const HOST_CACHE_MAX = 500;
const hostCache = new Map<string, { error: string | null; expires: number }>();

export async function getUrlError(
  rawUrl: string,
  options: { cacheHost?: boolean } = {}
): Promise<string | null> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return `Invalid URL: ${rawUrl}`;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return `Only http and https URLs are allowed (got ${url.protocol})`;
  }
  if (!isGuardActive()) return null;

  const host = stripBrackets(url.hostname);
  if (!options.cacheHost) return getHostError(host);

  const now = Date.now();
  const cached = hostCache.get(host);
  if (cached && cached.expires > now) return cached.error;
  const error = await getHostError(host);
  if (hostCache.size >= HOST_CACHE_MAX) hostCache.clear();
  hostCache.set(host, { error, expires: now + HOST_CACHE_TTL_MS });
  return error;
}

// Resolves a hostname (or IP literal) and returns its addresses, or an error
// if it cannot be resolved or any address is private/local. Does not look at
// isGuardActive(): callers decide.
export async function resolvePublicHost(
  rawHost: string
): Promise<{ addresses: { address: string; family: number }[] } | { error: string }> {
  const host = stripBrackets(rawHost);
  let addresses: { address: string; family: number }[];
  const ipVersion = isIP(host);
  if (ipVersion) {
    addresses = [{ address: host, family: ipVersion }];
  } else {
    try {
      addresses = await lookup(host, { all: true, verbatim: true });
    } catch {
      return { error: `Could not resolve host: ${host}` };
    }
  }
  if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address))) {
    return { error: `URL points to a private or local address: ${host}` };
  }
  return { addresses };
}

// Picks the address to connect to from a resolvePublicHost() result: IPv4
// first, since many hosts (Vercel/Lambda) have no IPv6 egress and an IPv6
// address would fail with ENETUNREACH; IPv6 only when there is no IPv4.
export function pickConnectAddress(addresses: { address: string; family: number }[]): {
  address: string;
  family: number;
} {
  return addresses.find((a) => a.family === 4) ?? addresses[0];
}

async function getHostError(host: string): Promise<string | null> {
  const result = await resolvePublicHost(host);
  return "error" in result ? result.error : null;
}

function stripBrackets(host: string): string {
  return host.replace(/^\[|\]$/g, "");
}

// Ranges that must never be reached from the server: loopback, private,
// link-local (cloud metadata), CGNAT, "this network", multicast, reserved,
// documentation/benchmark ranges.
const blockedV4 = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved + broadcast
] as const) {
  blockedV4.addSubnet(net, prefix, "ipv4");
}

const blockedV6 = new BlockList();
for (const [net, prefix] of [
  ["::", 128], // unspecified
  ["::1", 128], // loopback
  ["64:ff9b:1::", 48], // local-use NAT64
  ["100::", 64], // discard-only
  ["2001::", 32], // Teredo (embeds an obfuscated IPv4)
  ["2001:db8::", 32], // documentation
  ["fc00::", 7], // unique local
  ["fe80::", 10], // link-local
  ["fec0::", 10], // site-local (deprecated)
  ["ff00::", 8], // multicast
] as const) {
  blockedV6.addSubnet(net, prefix, "ipv6");
}

export function isPrivateAddress(address: string): boolean {
  const host = stripBrackets(address).replace(/%.*$/, ""); // drop zone id
  const version = isIP(host);
  if (version === 4) return blockedV4.check(host, "ipv4");
  if (version !== 6) return true; // not an IP: refuse rather than guess

  const bytes = parseIPv6(host);
  if (!bytes) return true;
  if (blockedV6.check(host, "ipv6")) return true;

  // Forms that embed an IPv4 address the packet may end up at: check it too
  const embedded = embeddedIPv4(bytes);
  if (embedded && blockedV4.check(embedded, "ipv4")) return true;
  return false;
}

function embeddedIPv4(b: number[]): string | null {
  const v4 = (o: number) => `${b[o]}.${b[o + 1]}.${b[o + 2]}.${b[o + 3]}`;
  const zero = (from: number, to: number) => b.slice(from, to).every((x) => x === 0);
  // ::ffff:a.b.c.d (IPv4-mapped)
  if (zero(0, 10) && b[10] === 0xff && b[11] === 0xff) return v4(12);
  // ::ffff:0:a.b.c.d (IPv4-translated, RFC 2765)
  if (zero(0, 8) && b[8] === 0xff && b[9] === 0xff && zero(10, 12)) return v4(12);
  // ::a.b.c.d (IPv4-compatible, deprecated; also covers :: and ::1)
  if (zero(0, 12)) return v4(12);
  // 64:ff9b::a.b.c.d (NAT64 well-known prefix)
  if (b[0] === 0x00 && b[1] === 0x64 && b[2] === 0xff && b[3] === 0x9b && zero(4, 12))
    return v4(12);
  // 2002:a.b.c.d::/48 (6to4)
  if (b[0] === 0x20 && b[1] === 0x02) return v4(2);
  return null;
}

function parseIPv6(address: string): number[] | null {
  let text = address.toLowerCase();
  // Trailing dotted IPv4 (e.g. ::ffff:127.0.0.1) -> two hex groups
  const dotted = text.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/);
  if (dotted) {
    if (isIP(dotted[2]) !== 4) return null;
    const [a, b, c, d] = dotted[2].split(".").map(Number);
    text = `${dotted[1]}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - tail.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  const groups = [...head, ...Array(halves.length === 2 ? missing : 0).fill("0"), ...tail];
  const bytes: number[] = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    const n = parseInt(g, 16);
    bytes.push(n >> 8, n & 255);
  }
  return bytes;
}

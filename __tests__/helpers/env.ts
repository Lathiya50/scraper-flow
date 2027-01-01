import net from "net";

// Fake values only. Anything that slips past a mock must fail, not reach a real
// service: the database host does not exist and only loopback can be dialled.
Object.assign(process.env, {
  DATABASE_URL: "postgresql://test:test@db.invalid:5432/test",
  STRIPE_SECRET_KEY: "sk_test_fake",
  STRIPE_WEBHOOK_SECRET: "whsec_fake",
  STRIPE_SMALL_PACK_PRICE_ID: "price_small",
  STRIPE_MEDIUM_PACK_PRICE_ID: "price_medium",
  STRIPE_LARGE_PACK_PRICE_ID: "price_large",
  API_SECRET: "test-api-secret",
  ENCRYPTION_SECRET: "ab".repeat(32),
  NEXT_PUBLIC_APP_URL: "https://app.test",
});

const LOOPBACK = ["127.0.0.1", "localhost", "::1"];
const refuse = (host: unknown) => new Error(`Test tried to reach the network: ${host}`);
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (this: net.Socket, ...args: any[]) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  const host = typeof first === "object" ? first.host : args[1];
  if (!LOOPBACK.includes(host)) {
    // A custom lookup may run (the app's own address check is under test), but
    // what it returns must be loopback too
    const lookup = first?.lookup;
    if (!lookup) throw refuse(host);
    first.lookup = (name: string, options: any, done: any) =>
      lookup(name, options, (error: any, address: any, family: any) => {
        const list = Array.isArray(address) ? address.map((a) => a.address) : [address];
        if (!error && !list.every((a) => LOOPBACK.includes(a))) done(refuse(name), address, family);
        else done(error, address, family);
      });
  }
  return (connect as any).apply(this, args);
} as any;

import crypto from "crypto";
import { prisma } from "./helpers/mocks";
import { symmetricDecrypt, symmetricEncrypt } from "@/lib/encryption";
import { getCredentialValue } from "@/lib/credential/getCredentialValue";

jest.mock("@/lib/prisma", () => require("./helpers/mocks").prismaModule);

const useKey = (key: string | undefined) => jest.replaceProperty(process, "env", { ...process.env, ENCRYPTION_SECRET: key });
afterEach(() => { jest.restoreAllMocks(); });

const store = (type: string, data: unknown) => {
  prisma.reset();
  prisma.db.credential.push({ id: "c", userId: "alice", name: "n", type, description: null, value: symmetricEncrypt(JSON.stringify(data)) });
  return prisma.db.credential[0];
};

it.each(["", "sk-abc", "pässwörd 🔑 : with : colons", "x".repeat(5000)])("round trips %#", (text) => {
  expect(symmetricDecrypt(symmetricEncrypt(text))).toBe(text);
});

it("never produces the same text twice for one secret", () => {
  expect(symmetricEncrypt("same")).not.toBe(symmetricEncrypt("same"));
});

it.each([undefined, "", "abcd"])("refuses to encrypt with key %p", (key) => {
  useKey(key);
  expect(() => symmetricEncrypt("x")).toThrow();
});

it("does not hand out a credential saved with another key", async () => {
  // One wrong key can by chance produce valid padding; a set of them cannot
  // all produce a valid credential
  store("api_key", { apiKey: "sk-secret" });
  for (let i = 0; i < 20; i++) {
    const env = useKey(i.toString(16).padStart(2, "0").repeat(32));
    await expect(getCredentialValue("c", "alice")).rejects.toThrow();
    env.restore();
  }
});

it.each(["", "nonsense", "00:11", "zz:zz"])("rejects the corrupt value %p", (value) => {
  expect(() => symmetricDecrypt(value)).toThrow();
});

it("detects a stored value that was altered", () => {
  const parts = symmetricEncrypt('{"apiKey":"sk-secret"}').split(":");
  for (let i = 1; i < parts.length; i++) {
    const bytes = Buffer.from(parts[i], "hex");
    bytes[11] ^= 1; // one flipped bit
    const altered = [...parts.slice(0, i), bytes.toString("hex"), ...parts.slice(i + 1)].join(":");
    expect(() => symmetricDecrypt(altered)).toThrow();
  }
  // A short tag is easier to forge
  expect(() => symmetricDecrypt([parts[0], parts[1], parts[2].slice(0, 8), parts[3]].join(":"))).toThrow();
});

describe("values saved by the previous version", () => {
  // Exactly what the old symmetricEncrypt did
  const legacyEncrypt = (data: string) => {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.from(process.env.ENCRYPTION_SECRET!, "hex"), iv);
    return `${iv.toString("hex")}:${Buffer.concat([cipher.update(data), cipher.final()]).toString("hex")}`;
  };
  it.each(["", "pässwörd 🔑 : colons", "x".repeat(5000)])("still decrypt %#", (text) => {
    expect(symmetricDecrypt(legacyEncrypt(text))).toBe(text);
  });
  it("still work as a credential", async () => {
    store("api_key", {}).value = legacyEncrypt('{"apiKey":"sk-old"}');
    expect(JSON.parse(await getCredentialValue("c", "alice")).apiKey).toBe("sk-old");
  });
});

describe("credential formats used by the steps", () => {
  it("API key", async () => {
    store("api_key", { apiKey: "sk-1", baseUrl: "https://ai.test" });
    expect(JSON.parse(await getCredentialValue("c", "alice"))).toMatchObject({ apiKey: "sk-1", baseUrl: "https://ai.test" });
  });
  it("Gmail", async () => {
    store("smtp_email", { email: "me@gmail.com", password: "app-pass" });
    expect(JSON.parse(await getCredentialValue("c", "alice"))).toMatchObject({ host: "smtp.gmail.com", port: 465, user: "me@gmail.com", pass: "app-pass" });
  });
  it("is refused to anyone but its owner", async () => {
    store("custom", { value: "v" });
    await expect(getCredentialValue("c", "bob")).rejects.toThrow("not found");
  });
});

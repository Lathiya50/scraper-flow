import crypto from "crypto";
import "server-only";

// Values are "v2:<iv>:<tag>:<data>", hex, AES-256-GCM: a changed value is
// refused instead of decrypting to something else. Values saved before v2 are
// "<iv>:<data>", AES-256-CBC, and stay readable.
const VERSION = "v2";
const IV_BYTES = 12;
const TAG_BYTES = 16;

function getKey() {
  // 64 random characters, using only 0-9 and a-f
  const key = process.env.ENCRYPTION_SECRET;
  if (!key) {
    throw new Error("encryption key is not set");
  }
  return Buffer.from(key, "hex");
}

export function symmetricEncrypt(data: string) {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(data, "utf8"), cipher.final()]);
  return [
    VERSION,
    iv.toString("hex"),
    cipher.getAuthTag().toString("hex"),
    encrypted.toString("hex"),
  ].join(":");
}

export const symmetricDecrypt = (encrypted: string) => {
  const key = getKey();
  const parts = encrypted.split(":");
  if (parts[0] !== VERSION) return decryptLegacy(parts, key);

  if (parts.length !== 4) throw new Error("Stored value is damaged");
  const [iv, tag, data] = parts.slice(1).map((part) => Buffer.from(part, "hex"));
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv, {
    authTagLength: TAG_BYTES,
  });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString();
};

function decryptLegacy([iv, data = ""]: string[], key: Buffer) {
  const decipher = crypto.createDecipheriv(
    "aes-256-cbc",
    key,
    Buffer.from(iv, "hex")
  );
  return Buffer.concat([
    decipher.update(Buffer.from(data, "hex")),
    decipher.final(),
  ]).toString();
}

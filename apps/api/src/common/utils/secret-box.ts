import * as crypto from "crypto";

/**
 * Encryption for secrets we must be able to use again later (third-party API keys), as opposed
 * to passwords, which are hashed. AES-256-GCM with:
 *
 * - a key derived once from ENCRYPTION_KEY (scrypt), never the dev fallback in production:
 *   `assertSecretStorageReady()` refuses to store secrets until a real key is configured;
 * - a "context" bound in as additional authenticated data (e.g. `ai-key:<orgId>:openai`), so a
 *   ciphertext copied to another org's row, or another provider's, fails to decrypt;
 * - a version prefix (`v1.`), so the format or key can be rotated later.
 *
 * Plaintext never leaves this module except as the return value of `openSecret`.
 */

const DEV_FALLBACK = "dev-fallback-encryption-key-change-in-production";
const SALT = "loomwork-secret-box-v1";
let cachedKey: { secret: string; key: Buffer } | null = null;

function secret(): string {
  return process.env.ENCRYPTION_KEY?.trim() || DEV_FALLBACK;
}

function key(): Buffer {
  const s = secret();
  if (!cachedKey || cachedKey.secret !== s) {
    cachedKey = { secret: s, key: crypto.scryptSync(s, SALT, 32) };
  }
  return cachedKey.key;
}

export class SecretStorageNotConfiguredError extends Error {
  constructor() {
    super("Secret storage needs ENCRYPTION_KEY (at least 32 characters) set on the API server.");
  }
}

/** Throws unless secrets can be stored safely. In development the fallback key is allowed. */
export function assertSecretStorageReady(): void {
  const s = process.env.ENCRYPTION_KEY?.trim() ?? "";
  if (process.env.NODE_ENV === "production" && (s.length < 32 || s === DEV_FALLBACK)) {
    throw new SecretStorageNotConfiguredError();
  }
}

export function sealSecret(plaintext: string, context: string): string {
  assertSecretStorageReady();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(context, "utf8"));
  const body = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${body.toString("base64url")}`;
}

/** Decrypts; throws if the value was tampered with, moved to another context, or the key changed. */
export function openSecret(sealed: string, context: string): string {
  const [version, iv, tag, body] = sealed.split(".");
  if (version !== "v1" || !iv || !tag || !body) throw new Error("Unrecognised secret format");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
  decipher.setAAD(Buffer.from(context, "utf8"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(body, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

/** "sk-…abcd": enough to recognise a key, useless to anyone else. */
export function secretHint(plaintext: string): string {
  const t = plaintext.trim();
  return t.length <= 8 ? "••••" : `••••${t.slice(-4)}`;
}

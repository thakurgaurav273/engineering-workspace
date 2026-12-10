import {
  assertSecretStorageReady,
  openSecret,
  sealSecret,
  secretHint,
  SecretStorageNotConfiguredError,
} from "./secret-box";

describe("secret-box", () => {
  const OLD = process.env;
  afterEach(() => (process.env = OLD));

  it("round-trips, and never stores the plaintext", () => {
    const sealed = sealSecret("sk-live-abcdef1234567890", "ai-key:org1:openai");
    expect(sealed).toMatch(/^v1\./);
    expect(sealed).not.toContain("abcdef1234567890");
    expect(openSecret(sealed, "ai-key:org1:openai")).toBe("sk-live-abcdef1234567890");
  });

  it("uses a fresh IV each time", () => {
    expect(sealSecret("same", "c")).not.toBe(sealSecret("same", "c"));
  });

  it("refuses a ciphertext moved to another org or provider", () => {
    const sealed = sealSecret("sk-live-abcdef1234567890", "ai-key:org1:openai");
    expect(() => openSecret(sealed, "ai-key:org2:openai")).toThrow();
    expect(() => openSecret(sealed, "ai-key:org1:groq")).toThrow();
  });

  it("detects tampering", () => {
    const sealed = sealSecret("sk-live-abcdef1234567890", "c");
    const parts = sealed.split(".");
    parts[3] = parts[3].slice(0, -2) + (parts[3].endsWith("A") ? "BB" : "AA");
    expect(() => openSecret(parts.join("."), "c")).toThrow();
  });

  it("can't be read after ENCRYPTION_KEY changes", () => {
    process.env = { ...OLD, ENCRYPTION_KEY: "first-key-that-is-long-enough-for-prod-123" };
    const sealed = sealSecret("secret-value-123456789", "c");
    process.env = { ...OLD, ENCRYPTION_KEY: "other-key-that-is-long-enough-for-prod-456" };
    expect(() => openSecret(sealed, "c")).toThrow();
  });

  it("refuses to store secrets in production without a strong ENCRYPTION_KEY", () => {
    process.env = { ...OLD, NODE_ENV: "production", ENCRYPTION_KEY: "" };
    expect(() => assertSecretStorageReady()).toThrow(SecretStorageNotConfiguredError);
    expect(() => sealSecret("x".repeat(30), "c")).toThrow(SecretStorageNotConfiguredError);
    process.env = { ...OLD, NODE_ENV: "production", ENCRYPTION_KEY: "short" };
    expect(() => assertSecretStorageReady()).toThrow(SecretStorageNotConfiguredError);
    process.env = {
      ...OLD,
      NODE_ENV: "production",
      ENCRYPTION_KEY: "a-strong-production-key-of-32-chars-plus",
    };
    expect(() => assertSecretStorageReady()).not.toThrow();
  });

  it("hints with the last 4 characters only", () => {
    expect(secretHint("sk-live-abcdef1234567890")).toBe("••••7890");
    expect(secretHint("short")).toBe("••••");
  });
});

import { AiProviderError, chat, suggestModel, verifyAndListModels } from "./ai-providers";

const KEY = "sk-test-SECRET-1234567890abcdef";

function fetchSeq(...responses: { status?: number; body?: unknown }[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  global.fetch = jest.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const r = responses[Math.min(calls.length - 1, responses.length - 1)];
    const status = r.status ?? 200;
    return {
      ok: status < 400,
      status,
      json: async () => r.body ?? {},
      text: async () => JSON.stringify(r.body ?? {}),
    } as Response;
  }) as never;
  return calls;
}

describe("ai-providers", () => {
  const realFetch = global.fetch;
  afterEach(() => (global.fetch = realFetch));

  it("lists chat models (drops embeddings, speech, images) with the key in a header", async () => {
    const calls = fetchSeq({
      body: {
        data: [
          { id: "gpt-x-mini" },
          { id: "text-embedding-3" },
          { id: "whisper-1" },
          { id: "gpt-x" },
        ],
      },
    });
    await expect(verifyAndListModels("openai", KEY)).resolves.toEqual(["gpt-x-mini", "gpt-x"]);
    expect(calls[0].url).toBe("https://api.openai.com/v1/models");
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe(`Bearer ${KEY}`);
    expect(calls[0].url).not.toContain(KEY);
    expect(calls[0].init.redirect).toBe("error");
  });

  it("only ever calls the providers' official hosts", async () => {
    const hosts = new Set<string>();
    for (const p of [
      "openai",
      "anthropic",
      "gemini",
      "groq",
      "openrouter",
      "mistral",
      "huggingface",
    ] as const) {
      const calls = fetchSeq({
        body: {
          data: [{ id: "m" }],
          choices: [{ message: { content: "OK" } }],
          content: [{ type: "text", text: "OK" }],
        },
      });
      await verifyAndListModels(p, KEY);
      await chat(p, KEY, "m", { system: "s", user: "u", maxTokens: 10 });
      calls.forEach((c) => hosts.add(new URL(c.url).host));
    }
    expect([...hosts].sort()).toEqual([
      "api.anthropic.com",
      "api.groq.com",
      "api.mistral.ai",
      "api.openai.com",
      "generativelanguage.googleapis.com",
      "huggingface.co",
      "openrouter.ai",
      "router.huggingface.co",
    ]);
  });

  it("checks an OpenRouter key itself (its model list is public)", async () => {
    const calls = fetchSeq({ status: 401 });
    await expect(verifyAndListModels("openrouter", KEY)).rejects.toMatchObject({
      kind: "invalid_key",
    });
    expect(calls[0].url).toBe("https://openrouter.ai/api/v1/key");
  });

  it("never passes the provider's error text on (it can echo the key)", async () => {
    fetchSeq({ status: 401, body: { error: { message: `Incorrect API key provided: ${KEY}` } } });
    const err = await verifyAndListModels("openai", KEY).catch((e) => e);
    expect(err).toBeInstanceOf(AiProviderError);
    expect(err.kind).toBe("invalid_key");
    expect(String(err.message)).not.toContain("SECRET");
  });

  it("maps quota and model errors", async () => {
    fetchSeq({ status: 429 });
    await expect(
      chat("groq", KEY, "m", { system: "s", user: "u", maxTokens: 5 }),
    ).rejects.toMatchObject({ kind: "rate_limited" });
    fetchSeq({ status: 404 });
    await expect(
      chat("groq", KEY, "m", { system: "s", user: "u", maxTokens: 5 }),
    ).rejects.toMatchObject({ kind: "bad_model" });
    global.fetch = jest.fn(async () => {
      throw new Error("timeout");
    }) as never;
    await expect(
      chat("groq", KEY, "m", { system: "s", user: "u", maxTokens: 5 }),
    ).rejects.toMatchObject({ kind: "unavailable" });
  });

  it("speaks Anthropic's own API", async () => {
    const calls = fetchSeq({ body: { content: [{ type: "text", text: "OK" }] } });
    await expect(
      chat("anthropic", KEY, "claude-x", { system: "sys", user: "hi", maxTokens: 20 }),
    ).resolves.toBe("OK");
    expect(calls[0].url).toBe("https://api.anthropic.com/v1/messages");
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers["x-api-key"]).toBe(KEY);
    expect(JSON.parse(String(calls[0].init.body))).toMatchObject({ system: "sys", max_tokens: 20 });
  });

  it("suggests a sensible default model", () => {
    expect(
      suggestModel("openai", ["gpt-5.4", "gpt-5.4-mini", "gpt-5.4-mini-2026-03-01", "gpt-4o-mini"]),
    ).toBe("gpt-5.4-mini");
    expect(
      suggestModel("anthropic", ["claude-opus-5", "claude-haiku-5-5", "claude-sonnet-5"]),
    ).toBe("claude-haiku-5-5");
    expect(
      suggestModel("gemini", ["gemini-3.6-pro", "gemini-3.6-flash-lite", "gemini-3.6-flash"]),
    ).toBe("gemini-3.6-flash");
    expect(suggestModel("openrouter", ["openrouter/free", "x/y:free"])).toBe("openrouter/free");
  });
});

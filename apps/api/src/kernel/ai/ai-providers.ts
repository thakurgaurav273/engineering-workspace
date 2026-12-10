/**
 * The AI providers an organization can bring its own key for. Every URL is fixed here: keys are
 * only ever sent to the provider's official API, never to an address a user typed (so a stored
 * key can't be redirected to a look-alike server, and nobody can make our server call internal
 * addresses).
 *
 * Errors never include the provider's response text: some providers echo part of the key back
 * ("Incorrect API key provided: sk-ab…yz"). Callers get a plain reason derived from the status.
 */

export type AiProviderId =
  "openai" | "anthropic" | "gemini" | "groq" | "openrouter" | "mistral" | "huggingface";

export interface AiProviderInfo {
  id: AiProviderId;
  name: string;
  /** Short note on the free allowance, or null for paid-only. Shown in Settings -> AI. */
  freeTier: string | null;
  /** Where to create a key. */
  keyUrl: string;
  /** Typical key prefix, shown as a placeholder only (not enforced: formats change). */
  keyPrefix: string;
}

export const AI_PROVIDERS: AiProviderInfo[] = [
  {
    id: "gemini",
    name: "Google Gemini",
    freeTier: "Free tier with daily limits, no card needed",
    keyUrl: "https://aistudio.google.com/apikey",
    keyPrefix: "AIza…",
  },
  {
    id: "groq",
    name: "Groq",
    freeTier: "Free tier with per-minute and daily limits, no card needed",
    keyUrl: "https://console.groq.com/keys",
    keyPrefix: "gsk_…",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    freeTier: "Free models with daily limits; one key for many paid models too",
    keyUrl: "https://openrouter.ai/settings/keys",
    keyPrefix: "sk-or-…",
  },
  {
    id: "mistral",
    name: "Mistral",
    freeTier: "Free experiment plan with rate limits",
    keyUrl: "https://console.mistral.ai/api-keys",
    keyPrefix: "",
  },
  {
    id: "huggingface",
    name: "Hugging Face",
    freeTier: "Small monthly free credit",
    keyUrl: "https://huggingface.co/settings/tokens",
    keyPrefix: "hf_…",
  },
  {
    id: "openai",
    name: "OpenAI",
    freeTier: null,
    keyUrl: "https://platform.openai.com/api-keys",
    keyPrefix: "sk-…",
  },
  {
    id: "anthropic",
    name: "Anthropic (Claude)",
    freeTier: null,
    keyUrl: "https://console.anthropic.com/settings/keys",
    keyPrefix: "sk-ant-…",
  },
];

export const isAiProvider = (v: string): v is AiProviderId => AI_PROVIDERS.some((p) => p.id === v);

export type AiErrorKind = "invalid_key" | "rate_limited" | "bad_model" | "unavailable";

export class AiProviderError extends Error {
  constructor(
    readonly kind: AiErrorKind,
    readonly status?: number,
  ) {
    super(
      {
        invalid_key:
          "The provider rejected this key. Check it was copied in full and is still active.",
        rate_limited:
          "The provider says this key is out of quota or rate-limited. Free tiers have daily limits.",
        bad_model: "The provider didn't accept this model. Pick another one in Settings -> AI.",
        unavailable: "The AI provider didn't answer. Try again in a moment.",
      }[kind],
    );
  }
}

export interface ChatRequest {
  system: string;
  user: string;
  maxTokens: number;
  temperature?: number;
  timeoutMs?: number;
}

const OPENAI_COMPATIBLE: Partial<Record<AiProviderId, string>> = {
  openai: "https://api.openai.com/v1",
  gemini: "https://generativelanguage.googleapis.com/v1beta/openai",
  groq: "https://api.groq.com/openai/v1",
  openrouter: "https://openrouter.ai/api/v1",
  mistral: "https://api.mistral.ai/v1",
  huggingface: "https://router.huggingface.co/v1",
};
const ANTHROPIC = "https://api.anthropic.com/v1";

/** Models that can't do chat (embeddings, speech, images, moderation…). */
const NOT_CHAT =
  /embed|tts|whisper|audio|transcri|image|dall-e|moderation|guard|realtime|search-preview|computer-use|davinci|babbage|sora|veo|imagen|lyria|aqa|ocr|rerank/i;

/** Which listed model to suggest first, per provider. */
const PREFERRED: Record<AiProviderId, RegExp[]> = {
  openai: [/^gpt-[\d.]+-mini$/, /^gpt-[\d.o]+-mini$/, /mini/],
  anthropic: [/haiku/, /sonnet/],
  gemini: [/^gemini-[\d.]+-flash$/, /^gemini-[\d.]+-flash(?!.*(lite|live|thinking))/, /flash/],
  groq: [/^llama-3\.3-70b/, /gpt-oss-120b/, /llama/, /qwen/],
  openrouter: [/^openrouter\/free$/, /:free$/],
  mistral: [/^mistral-small-latest$/, /small/, /latest$/],
  huggingface: [/Llama-3\.\d+-8B-Instruct$/i, /Qwen.*Instruct$/i, /Instruct/i],
};

export function suggestModel(provider: AiProviderId, models: string[]): string | undefined {
  const undated = (id: string) => !/\d{4}-\d{2}-\d{2}|-\d{8}$|-\d{4}$/.test(id);
  for (const re of PREFERRED[provider]) {
    const hits = models
      .filter((m) => re.test(m))
      .sort((a, b) => Number(undated(b)) - Number(undated(a)) || b.localeCompare(a));
    if (hits.length) return hits[0];
  }
  return models[0];
}

async function call(url: string, init: RequestInit & { timeoutMs?: number }): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(init.timeoutMs ?? 10_000),
      redirect: "error",
    });
  } catch {
    throw new AiProviderError("unavailable");
  }
  if (res.status === 401 || res.status === 403)
    throw new AiProviderError("invalid_key", res.status);
  if (res.status === 402 || res.status === 429)
    throw new AiProviderError("rate_limited", res.status);
  if (res.status === 400 || res.status === 404 || res.status === 422)
    throw new AiProviderError("bad_model", res.status);
  if (!res.ok) throw new AiProviderError("unavailable", res.status);
  try {
    return await res.json();
  } catch {
    throw new AiProviderError("unavailable", res.status);
  }
}

const bearer = (key: string) => ({
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
});
const anthropicHeaders = (key: string) => ({
  "x-api-key": key,
  "anthropic-version": "2023-06-01",
  "Content-Type": "application/json",
});

/**
 * Confirms the key works and returns the chat models it can use. Costs no tokens: every check
 * is a "list" or "who am I" call.
 */
export async function verifyAndListModels(provider: AiProviderId, key: string): Promise<string[]> {
  let ids: string[] = [];
  if (provider === "anthropic") {
    const data = (await call(`${ANTHROPIC}/models?limit=100`, {
      headers: anthropicHeaders(key),
    })) as { data?: { id: string }[] };
    ids = (data.data ?? []).map((m) => m.id);
  } else if (provider === "openrouter") {
    // OpenRouter's model list is public, so check the key itself first.
    await call("https://openrouter.ai/api/v1/key", { headers: bearer(key) });
    const data = (await call("https://openrouter.ai/api/v1/models", { headers: bearer(key) })) as {
      data?: { id: string }[];
    };
    const all = (data.data ?? []).map((m) => m.id);
    ids = [
      "openrouter/free",
      ...all.filter((id) => id.endsWith(":free")),
      ...all.filter((id) => !id.endsWith(":free")),
    ];
  } else if (provider === "huggingface") {
    await call("https://huggingface.co/api/whoami-v2", { headers: bearer(key) });
    const data = (await call(`${OPENAI_COMPATIBLE.huggingface}/models`, {
      headers: bearer(key),
    })) as { data?: { id: string }[] };
    ids = (data.data ?? []).map((m) => m.id);
  } else {
    const data = (await call(`${OPENAI_COMPATIBLE[provider]}/models`, {
      headers: bearer(key),
    })) as { data?: { id: string }[] };
    ids = (data.data ?? []).map((m) => m.id.replace(/^models\//, ""));
  }
  return [...new Set(ids.filter((id) => id && !NOT_CHAT.test(id)))].slice(0, 400);
}

/** One chat completion; returns the reply text. */
export async function chat(
  provider: AiProviderId,
  key: string,
  model: string,
  req: ChatRequest,
): Promise<string> {
  const timeoutMs = req.timeoutMs ?? 20_000;
  if (provider === "anthropic") {
    const data = (await call(`${ANTHROPIC}/messages`, {
      method: "POST",
      headers: anthropicHeaders(key),
      timeoutMs,
      body: JSON.stringify({
        model,
        max_tokens: req.maxTokens,
        temperature: req.temperature,
        system: req.system,
        messages: [{ role: "user", content: req.user }],
      }),
    })) as { content?: { type: string; text?: string }[] };
    return (data.content ?? [])
      .filter((c) => c.type === "text")
      .map((c) => c.text ?? "")
      .join("");
  }

  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: "system", content: req.system },
      { role: "user", content: req.user },
    ],
  };
  if (provider === "openai") {
    // Newer OpenAI models take max_completion_tokens and only the default temperature.
    body.max_completion_tokens = req.maxTokens;
  } else {
    body.max_tokens = req.maxTokens;
    if (req.temperature !== undefined) body.temperature = req.temperature;
  }
  const headers: Record<string, string> = bearer(key);
  if (provider === "openrouter") headers["X-Title"] = "LoomWork";

  const data = (await call(`${OPENAI_COMPATIBLE[provider]}/chat/completions`, {
    method: "POST",
    headers,
    timeoutMs,
    body: JSON.stringify(body),
  })) as { choices?: { message?: { content?: string | { type: string; text?: string }[] } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (Array.isArray(content)) return content.map((c) => c.text ?? "").join("");
  return content ?? "";
}

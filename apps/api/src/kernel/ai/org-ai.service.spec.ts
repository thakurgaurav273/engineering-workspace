import { OrgAiService } from "./org-ai.service";
import * as providers from "./ai-providers";

const KEY = "gsk_live_SECRETVALUE_1234567890wxyz";

/** Just enough Prisma for OrgAiService, in memory. */
function fakePrisma() {
  const orgs = new Map<string, { aiEnabled: boolean; aiProvider: string | null }>([
    ["o", { aiEnabled: true, aiProvider: null }],
  ]);
  const keys: Record<string, any>[] = [];
  const pick = (row: any, select?: Record<string, boolean>) =>
    row && select ? Object.fromEntries(Object.keys(select).map((k) => [k, row[k]])) : row;
  const db: any = {
    organization: {
      findUnique: async ({ where, select }: any) => pick(orgs.get(where.id), select) ?? null,
      update: async ({ where, data }: any) => Object.assign(orgs.get(where.id)!, data),
    },
    orgAiKey: {
      findMany: async ({ where, select }: any) =>
        keys.filter((k) => k.orgId === where.orgId).map((k) => pick(k, select)),
      findUnique: async ({ where, select }: any) =>
        pick(
          keys.find(
            (k) =>
              k.orgId === where.orgId_provider.orgId &&
              k.provider === where.orgId_provider.provider,
          ),
          select,
        ) ?? null,
      findFirst: async ({ where, select }: any) =>
        pick(
          keys.find((k) => k.orgId === where.orgId),
          select,
        ) ?? null,
      upsert: async ({ where, create, update }: any) => {
        const row = keys.find(
          (k) =>
            k.orgId === where.orgId_provider.orgId && k.provider === where.orgId_provider.provider,
        );
        if (row) return Object.assign(row, update, { updatedAt: new Date() });
        const created = { ...create, updatedAt: new Date() };
        keys.push(created);
        return created;
      },
      updateMany: async ({ where, data }: any) => {
        const rows = keys.filter((k) => k.orgId === where.orgId && k.provider === where.provider);
        rows.forEach((r) => Object.assign(r, data));
        return { count: rows.length };
      },
      deleteMany: async ({ where }: any) => {
        for (let i = keys.length - 1; i >= 0; i--)
          if (keys[i].orgId === where.orgId && keys[i].provider === where.provider)
            keys.splice(i, 1);
        return {};
      },
    },
    $transaction: async (fn: any) => fn(db),
  };
  return { db, orgs, keys };
}

describe("OrgAiService", () => {
  const OLD = process.env;
  let svc: OrgAiService;
  let store: ReturnType<typeof fakePrisma>;

  beforeEach(() => {
    process.env = { ...OLD, HF_API_KEY: "" };
    store = fakePrisma();
    svc = new OrgAiService(store.db);
    jest
      .spyOn(providers, "verifyAndListModels")
      .mockResolvedValue(["llama-3.3-70b-versatile", "qwen-x"]);
    jest.spyOn(providers, "chat").mockResolvedValue("OK");
  });
  afterEach(() => {
    process.env = OLD;
    jest.restoreAllMocks();
  });

  it("verifies, encrypts and activates a key; the API only ever shows a hint", async () => {
    const { settings, models } = await svc.connect("o", "u1", "groq", `  ${KEY}  `);
    expect(providers.verifyAndListModels).toHaveBeenCalledWith("groq", KEY);
    expect(models).toContain("llama-3.3-70b-versatile");

    const row = store.keys[0];
    expect(row.encryptedKey).not.toContain("SECRETVALUE");
    expect(row.keyHint).toBe("••••wxyz");
    expect(row.model).toBe("llama-3.3-70b-versatile");
    expect(store.orgs.get("o")!.aiProvider).toBe("groq");

    const json = JSON.stringify(settings);
    expect(json).not.toContain("SECRETVALUE");
    expect(json).not.toContain(row.encryptedKey);
    expect(settings.providers.find((p) => p.id === "groq")).toMatchObject({
      connected: true,
      keyHint: "••••wxyz",
    });
  });

  it("uses the decrypted key only when calling the provider", async () => {
    await svc.connect("o", "u1", "groq", KEY);
    await expect(svc.complete("o", { system: "s", user: "u", maxTokens: 10 })).resolves.toBe("OK");
    expect(providers.chat).toHaveBeenCalledWith(
      "groq",
      KEY,
      "llama-3.3-70b-versatile",
      expect.anything(),
    );
  });

  it("doesn't save a key the provider rejects", async () => {
    (providers.verifyAndListModels as jest.Mock).mockRejectedValue(
      new providers.AiProviderError("invalid_key", 401),
    );
    await expect(svc.connect("o", "u1", "groq", KEY)).rejects.toMatchObject({ status: 400 });
    expect(store.keys).toHaveLength(0);
  });

  it("rejects things that aren't keys before calling anyone", async () => {
    await expect(
      svc.connect("o", "u1", "groq", "has spaces in it which is not a key"),
    ).rejects.toMatchObject({ status: 400 });
    await expect(svc.connect("o", "u1", "nope", KEY)).rejects.toMatchObject({ status: 404 });
    expect(providers.verifyAndListModels).not.toHaveBeenCalled();
  });

  it("won't store keys in production without ENCRYPTION_KEY", async () => {
    process.env = { ...OLD, NODE_ENV: "production", ENCRYPTION_KEY: "" };
    await expect(svc.connect("o", "u1", "groq", KEY)).rejects.toMatchObject({ status: 503 });
    expect(providers.verifyAndListModels).not.toHaveBeenCalled();
    expect((await svc.settings("o")).canStoreKeys).toBe(false);
  });

  it("can't be read with another org's ciphertext", async () => {
    await svc.connect("o", "u1", "groq", KEY);
    store.orgs.set("o2", { aiEnabled: true, aiProvider: "groq" });
    store.keys.push({ ...store.keys[0], orgId: "o2" }); // a row copied across orgs
    await expect(
      svc.complete("o2", { system: "s", user: "u", maxTokens: 10 }),
    ).rejects.toMatchObject({ status: 503 });
    expect(providers.chat).not.toHaveBeenCalled();
  });

  it("turning AI off stops every call, even with the platform key", async () => {
    process.env = { ...OLD, HF_API_KEY: "hf_platform" };
    await expect(svc.isAvailable("o")).resolves.toBe(true);
    await svc.update("o", { enabled: false });
    await expect(svc.isAvailable("o")).resolves.toBe(false);
    await expect(
      svc.complete("o", { system: "s", user: "u", maxTokens: 10 }),
    ).rejects.toMatchObject({ status: 503 });
    expect(providers.chat).not.toHaveBeenCalled();
  });

  it("falls back to the platform default when no key is chosen", async () => {
    process.env = { ...OLD, HF_API_KEY: "hf_platform", HF_MODEL: "meta/x" };
    await svc.complete("o", { system: "s", user: "u", maxTokens: 10 });
    expect(providers.chat).toHaveBeenCalledWith(
      "huggingface",
      "hf_platform",
      "meta/x:featherless-ai",
      expect.anything(),
    );
  });

  it("removing the active key falls back to another connected one, then the platform", async () => {
    await svc.connect("o", "u1", "groq", KEY);
    await svc.connect("o", "u1", "gemini", "AIzaSyTESTKEY_abcdefghijklmnop1234");
    await svc.update("o", { provider: "gemini" });
    await svc.remove("o", "gemini");
    expect(store.orgs.get("o")!.aiProvider).toBe("groq");
    await svc.remove("o", "groq");
    expect(store.orgs.get("o")!.aiProvider).toBeNull();
  });

  it("only lets you choose a provider you've connected, and valid model names", async () => {
    await expect(svc.update("o", { provider: "openai" })).rejects.toMatchObject({ status: 400 });
    await svc.connect("o", "u1", "groq", KEY);
    await expect(svc.setModel("o", "groq", "bad model; drop")).rejects.toMatchObject({
      status: 400,
    });
    await svc.setModel("o", "groq", "qwen-x");
    expect(store.keys[0].model).toBe("qwen-x");
  });

  it("caps key checks per org", async () => {
    for (let i = 0; i < 10; i++) await svc.connect("o", "u1", "groq", KEY);
    await expect(svc.connect("o", "u1", "groq", KEY)).rejects.toMatchObject({ status: 429 });
  });
});

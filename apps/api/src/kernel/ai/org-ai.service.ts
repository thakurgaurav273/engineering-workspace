import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import {
  assertSecretStorageReady,
  openSecret,
  sealSecret,
  secretHint,
  SecretStorageNotConfiguredError,
} from "@/common/utils/secret-box";
import {
  AI_PROVIDERS,
  AiProviderError,
  type AiProviderId,
  type ChatRequest,
  chat,
  isAiProvider,
  suggestModel,
  verifyAndListModels,
} from "./ai-providers";

export interface AiSettingsView {
  enabled: boolean;
  /** The provider AI features use, or null for the platform default. */
  provider: AiProviderId | null;
  /** Whether the platform offers a built-in AI when no key is chosen. */
  platformDefault: boolean;
  /** False when the server has no ENCRYPTION_KEY: keys can't be saved until it does. */
  canStoreKeys: boolean;
  providers: {
    id: AiProviderId;
    name: string;
    freeTier: string | null;
    keyUrl: string;
    keyPrefix: string;
    connected: boolean;
    keyHint: string | null;
    model: string | null;
    verifiedAt: Date | null;
  }[];
}

interface ResolvedAi {
  source: "org" | "platform";
  provider: AiProviderId;
  key: string;
  model: string;
}

const MODEL_ID = /^[\w.:/@+-]{1,200}$/;
const context = (orgId: string, provider: string) => `ai-key:${orgId}:${provider}`;

/**
 * Settings -> AI, and the one place AI features get a model from. An organization can bring its
 * own key for one of the providers in ai-providers.ts; otherwise the platform's built-in AI
 * (HF_API_KEY) is used, if the server has one. An organization can also switch AI off entirely.
 *
 * Keys: verified with the provider before they're saved, encrypted at rest and bound to the
 * org and provider, never returned (only a last-4 hint), never logged, and only decrypted in
 * memory for the duration of a request.
 */
@Injectable()
export class OrgAiService {
  private readonly logger = new Logger(OrgAiService.name);
  private readonly attempts = new Map<string, number[]>();

  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------- settings

  async settings(orgId: string): Promise<AiSettingsView> {
    const [org, keys] = await Promise.all([
      this.prisma.organization.findUnique({
        where: { id: orgId },
        select: { aiEnabled: true, aiProvider: true },
      }),
      this.prisma.orgAiKey.findMany({
        where: { orgId },
        select: { provider: true, keyHint: true, model: true, verifiedAt: true },
      }),
    ]);
    let canStoreKeys = true;
    try {
      assertSecretStorageReady();
    } catch {
      canStoreKeys = false;
    }
    return {
      enabled: org?.aiEnabled ?? true,
      provider: org?.aiProvider && isAiProvider(org.aiProvider) ? org.aiProvider : null,
      platformDefault: this.platformKey() !== null,
      canStoreKeys,
      providers: AI_PROVIDERS.map((p) => {
        const k = keys.find((x) => x.provider === p.id);
        return {
          ...p,
          connected: !!k,
          keyHint: k?.keyHint ?? null,
          model: k?.model ?? null,
          verifiedAt: k?.verifiedAt ?? null,
        };
      }),
    };
  }

  /**
   * Verifies a key with the provider and stores it encrypted. Replaces an earlier key for the
   * same provider. The first key connected becomes the one AI features use.
   */
  async connect(orgId: string, userId: string, provider: string, rawKey: string) {
    const id = this.provider(provider);
    const key = rawKey.trim();
    if (key.length < 20 || key.length > 512 || /\s/.test(key) || !/^[\x21-\x7e]+$/.test(key)) {
      throw new BadRequestException(
        "That doesn't look like an API key. Paste the whole key, with no spaces.",
      );
    }
    try {
      assertSecretStorageReady();
    } catch (e) {
      if (e instanceof SecretStorageNotConfiguredError) {
        throw new HttpException(e.message, HttpStatus.SERVICE_UNAVAILABLE);
      }
      throw e;
    }
    this.limit(`connect:${orgId}`, 10);

    let models: string[];
    try {
      models = await verifyAndListModels(id, key);
    } catch (e) {
      throw this.httpError(e, HttpStatus.BAD_REQUEST);
    }
    const model = suggestModel(id, models) ?? null;

    await this.prisma.$transaction(async (tx) => {
      await tx.orgAiKey.upsert({
        where: { orgId_provider: { orgId, provider: id } },
        create: {
          orgId,
          provider: id,
          encryptedKey: sealSecret(key, context(orgId, id)),
          keyHint: secretHint(key),
          model,
          verifiedAt: new Date(),
          createdById: userId,
        },
        update: {
          encryptedKey: sealSecret(key, context(orgId, id)),
          keyHint: secretHint(key),
          model,
          verifiedAt: new Date(),
          createdById: userId,
        },
      });
      const org = await tx.organization.findUnique({
        where: { id: orgId },
        select: { aiProvider: true },
      });
      if (!org?.aiProvider)
        await tx.organization.update({ where: { id: orgId }, data: { aiProvider: id } });
    });
    return { settings: await this.settings(orgId), models };
  }

  /** The chat models a connected key can use (for the model picker). */
  async models(
    orgId: string,
    provider: string,
  ): Promise<{ models: string[]; suggested: string | null }> {
    const id = this.provider(provider);
    this.limit(`models:${orgId}`, 20);
    const key = await this.decryptKey(orgId, id);
    try {
      const models = await verifyAndListModels(id, key);
      return { models, suggested: suggestModel(id, models) ?? null };
    } catch (e) {
      throw this.httpError(e, HttpStatus.BAD_REQUEST);
    }
  }

  async setModel(orgId: string, provider: string, model: string): Promise<AiSettingsView> {
    const id = this.provider(provider);
    const m = model.trim();
    if (!MODEL_ID.test(m)) throw new BadRequestException("That isn't a valid model name.");
    const updated = await this.prisma.orgAiKey.updateMany({
      where: { orgId, provider: id },
      data: { model: m },
    });
    if (!updated.count) throw new NotFoundException("Connect a key for this provider first.");
    return this.settings(orgId);
  }

  async remove(orgId: string, provider: string): Promise<AiSettingsView> {
    const id = this.provider(provider);
    await this.prisma.$transaction(async (tx) => {
      await tx.orgAiKey.deleteMany({ where: { orgId, provider: id } });
      const org = await tx.organization.findUnique({
        where: { id: orgId },
        select: { aiProvider: true },
      });
      if (org?.aiProvider === id) {
        // Fall back to another connected key, else the platform default.
        const next = await tx.orgAiKey.findFirst({
          where: { orgId },
          select: { provider: true },
          orderBy: { updatedAt: "desc" },
        });
        await tx.organization.update({
          where: { id: orgId },
          data: { aiProvider: next?.provider ?? null },
        });
      }
    });
    return this.settings(orgId);
  }

  /** Turn AI on/off and choose which connected provider (or null = platform default) to use. */
  async update(
    orgId: string,
    patch: { enabled?: boolean; provider?: string | null },
  ): Promise<AiSettingsView> {
    const data: { aiEnabled?: boolean; aiProvider?: string | null } = {};
    if (patch.enabled !== undefined) data.aiEnabled = patch.enabled;
    if (patch.provider !== undefined) {
      if (patch.provider === null) data.aiProvider = null;
      else {
        const id = this.provider(patch.provider);
        const key = await this.prisma.orgAiKey.findUnique({
          where: { orgId_provider: { orgId, provider: id } },
          select: { id: true },
        });
        if (!key) throw new BadRequestException("Connect a key for this provider first.");
        data.aiProvider = id;
      }
    }
    await this.prisma.organization.update({ where: { id: orgId }, data });
    return this.settings(orgId);
  }

  /** A tiny real request through whatever AI features would use right now. */
  async test(orgId: string) {
    this.limit(`test:${orgId}`, 10);
    const started = Date.now();
    const ai = await this.resolve(orgId);
    if (!ai)
      throw new HttpException(
        this.offMessage(await this.isEnabled(orgId)),
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    try {
      await chat(ai.provider, ai.key, ai.model, {
        system: "You are a connectivity check.",
        user: "Reply with the single word OK.",
        maxTokens: 64,
        temperature: 0,
        timeoutMs: 20_000,
      });
    } catch (e) {
      throw this.httpError(e, HttpStatus.BAD_REQUEST);
    }
    return {
      ok: true,
      source: ai.source,
      provider: ai.provider,
      model: ai.model,
      ms: Date.now() - started,
    };
  }

  // ---------------------------------------------------------------- for AI features

  /** Cheap check (no decryption, no network) for showing or hiding AI buttons. */
  async isAvailable(orgId: string): Promise<boolean> {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { aiEnabled: true, aiProvider: true },
    });
    if (!org?.aiEnabled) return false;
    if (org.aiProvider) {
      const key = await this.prisma.orgAiKey.findUnique({
        where: { orgId_provider: { orgId, provider: org.aiProvider } },
        select: { model: true },
      });
      return !!key?.model;
    }
    return this.platformKey() !== null;
  }

  /**
   * Runs one prompt through the organization's AI. Throws a 503 with a readable reason when AI
   * is off, not set up, or the provider fails; callers can treat that as "no AI this time".
   */
  async complete(orgId: string, req: ChatRequest): Promise<string> {
    const ai = await this.resolve(orgId);
    if (!ai)
      throw new HttpException(
        this.offMessage(await this.isEnabled(orgId)),
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    try {
      return await chat(ai.provider, ai.key, ai.model, req);
    } catch (e) {
      if (e instanceof AiProviderError) {
        this.logger.warn(
          `AI ${ai.source}:${ai.provider} failed for org ${orgId}: ${e.kind} (${e.status ?? "no status"})`,
        );
      }
      throw this.httpError(e, HttpStatus.SERVICE_UNAVAILABLE);
    }
  }

  // ---------------------------------------------------------------- internals

  private async resolve(orgId: string): Promise<ResolvedAi | null> {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { aiEnabled: true, aiProvider: true },
    });
    if (!org?.aiEnabled) return null;
    if (org.aiProvider && isAiProvider(org.aiProvider)) {
      const row = await this.prisma.orgAiKey.findUnique({
        where: { orgId_provider: { orgId, provider: org.aiProvider } },
        select: { model: true },
      });
      if (!row?.model) return null;
      return {
        source: "org",
        provider: org.aiProvider,
        key: await this.decryptKey(orgId, org.aiProvider),
        model: row.model,
      };
    }
    const platform = this.platformKey();
    return platform ? { source: "platform", ...platform } : null;
  }

  private async decryptKey(orgId: string, provider: AiProviderId): Promise<string> {
    const row = await this.prisma.orgAiKey.findUnique({
      where: { orgId_provider: { orgId, provider } },
      select: { encryptedKey: true },
    });
    if (!row) throw new NotFoundException("Connect a key for this provider first.");
    try {
      return openSecret(row.encryptedKey, context(orgId, provider));
    } catch {
      // Wrong ENCRYPTION_KEY (rotated or lost) or a tampered row. Never fall back silently.
      this.logger.error(`Stored AI key for org ${orgId} (${provider}) could not be decrypted`);
      throw new HttpException(
        "The saved AI key can't be read any more. Remove it in Settings -> AI and connect it again.",
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  /** The platform's built-in AI from the environment, if configured. */
  private platformKey(): { provider: AiProviderId; key: string; model: string } | null {
    const key = process.env.HF_API_KEY?.trim();
    if (!key) return null;
    let model = process.env.HF_MODEL || "mistralai/Mistral-7B-Instruct-v0.2";
    if (!model.includes(":")) model = `${model}:featherless-ai`;
    return { provider: "huggingface", key, model };
  }

  private async isEnabled(orgId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { aiEnabled: true },
    });
    return org?.aiEnabled ?? true;
  }

  private offMessage(enabled: boolean) {
    return enabled
      ? "AI isn't set up for this organization. An owner or admin can add a key in Settings -> AI."
      : "AI is turned off for this organization (Settings -> AI).";
  }

  private provider(provider: string): AiProviderId {
    if (!isAiProvider(provider)) throw new NotFoundException("Unknown AI provider.");
    return provider;
  }

  private httpError(e: unknown, status: HttpStatus): unknown {
    if (e instanceof AiProviderError) return new HttpException(e.message, status);
    return e;
  }

  /** Per-org cap on key checks and tests, so the endpoints can't be used to hammer providers. */
  private limit(bucket: string, max: number, windowMs = 60_000) {
    const now = Date.now();
    const recent = (this.attempts.get(bucket) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      throw new HttpException(
        "Too many attempts. Wait a minute and try again.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    recent.push(now);
    this.attempts.set(bucket, recent);
  }
}

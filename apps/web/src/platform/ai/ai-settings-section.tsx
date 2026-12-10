"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, CardHeader, Skeleton } from "@grovyn/ui/primitives";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@grovyn/ui/components/alert-dialog";
import { api } from "@/shared/lib/api";
import { toastError } from "@/shared/lib/errors";
import { isAuthenticated } from "@/platform/auth/auth";
import { brand } from "@/shared/lib/brand";

/** Mirrors AiSettingsView in apps/api/src/kernel/ai/org-ai.service.ts. Never contains a key. */
interface AiSettings {
  enabled: boolean;
  provider: string | null;
  platformDefault: boolean;
  canStoreKeys: boolean;
  providers: {
    id: string;
    name: string;
    freeTier: string | null;
    keyUrl: string;
    keyPrefix: string;
    connected: boolean;
    keyHint: string | null;
    model: string | null;
    verifiedAt: string | null;
  }[];
}

const KEY = ["organizations", "me", "ai"] as const;
const PLATFORM = "__platform__";

const selectClass =
  "rounded-md border border-border bg-background px-2.5 py-1.5 text-[13px] outline-none focus:border-ring";

/**
 * Settings -> AI (owners and admins). Bring your own key for a free or paid AI provider, pick
 * which one AI features use, or switch AI off. Keys are write-only: they're sent once to be
 * verified and encrypted on the server, then only their last 4 characters are ever shown.
 */
export function AiSettingsSection() {
  const qc = useQueryClient();
  const { data: s, isLoading } = useQuery<AiSettings>({
    queryKey: KEY,
    queryFn: () => api.get("/organizations/me/ai"),
    enabled: isAuthenticated(),
  });
  const refresh = (next?: AiSettings) => {
    if (next) qc.setQueryData(KEY, next);
    else qc.invalidateQueries({ queryKey: KEY });
    // Features read availability from their own status endpoints.
    qc.invalidateQueries({ queryKey: ["issues", "draft-status"] });
    qc.invalidateQueries({ queryKey: ["business", "ai", "status"] });
  };

  const update = useMutation({
    mutationFn: (patch: { enabled?: boolean; provider?: string | null }) =>
      api.patch<AiSettings>("/organizations/me/ai", patch),
    onSuccess: (next) => refresh(next),
    onError: (e) => toastError(e, "Couldn't update AI settings"),
  });

  const test = useMutation({
    mutationFn: () =>
      api.post<{ provider: string; model: string; ms: number; source: string }>(
        "/organizations/me/ai/test",
        {},
      ),
    onSuccess: (r) => {
      const name = s?.providers.find((p) => p.id === r.provider)?.name ?? r.provider;
      toast.success(
        `AI is working (${r.source === "platform" ? "built-in" : name}, ${(r.ms / 1000).toFixed(1)}s)`,
      );
    },
    onError: (e) => toastError(e, "The test request failed"),
  });

  if (isLoading || !s) {
    return (
      <Card>
        <CardHeader title="AI" />
        <div className="space-y-3 p-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </Card>
    );
  }

  const connected = s.providers.filter((p) => p.connected);
  const active = s.provider ?? (s.platformDefault ? PLATFORM : "");

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="AI"
          subtitle={`The AI behind invoice drafts and issues described in a sentence. Use ${brand.name}'s built-in AI, or connect your own key from a free or paid provider.`}
        />
        <div className="divide-y divide-border">
          <Row
            title="Use AI features"
            body="Off: nothing from your organization is sent to any AI provider, and AI buttons are hidden."
          >
            <Switch
              checked={s.enabled}
              disabled={update.isPending}
              onChange={(v) => update.mutate({ enabled: v })}
            />
          </Row>

          {s.enabled ? (
            <Row
              title="AI features use"
              body="Which connected provider answers. You can switch any time."
            >
              {connected.length || s.platformDefault ? (
                <select
                  value={active}
                  disabled={update.isPending}
                  onChange={(e) =>
                    update.mutate({ provider: e.target.value === PLATFORM ? null : e.target.value })
                  }
                  className={selectClass}
                  aria-label="Provider used by AI features"
                >
                  {s.platformDefault ? (
                    <option value={PLATFORM}>Built-in ({brand.name})</option>
                  ) : null}
                  {!s.platformDefault && !s.provider ? <option value="">Choose…</option> : null}
                  {connected.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-[12.5px] text-muted-foreground">
                  Not set up. Connect a key below.
                </span>
              )}
            </Row>
          ) : null}

          {s.enabled && (connected.length || s.platformDefault) ? (
            <Row title="Check it works" body="Sends one tiny request through the provider above.">
              <Button
                size="sm"
                variant="outline"
                disabled={test.isPending}
                onClick={() => test.mutate()}
              >
                {test.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Send a
                test request
              </Button>
            </Row>
          ) : null}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Providers"
          subtitle="Keys are encrypted on our server and never shown again, only their last 4 characters."
        />
        {!s.canStoreKeys ? (
          <div className="border-b border-border px-5 py-3 text-[12.5px] text-amber-700 dark:text-amber-400">
            Keys can't be saved yet: the server needs an ENCRYPTION_KEY (32+ characters) in its
            environment.
          </div>
        ) : null}
        <ul className="divide-y divide-border">
          {s.providers.map((p) => (
            <ProviderRow
              key={p.id}
              provider={p}
              inUse={s.enabled && s.provider === p.id}
              canStore={s.canStoreKeys}
              onChanged={refresh}
            />
          ))}
        </ul>
      </Card>

      <p className="px-1 text-[12px] leading-relaxed text-muted-foreground">
        What the provider receives: the sentence you type or say, plus the names of your teams,
        people, labels and projects (for issues), or the client and your company details (for
        invoice drafts). Your browser never receives a saved key.
      </p>
    </div>
  );
}

function ProviderRow({
  provider: p,
  inUse,
  canStore,
  onChanged,
}: {
  provider: AiSettings["providers"][number];
  inUse: boolean;
  canStore: boolean;
  onChanged: (next?: AiSettings) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [key, setKey] = useState("");
  const [models, setModels] = useState<string[] | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  // Never keep a typed key around longer than needed.
  useEffect(() => () => setKey(""), []);

  const connect = useMutation({
    mutationFn: (apiKey: string) =>
      api.put<{ settings: AiSettings; models: string[] }>(
        `/organizations/me/ai/providers/${p.id}`,
        { apiKey },
      ),
    onSuccess: ({ settings, models }) => {
      setKey("");
      setEditing(false);
      setModels(models);
      onChanged(settings);
      toast.success(`${p.name} connected`);
    },
    onError: (e) => {
      setKey("");
      toastError(e, `Couldn't connect ${p.name}`);
    },
  });

  const loadModels = useMutation({
    mutationFn: () =>
      api.get<{ models: string[] }>(`/organizations/me/ai/providers/${p.id}/models`),
    onSuccess: (r) => setModels(r.models),
    onError: (e) => toastError(e, "Couldn't load the model list"),
  });

  const setModel = useMutation({
    mutationFn: (model: string) =>
      api.patch<AiSettings>(`/organizations/me/ai/providers/${p.id}`, { model }),
    onSuccess: (next) => {
      onChanged(next);
      toast.success("Model updated");
    },
    onError: (e) => toastError(e, "Couldn't change the model"),
  });

  const remove = useMutation({
    mutationFn: () => api.delete<AiSettings>(`/organizations/me/ai/providers/${p.id}`),
    onSuccess: (next) => {
      setConfirmRemove(false);
      setModels(null);
      onChanged(next);
      toast.success(`${p.name} key deleted`);
    },
    onError: (e) => toastError(e, "Couldn't delete the key"),
  });

  const options = models ? [...new Set([...(p.model ? [p.model] : []), ...models])] : null;

  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[13.5px] font-medium">
            {p.name}
            {inUse ? (
              <span className="ml-2 text-[12px] font-normal text-muted-foreground">In use</span>
            ) : null}
          </div>
          <div className="mt-0.5 text-[12px] text-muted-foreground">
            {p.freeTier ?? "Paid, billed by the provider"}
          </div>
          {p.connected ? (
            <div className="mt-1.5 text-[12px] text-muted-foreground">
              Key <span className="font-mono">{p.keyHint}</span>
              {p.verifiedAt ? ` · checked ${new Date(p.verifiedAt).toLocaleDateString()}` : ""}
            </div>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!p.connected ? (
            <a
              href={p.keyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[12.5px] text-muted-foreground hover:text-foreground"
            >
              Get a key <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}
          {!editing ? (
            <Button
              size="sm"
              variant="outline"
              disabled={!canStore}
              onClick={() => setEditing(true)}
            >
              {p.connected ? "Replace key" : "Connect"}
            </Button>
          ) : null}
          {p.connected && !editing ? (
            <Button size="sm" variant="ghost" onClick={() => setConfirmRemove(true)}>
              Remove
            </Button>
          ) : null}
        </div>
      </div>

      {editing ? (
        <form
          className="mt-3 flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (key.trim()) connect.mutate(key.trim());
          }}
        >
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={
              p.keyPrefix ? `Paste your ${p.name} key (${p.keyPrefix})` : `Paste your ${p.name} key`
            }
            aria-label={`${p.name} API key`}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            className="h-9 min-w-0 flex-1 rounded-md border border-border bg-background px-3 font-mono text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          />
          <Button size="sm" type="submit" disabled={!key.trim() || connect.isPending}>
            {connect.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking
              </>
            ) : (
              "Check and save"
            )}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            type="button"
            onClick={() => {
              setKey("");
              setEditing(false);
            }}
          >
            Cancel
          </Button>
          <p className="w-full text-[11.5px] text-muted-foreground">
            We check the key with {p.name} before saving it. It's stored encrypted and can't be
            viewed again.
          </p>
        </form>
      ) : null}

      {p.connected && !editing ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
          <span className="text-muted-foreground">Model</span>
          {options ? (
            <select
              value={p.model ?? ""}
              disabled={setModel.isPending}
              onChange={(e) => setModel.mutate(e.target.value)}
              className={`${selectClass} max-w-full`}
              aria-label={`${p.name} model`}
            >
              {!p.model ? <option value="">Choose a model</option> : null}
              {options.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          ) : (
            <>
              <span className="font-mono">{p.model ?? "none"}</span>
              <button
                type="button"
                onClick={() => loadModels.mutate()}
                disabled={loadModels.isPending}
                className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
              >
                {loadModels.isPending ? "Loading…" : "Change"}
              </button>
            </>
          )}
        </div>
      ) : null}

      <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the {p.name} key?</AlertDialogTitle>
            <AlertDialogDescription>
              It's removed from our server for good.
              {inUse
                ? " AI features will switch to another connected key, or the built-in AI if there's none."
                : ""}{" "}
              To fully revoke it, also delete it in your {p.name} account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(e) => {
                e.preventDefault();
                remove.mutate();
              }}
            >
              Delete key
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

function Row({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-medium">{title}</div>
        <div className="mt-0.5 text-[12px] text-muted-foreground">{body}</div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Switch({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-60 ${checked ? "bg-primary" : "bg-foreground/20"}`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${checked ? "left-[18px]" : "left-0.5"}`}
      />
    </button>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Mic, Square } from "lucide-react";
import { cn } from "@grovyn/utils";
import { api } from "@/shared/lib/api";
import { isAuthenticated } from "@/platform/auth/auth";
import { useSpeechRecognition } from "@/shared/hooks/use-speech-recognition";
import {
  parseIssueIntent,
  type IntentContext,
  type IntentPriority,
  type IssueIntent,
} from "@/applications/engineering/lib/issue-intent";
import { PRIORITY_LABEL } from "@/applications/engineering/lib/issues";

/** Fields the AI step may return (ids already checked against the org by the API). */
export type AiDraft = Partial<Omit<IssueIntent, "unknownPeople">> & { labelIds?: string[] };

const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const formatDue = (ymd: string) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

/**
 * "Say it or type it" bar at the top of the New issue form. One sentence fills the form:
 *  1. on the device, instantly (parseIssueIntent) - works on every plan and offline;
 *  2. then, when the server has AI configured, POST /issues/draft tidies the title and
 *     fills what the device parser missed. Slow or failed AI never blocks: the form is
 *     already filled and the user can create right away.
 * Nothing is created here: the person reviews the form and presses Create.
 */
export function IssueQuickFill({
  context,
  onDeviceFill,
  onAiFill,
  autoStartVoice = false,
  resetKey,
}: {
  context: IntentContext;
  onDeviceFill: (intent: IssueIntent) => void;
  onAiFill: (draft: AiDraft) => void;
  autoStartVoice?: boolean;
  /** Changes when the form resets ("Create more"), to clear this bar too. */
  resetKey?: number;
}) {
  const [text, setText] = useState("");
  const [understood, setUnderstood] = useState<IssueIntent | null>(null);
  const [ai, setAi] = useState<"idle" | "working" | "done" | "skipped">("idle");
  const request = useRef(0);
  const textarea = useRef<HTMLTextAreaElement>(null);

  const { data: status } = useQuery<{ ai: boolean }>({
    queryKey: ["issues", "draft-status"],
    queryFn: () => api.get("/issues/draft/status"),
    enabled: isAuthenticated(),
    staleTime: Infinity,
  });

  const fill = (sentence: string) => {
    const input = sentence.trim();
    if (!input) return;
    const intent = parseIssueIntent(input, context);
    onDeviceFill(intent);
    setUnderstood(intent);

    if (!status?.ai) {
      setAi("skipped");
      return;
    }
    const id = ++request.current;
    setAi("working");
    api
      .post<AiDraft>("/issues/draft", { text: input, today: localToday() })
      .then((draft) => {
        if (id !== request.current) return; // a newer sentence replaced this one
        onAiFill(draft);
        // Same rule as the form: the device's picks stand, AI fills only what it left empty.
        setUnderstood((prev) =>
          prev
            ? {
                ...prev,
                assigneeId: prev.assigneeId ?? draft.assigneeId,
                priority: prev.priority ?? draft.priority,
                dueDate: prev.dueDate ?? draft.dueDate,
                projectId: prev.projectId ?? draft.projectId,
                teamId: prev.teamId ?? draft.teamId,
                cycleId: prev.cycleId ?? draft.cycleId,
                estimate: prev.estimate ?? draft.estimate,
                labelIds: [...new Set([...prev.labelIds, ...(draft.labelIds ?? [])])],
                unknownPeople: draft.assigneeId ? [] : prev.unknownPeople,
              }
            : prev,
        );
        setAi("done");
      })
      .catch(() => {
        if (id === request.current) setAi("skipped");
      });
  };

  const speech = useSpeechRecognition({
    onFinal: (heard) => {
      setText(heard);
      fill(heard);
    },
  });

  // Opened from "New issue by voice": start listening straight away. Some browsers (iOS) only
  // allow the mic after a tap, so a refusal here just leaves the bar ready to tap or type.
  useEffect(() => {
    if (autoStartVoice && speech.supported) speech.start();
    else if (autoStartVoice) textarea.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartVoice, speech.supported]);

  useEffect(() => {
    request.current++;
    setText("");
    setUnderstood(null);
    setAi("idle");
  }, [resetKey]);

  const summary = useMemo(() => {
    if (!understood) return [];
    const parts: string[] = [];
    const person = context.people.find((p) => p.id === understood.assigneeId);
    if (person) parts.push(`${person.firstName} ${person.lastName}`);
    if (understood.priority && understood.priority !== "NONE")
      parts.push(PRIORITY_LABEL[understood.priority as IntentPriority]);
    if (understood.dueDate) parts.push(`due ${formatDue(understood.dueDate)}`);
    for (const id of understood.labelIds) {
      const label = context.labels.find((l) => l.id === id);
      if (label) parts.push(label.name);
    }
    const project = context.projects.find((p) => p.id === understood.projectId);
    if (project) parts.push(project.name);
    const team = context.teams.find((t) => t.id === understood.teamId);
    if (team) parts.push(`${team.name} team`);
    const cycle = context.cycles.find((c) => c.id === understood.cycleId);
    if (cycle) parts.push(cycle.name ?? `Cycle ${cycle.number}`);
    if (understood.estimate !== undefined) parts.push(`${understood.estimate} pt`);
    return parts;
  }, [understood, context]);

  const shown = speech.listening ? speech.interim : text;
  const placeholder = speech.listening
    ? "Listening…"
    : `Say or type it: "Checkout fails on Safari, assign to Karan, high priority, due Friday"`;

  return (
    <div className="rounded-lg border border-border bg-surface/60">
      <div className="flex items-start gap-2 p-2">
        {speech.supported ? (
          <button
            type="button"
            onClick={() => (speech.listening ? speech.stop() : speech.start())}
            aria-label={speech.listening ? "Stop listening" : "Describe the issue by voice"}
            aria-pressed={speech.listening}
            className={cn(
              "grid h-9 w-9 shrink-0 place-items-center rounded-md border transition-colors",
              speech.listening
                ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {speech.listening ? (
              <Square className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>
        ) : null}
        <textarea
          ref={textarea}
          value={shown}
          readOnly={speech.listening}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              fill(text);
            }
          }}
          rows={1}
          placeholder={placeholder}
          aria-label="Describe the issue in a sentence"
          className="field-sizing-content max-h-32 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-[13px] leading-snug outline-none placeholder:text-muted-foreground/70"
        />
        {!speech.listening ? (
          <button
            type="button"
            onClick={() => fill(text)}
            disabled={!text.trim()}
            className="h-9 shrink-0 rounded-md border border-border bg-background px-3 text-[12.5px] font-medium transition-colors hover:bg-accent disabled:opacity-50"
          >
            Fill in
          </button>
        ) : null}
      </div>

      {speech.listening || speech.error || understood ? (
        <div
          className="space-y-0.5 border-t border-border px-3 py-2 text-[12px] text-muted-foreground"
          aria-live="polite"
        >
          {speech.listening ? (
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" />
              Listening. Pause when you're done, or tap stop.
            </div>
          ) : null}
          {speech.error ? (
            <div className="text-rose-600 dark:text-rose-400">{speech.error}</div>
          ) : null}
          {understood && !speech.listening ? (
            <>
              <div>
                {summary.length ? (
                  <>
                    Filled in: <span className="text-foreground">{summary.join(" · ")}</span>
                  </>
                ) : (
                  "Filled in the title. Set the rest below."
                )}
                {ai === "working" ? (
                  <span className="ml-2 inline-flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" /> Tidying with AI
                  </span>
                ) : ai === "done" ? (
                  <span className="ml-2">· Tidied with AI</span>
                ) : null}
              </div>
              {understood.unknownPeople.length ? (
                <div className="text-amber-700 dark:text-amber-400">
                  No one named {understood.unknownPeople.join(", ")} in this organization. Pick the
                  assignee below.
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

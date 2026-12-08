"use client";

import type { ComponentType, ReactNode, Ref } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronsUpDown,
  ClipboardCheck,
  Command,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  ListTodo,
  Plus,
  Search,
  Settings,
  Sparkles,
  SquareKanban,
  Target,
  Trophy,
  Users,
} from "lucide-react";
import { cn, avatarColor } from "@grovyn/utils";
import { Avatar } from "@grovyn/ui/primitives";
import { brand } from "@/shared/lib/brand";
import { PriorityIcon, StatusIcon } from "@/applications/engineering/components/issues/issue-ui";
import { RATING_LABELS } from "@/applications/engineering/lib/reviews";
import { delay, useCountTo, useSequence, useTypewriter } from "./motion";
import { type Issue, type Member, STATES, inr, issueGroups, people } from "./demo-data";

/**
 * Product pictures for the landing page, built from the app's own components and tokens so
 * they look like the real thing in both themes. Each one takes `play`: when it turns true the
 * picture acts out what the feature does (reduced motion shows the end state instead).
 */

/* ---------------------------------------------------------------- shared bits */

export function Frame({
  label,
  children,
  frameRef,
  className,
}: {
  label: string;
  children: ReactNode;
  frameRef?: Ref<HTMLDivElement>;
  className?: string;
}) {
  return (
    <div
      ref={frameRef}
      role="img"
      aria-label={label}
      className={cn(
        "mk-frame relative overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-[0_2px_4px_rgba(0,0,0,0.06),0_28px_60px_-24px_rgba(20,16,60,0.5)]",
        className,
      )}
    >
      <div aria-hidden className="pointer-events-none select-none">
        {children}
      </div>
    </div>
  );
}

export function Face({ p, size = "xs" }: { p: Member; size?: "xs" | "sm" }) {
  return <Avatar initials={p.initials} color={avatarColor(p.id)} size={size} />;
}

function Toast({ children, className = "bottom-4 right-4" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "lp-toast absolute flex items-center gap-2 rounded-lg border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-xl",
        className,
      )}
    >
      <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
      {children}
    </div>
  );
}

function Pill({ className, children }: { className: string; children: ReactNode }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", className)}>{children}</span>;
}

function PanelHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
      <div className="min-w-0">
        <div className="truncate text-[14px] font-semibold">{title}</div>
        {sub && <div className="truncate text-[12px] text-muted-foreground">{sub}</div>}
      </div>
      {right}
    </div>
  );
}

export function IssueRow({ issue, flash }: { issue: Issue; flash?: boolean }) {
  return (
    <div className={cn("flex items-center gap-3 border-b border-border/60 px-4 py-2 text-[12.5px]", flash && "lp-flash")}>
      <PriorityIcon priority={issue.priority} />
      <span className="w-[60px] shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">{issue.id}</span>
      <span key={issue.state} className={flash ? "lp-pop" : undefined}>
        <StatusIcon state={STATES[issue.state]} />
      </span>
      <span className={cn("min-w-0 flex-1 truncate", issue.state === "done" && "text-muted-foreground")}>{issue.title}</span>
      <span className="hidden items-center gap-1.5 sm:flex">
        {issue.labels?.map((l) => (
          <span key={l.name} className="flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: l.color }} />
            {l.name}
          </span>
        ))}
      </span>
      {issue.due && <span className="hidden w-12 text-right text-[11.5px] text-muted-foreground md:block">{issue.due}</span>}
      <Face p={people[issue.assignee]} />
    </div>
  );
}

/* ---------------------------------------------------------------- hero: the Issues screen */

export function AppWindow({ shipped }: { shipped: boolean }) {
  const nav: { label: string; icon: ComponentType<{ className?: string }>; active?: boolean }[] = [
    { label: "Dashboard", icon: LayoutDashboard },
    { label: "My Work", icon: ListTodo },
    { label: "Check-ins", icon: ClipboardCheck },
    { label: "Issues", icon: SquareKanban, active: true },
    { label: "Goals", icon: Target },
    { label: "Reviews", icon: FileText },
    { label: "Recognition", icon: Sparkles },
    { label: "Leaderboard", icon: Trophy },
  ];
  let row = 0;
  return (
    <Frame
      className="rounded-2xl"
      label="The Issues view: issues grouped by status, each with a priority, identifier, labels and assignee. ENG-142 moves to Done."
    >
      <div className="flex h-9 items-center gap-1.5 border-b border-border bg-surface px-3">
        {["bg-rose-400", "bg-amber-400", "bg-emerald-400"].map((c) => (
          <span key={c} className={cn("h-2.5 w-2.5 rounded-full", c)} />
        ))}
      </div>
      <div className="flex h-[500px] md:h-[540px]">
        <div className="hidden w-[220px] shrink-0 flex-col border-r border-border bg-sidebar md:flex">
          <div className="flex items-center gap-2 px-3 py-3">
            <Avatar initials="KL" color="bg-teal-500" size="xs" />
            <span className="flex-1 truncate text-[12.5px] font-semibold">Kestrel Labs</span>
            <ChevronsUpDown className="h-3 w-3 text-muted-foreground" />
          </div>
          <div className="space-y-0.5 px-2">
            {nav.map(({ label, icon: I, active }) => (
              <div
                key={label}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px]",
                  active ? "bg-sidebar-accent font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                <I className="h-3.5 w-3.5" />
                {label}
              </div>
            ))}
          </div>
          <div className="mt-4 px-4 text-[11px] text-muted-foreground">Teams</div>
          <div className="mt-1 space-y-0.5 px-2 text-[12.5px] text-muted-foreground">
            {[
              ["Engineering", "bg-indigo-500"],
              ["Platform", "bg-amber-500"],
              ["Design", "bg-rose-500"],
            ].map(([t, c]) => (
              <div key={t} className="flex items-center gap-2 rounded-md px-2 py-1.5">
                <span className={cn("h-2 w-2 rounded-sm", c)} />
                {t}
              </div>
            ))}
          </div>
          <div className="mt-auto flex items-center gap-2 border-t border-border p-3">
            <Face p={people.priya} size="sm" />
            <div className="min-w-0">
              <div className="truncate text-[12px] font-medium">Priya Nair</div>
              <div className="truncate text-[10.5px] text-muted-foreground">priya@kestrel.dev</div>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-12 shrink-0 items-center gap-3 border-b border-border px-4">
            <div className="hidden items-center gap-1.5 text-[12.5px] text-muted-foreground sm:flex">
              <span>{brand.name}</span>
              <span className="text-border">/</span>
              <span className="font-medium text-foreground">Issues</span>
            </div>
            <div className="mx-auto hidden w-full max-w-xs items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-1 text-[12px] text-muted-foreground lg:flex">
              <Search className="h-3 w-3" />
              <span className="flex-1">Search people, goals, check-ins…</span>
              <span className="flex items-center gap-0.5 rounded border border-border px-1 text-[10px]">
                <Command className="h-2.5 w-2.5" />K
              </span>
            </div>
            <div className="ml-auto flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1 text-[12px] text-muted-foreground">
              <LayoutGrid className="h-3 w-3" />
              Engineering
            </div>
          </div>
          <div className="flex items-center gap-2 border-b border-border px-4 py-2 text-[12px]">
            {["All issues", "Active", "Backlog"].map((t, i) => (
              <span key={t} className={cn("rounded-md px-2 py-1", i === 1 ? "bg-accent font-medium text-foreground" : "text-muted-foreground")}>
                {t}
              </span>
            ))}
            <span className="ml-auto flex items-center gap-1 rounded-md bg-primary px-2 py-1 font-medium text-primary-foreground">
              <Plus className="h-3 w-3" /> New issue
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            {issueGroups.map((g) => {
              const s = STATES[g.state];
              const count = g.state === "review" && shipped ? g.issues.length - 1 : g.issues.length;
              return (
                <div key={g.state}>
                  <div className="lp-rise flex items-center gap-2 bg-surface px-4 py-1.5 text-[12px]" style={delay(250 + row++ * 55)}>
                    <StatusIcon state={s} />
                    <span className="font-medium">{s.name}</span>
                    <span key={count} className="lp-pop inline-block tabular-nums text-muted-foreground">{count}</span>
                  </div>
                  {g.issues.map((i) => {
                    const done = shipped && i.id === "ENG-142";
                    return (
                      <div key={i.id} className="lp-rise" style={delay(250 + row++ * 55)}>
                        <IssueRow issue={done ? { ...i, state: "done" } : i} flash={done} />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {shipped && (
        <Toast>
          <span>
            <span className="font-medium">Sana Qureshi</span> moved ENG-142 to Done
          </span>
        </Toast>
      )}
    </Frame>
  );
}

/* ---------------------------------------------------------------- check-ins */

const CHECKIN_STATUS = {
  on_track: { label: "On track", cls: "bg-success/15 text-success" },
  blocked: { label: "Blocked", cls: "bg-destructive/12 text-destructive" },
  completed: { label: "Completed", cls: "bg-primary/12 text-primary" },
};

export function CheckInFeed({ play }: { play: boolean }) {
  const step = useSequence(play, [250, 900, 1550]);
  const entries: { who: Member; status: keyof typeof CHECKIN_STATUS; time: string; summary: string; blocker?: string }[] = [
    {
      who: people.rohan,
      status: "blocked",
      time: "9:12 AM",
      summary: "Retry queue for carrier webhooks is in. Load-testing it against the carrier sandbox.",
      blocker: "The sandbox API keys for our second carrier expired yesterday. Need a fresh pair from ops.",
    },
    {
      who: people.sana,
      status: "on_track",
      time: "9:40 AM",
      summary: "Fixed the A4 page break on invoice PDFs (ENG-142). PR is up; picking up time-zone reminders next.",
    },
    {
      who: people.meera,
      status: "completed",
      time: "10:05 AM",
      summary: "Saved filters per team are live for everyone. Writing the changelog entry now.",
    },
  ];
  return (
    <Frame label="The check-ins feed for Tuesday: three teammates' updates arrive, one marked blocked with the reason.">
      <PanelHeader
        title="Check-ins"
        sub="Tuesday, 8 December"
        right={
          <div className="text-[12px] text-muted-foreground">
            <span key={step} className="lp-pop inline-block font-semibold tabular-nums text-foreground">{4 + step}</span> of 9 checked in
          </div>
        }
      />
      <div className="min-h-[372px] divide-y divide-border">
        {entries.slice(0, step).map((e) => (
          <div key={e.who.id} className="lp-rise px-5 py-4">
            <div className="flex items-center gap-2.5">
              <Face p={e.who} size="sm" />
              <span className="text-[13px] font-medium">{e.who.name}</span>
              <span className="text-[11.5px] text-muted-foreground">{e.time}</span>
              <Pill className={cn("ml-auto", CHECKIN_STATUS[e.status].cls)}>{CHECKIN_STATUS[e.status].label}</Pill>
            </div>
            <p className="mt-2 pl-[38px] text-[13px] leading-[1.55]">{e.summary}</p>
            {e.blocker && (
              <div className="ml-[38px] mt-2.5 rounded-md border border-destructive/25 bg-destructive/8 px-3 py-2 text-[12.5px]">
                <span className="font-semibold text-destructive">Blocker: </span>
                {e.blocker}
              </div>
            )}
          </div>
        ))}
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- goals */

export function GoalPanel({ play }: { play: boolean }) {
  const step = useSequence(play, [1100]);
  const linked: Issue[] = [
    { id: "ENG-128", title: "Render invoice PDFs in a worker pool", priority: "HIGH", state: "done", assignee: "arjun" },
    { id: "ENG-131", title: "Cache template assets between renders", priority: "MEDIUM", state: "done", assignee: "sana" },
    { id: "ENG-142", title: "Invoice PDF cuts off the GST summary on A4", priority: "URGENT", state: step >= 1 ? "done" : "review", assignee: "sana" },
    { id: "ENG-149", title: "Stream large PDFs instead of buffering", priority: "MEDIUM", state: "todo", assignee: "rohan" },
  ];
  const done = linked.filter((i) => i.state === "done").length;
  const pct = Math.round((done / linked.length) * 100);
  return (
    <Frame label="A goal whose progress moves from 50% to 75% as a linked issue is completed.">
      <div className="px-5 pb-4 pt-5">
        <div className="flex items-start gap-3">
          <Target className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-semibold leading-snug">Invoices generate in under 2 seconds</div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Face p={people.arjun} /> Arjun Mehta
              </span>
              <span>Engineering team</span>
              <span>Due 31 December</span>
            </div>
          </div>
          <Pill className="bg-success/15 text-success">On track</Pill>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="lp-bar h-full rounded-full bg-amber-500 transition-[width] duration-1000 ease-out"
              style={{ width: `${play ? pct : 0}%` }}
            />
          </div>
          <span key={pct} className="lp-pop inline-block w-10 text-right text-[13px] font-semibold tabular-nums">{pct}%</span>
        </div>
        <div className="mt-1.5 text-[11.5px] text-muted-foreground">
          {done} of {linked.length} linked issues done
        </div>
      </div>
      <div className="border-t border-border">
        {linked.map((i) => (
          <IssueRow key={i.id} issue={i} flash={i.id === "ENG-142" && step >= 1} />
        ))}
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- issues: cycle board */

type Card = { id: string; title: string; who: keyof typeof people; priority: Issue["priority"] };

export function IssuesBoard({ play }: { play: boolean }) {
  const step = useSequence(play, [1000]);
  const moving: Card = { id: "ENG-151", title: "Carrier webhook retries", who: "rohan", priority: "HIGH" };
  const cols: { state: "todo" | "progress" | "done"; cards: Card[] }[] = [
    {
      state: "todo",
      cards: [
        { id: "ENG-155", title: "Time-zone aware reminders", who: "sana", priority: "MEDIUM" },
        { id: "ENG-156", title: "Export review results", who: "priya", priority: "NONE" },
      ],
    },
    {
      state: "progress",
      cards: [
        ...(step >= 1 ? [] : [moving]),
        { id: "ENG-147", title: "Bulk-assign from cycle view", who: "priya", priority: "MEDIUM" },
      ],
    },
    {
      state: "done",
      cards: [
        ...(step >= 1 ? [moving] : []),
        { id: "ENG-142", title: "GST summary cut off on A4", who: "sana", priority: "URGENT" },
        { id: "ENG-128", title: "PDF worker pool", who: "arjun", priority: "HIGH" },
      ],
    },
  ];
  const doneCount = 9 + step;
  return (
    <Frame label="A cycle board with Todo, In progress and Done columns. ENG-151 moves to Done and the cycle's progress goes up.">
      <PanelHeader
        title="Cycle 24"
        sub="Engineering, 2 to 15 December"
        right={
          <div className="flex w-36 items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div className="lp-bar h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${(doneCount / 14) * 100}%` }} />
            </div>
            <span key={doneCount} className="lp-pop inline-block text-[12px] font-semibold tabular-nums">
              {doneCount}/14
            </span>
          </div>
        }
      />
      <div className="grid min-h-[340px] grid-cols-3 gap-3 bg-surface p-3">
        {cols.map((c) => (
          <div key={c.state} className="min-w-0">
            <div className="mb-2 flex items-center gap-1.5 px-1 text-[12px]">
              <StatusIcon state={STATES[c.state]} />
              <span className="font-medium">{STATES[c.state].name}</span>
              <span className="tabular-nums text-muted-foreground">{c.cards.length}</span>
            </div>
            <div className="space-y-2">
              {c.cards.map((card) => {
                const arrived = step >= 1 && card.id === moving.id;
                return (
                  <div
                    key={card.id}
                    className={cn(
                      "rounded-lg border border-border bg-card p-2.5 shadow-sm",
                      arrived && "lp-swap ring-2 ring-primary/40",
                    )}
                  >
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="tabular-nums">{card.id}</span>
                      <PriorityIcon priority={card.priority} />
                    </div>
                    <div className="mt-1 line-clamp-2 text-[12px] font-medium leading-snug">{card.title}</div>
                    <div className="mt-2 flex justify-end">
                      <Face p={people[card.who]} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {step >= 1 && (
        <Toast>
          <span>
            <span className="font-medium">Rohan Das</span> moved ENG-151 to Done
          </span>
        </Toast>
      )}
    </Frame>
  );
}

/* ---------------------------------------------------------------- reviews */

const FEEDBACK =
  "Keep pairing with Rohan on the carrier work. Next week, try splitting PRs smaller so reviews land the same day.";

export function ReviewPanel({ play }: { play: boolean }) {
  const typing = useTypewriter(play, FEEDBACK);
  const step = useSequence(typing.done, [350, 1100]);
  const rating = step >= 1 ? 4 : null;
  return (
    <Frame label="A manager writing a weekly review for Sana Qureshi: the feedback is typed, a rating of 4, exceeds expectations, is chosen, and the review is submitted.">
      <PanelHeader
        title="Manager review"
        sub="Sana Qureshi, week of 30 November"
        right={<Face p={people.sana} size="sm" />}
      />
      <div className="space-y-4 px-5 py-4">
        <div>
          <div className="text-[12px] font-medium text-muted-foreground">What went well</div>
          <div className="mt-1.5 rounded-md border border-border bg-surface px-3 py-2 text-[13px] leading-[1.55]">
            Found the A4 page-break bug before the client did, and shipped the regression test with the fix.
          </div>
        </div>
        <div>
          <div className="text-[12px] font-medium text-muted-foreground">Feedback</div>
          <div className="mt-1.5 min-h-[64px] rounded-md border border-primary/50 bg-surface px-3 py-2 text-[13px] leading-[1.55] ring-2 ring-primary/15">
            {typing.shown}
            {!typing.done && <span className="lp-caret ml-px inline-block h-[1.1em] w-[2px] translate-y-[3px] bg-foreground" />}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-muted-foreground">Rating</span>
            <span className={cn("font-semibold text-rose-500 transition-opacity", rating ? "opacity-100" : "opacity-0")}>
              {RATING_LABELS[4]}
            </span>
          </div>
          <div className="mt-1.5 grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className={cn(
                  "rounded-md border py-2 text-center text-[13px] font-semibold tabular-nums transition-colors duration-300",
                  rating === n
                    ? "lp-pop border-rose-500 bg-rose-500 text-white"
                    : rating && n < rating
                      ? "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300"
                      : "border-border text-muted-foreground",
                )}
              >
                {n}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3 text-[12.5px]">
        <span className="rounded-md px-3 py-1.5 text-muted-foreground">Save draft</span>
        <span className="rounded-md bg-primary px-3 py-1.5 font-medium text-primary-foreground">Submit review</span>
      </div>
      {step >= 2 && <Toast className="bottom-16 right-4">Review submitted</Toast>}
    </Frame>
  );
}

/* ---------------------------------------------------------------- recognition */

export function RecognitionFeed({ play }: { play: boolean }) {
  const step = useSequence(play, [700]);
  const posts: { from: Member; to: Member; title: string; note?: string; when: string; fresh?: boolean }[] = [
    ...(step >= 1
      ? [
          {
            from: people.priya,
            to: people.rohan,
            title: "Carrier retries live a week early",
            note: "Nobody asked him to load-test against all three carriers. He did it anyway.",
            when: "Just now",
            fresh: true,
          },
        ]
      : []),
    { from: people.arjun, to: people.sana, title: "Caught the GST page break before the client did", when: "2h ago" },
    { from: people.meera, to: people.arjun, title: "A patient walkthrough of the new quotation flow", when: "Yesterday" },
  ];
  const board = [
    { p: people.sana, n: 12 },
    { p: people.rohan, n: step >= 1 ? 10 : 9 },
    { p: people.arjun, n: 7 },
  ];
  return (
    <Frame label="The recognition feed: Priya recognises Rohan, the post appears at the top and he moves up the month's tally.">
      <PanelHeader
        title="Recognition"
        sub="Shared with the team feed"
        right={
          <span className="flex items-center gap-1 rounded-md bg-violet-600 px-2.5 py-1.5 text-[12px] font-medium text-white">
            <Sparkles className="h-3.5 w-3.5" /> Recognize someone
          </span>
        }
      />
      <div className="min-h-[300px] divide-y divide-border">
        {posts.map((r) => (
          <div key={r.title} className={cn("px-5 py-4", r.fresh && "lp-swap bg-violet-500/[0.06]")}>
            <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
              <Face p={r.from} />
              <span className="font-medium text-foreground">{r.from.name}</span>
              recognized
              <Face p={r.to} />
              <span className="font-medium text-foreground">{r.to.name}</span>
              <span className="ml-auto">{r.when}</span>
            </div>
            <div className="mt-2 flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
              <div>
                <div className="text-[14px] font-semibold leading-snug">{r.title}</div>
                {r.note && <p className="mt-1 text-[13px] leading-[1.5] text-muted-foreground">{r.note}</p>}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-4 border-t border-border bg-surface px-5 py-3 text-[12px]">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Trophy className="h-3.5 w-3.5 text-amber-500" /> Most recognized this month
        </span>
        {board.map((b) => (
          <span key={b.p.id} className="flex items-center gap-1.5">
            <Face p={b.p} />
            <span key={b.n} className="lp-pop inline-block font-semibold tabular-nums">{b.n}</span>
          </span>
        ))}
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- business: invoice */

export function InvoicePreview({ play }: { play: boolean }) {
  const lines = [
    { item: "Shipment tracking dashboard: design and build", qty: 1, rate: 180000 },
    { item: "Carrier API integration, per carrier", qty: 3, rate: 31500 },
    { item: "Support retainer, December", qty: 1, rate: 25500 },
  ];
  const subtotal = lines.reduce((s, l) => s + l.qty * l.rate, 0);
  const gst = Math.round(subtotal * 0.18);
  const total = subtotal + gst;
  const paid = 200000;
  const step = useSequence(play, [150, 450, 750, 1400]);
  const outstanding = useCountTo(step >= 4, total, total - paid);
  const flow = [
    { name: "Proposal", detail: "Approved" },
    { name: "Quotation", detail: "Accepted" },
    { name: "Invoice", detail: "Sent 1 Dec" },
    { name: "Payment", detail: step >= 4 ? "Part paid" : "Awaiting" },
  ];

  return (
    <Frame
      label={`From proposal to payment for Kestrel Logistics: invoice INV-2026-0148 for ${inr(total)}, with a payment of ${inr(paid)} recorded and ${inr(total - paid)} outstanding.`}
    >
      {/* The document trail: a real sequence, so it is numbered. */}
      <ol className="grid grid-cols-4 border-b border-border">
        {flow.map((f, i) => {
          const on = step >= i + 1;
          return (
            <li key={f.name} className={cn("relative px-3 py-3 md:px-4", i > 0 && "border-l border-border")}>
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10.5px] font-semibold transition-colors duration-300",
                    on ? "bg-teal-500 text-white" : "border border-border text-muted-foreground",
                  )}
                >
                  {on ? <Check className="lp-pop h-3 w-3" strokeWidth={3} /> : i + 1}
                </span>
                <span className={cn("truncate text-[12.5px] font-medium", !on && "text-muted-foreground")}>{f.name}</span>
              </div>
              <div className="mt-0.5 hidden pl-7 text-[11px] text-muted-foreground sm:block">{f.detail}</div>
              <span
                className="lp-bar absolute inset-x-0 bottom-0 h-0.5 origin-left bg-teal-500 transition-transform duration-500"
                style={{ transform: `scaleX(${on ? 1 : 0})` }}
              />
            </li>
          );
        })}
      </ol>
      <div className="bg-surface p-4 md:p-6">
        {/* The document stays paper-white in both themes, like the PDF it becomes. */}
        <div className="rounded-md bg-white p-5 text-[12px] text-neutral-800 shadow-sm md:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded bg-teal-600 text-[11px] font-semibold text-white">KL</span>
                <span className="text-[14px] font-semibold text-neutral-900">Kestrel Labs</span>
              </div>
              <div className="mt-2 leading-relaxed text-neutral-500">
                Andheri East, Mumbai 400069
                <br />
                GSTIN 27AAKCK4120M1Z5
              </div>
            </div>
            <div className="text-right">
              <div className="text-[18px] font-semibold tracking-tight text-neutral-900">Tax invoice</div>
              <div className="mt-1 text-neutral-500">INV-2026-0148</div>
              <div className="text-neutral-500">Due 15 Dec 2026</div>
            </div>
          </div>
          <div className="mt-5 text-neutral-500">Billed to</div>
          <div className="font-medium text-neutral-900">Kestrel Logistics Pvt Ltd</div>
          <table className="mt-4 w-full border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-left text-neutral-500">
                <th className="py-2 font-normal">Item</th>
                <th className="py-2 text-right font-normal">Qty</th>
                <th className="hidden py-2 text-right font-normal sm:table-cell">Rate</th>
                <th className="py-2 text-right font-normal">Amount</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {lines.map((l) => (
                <tr key={l.item} className="border-b border-neutral-100">
                  <td className="py-2 pr-3">{l.item}</td>
                  <td className="py-2 text-right">{l.qty}</td>
                  <td className="hidden py-2 text-right sm:table-cell">{inr(l.rate)}</td>
                  <td className="py-2 text-right">{inr(l.qty * l.rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ml-auto mt-3 w-full max-w-[240px] space-y-1 tabular-nums">
            <div className="flex justify-between text-neutral-600">
              <span>Subtotal</span>
              <span>{inr(subtotal)}</span>
            </div>
            <div className="flex justify-between text-neutral-600">
              <span>IGST 18%</span>
              <span>{inr(gst)}</span>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-1.5 text-[13px] font-semibold text-neutral-900">
              <span>Total</span>
              <span>{inr(total)}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex min-h-[46px] flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 text-[12.5px]">
        <span className="text-muted-foreground">
          {step >= 4 ? (
            <span className="lp-rise inline-block">
              Payment of <span className="font-semibold tabular-nums text-foreground">{inr(paid)}</span> recorded on 4 Dec
            </span>
          ) : (
            "No payments yet"
          )}
        </span>
        <span>
          Outstanding <span className="font-semibold tabular-nums">{inr(outstanding)}</span>
        </span>
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- admin: app access */

export function AccessPanel({ play }: { play: boolean }) {
  const step = useSequence(play, [900]);
  const apps = ["Engineering", "Business", "Admin"] as const;
  const rows: { who: Member; role: string; access: boolean[] }[] = [
    { who: people.priya, role: "Owner", access: [true, true, true] },
    { who: people.arjun, role: "Admin", access: [true, true, false] },
    { who: people.sana, role: "Member", access: [true, false, false] },
    { who: people.rohan, role: "Member", access: [true, step >= 1, false] },
    { who: people.meera, role: "Finance", access: [false, true, false] },
  ];
  return (
    <Frame label="An access table: five people, with ticks showing which of the Engineering, Business and Admin apps each can open. Rohan is given Business access.">
      <PanelHeader
        title="App access"
        right={
          <span className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[12px] text-muted-foreground">
            <Plus className="h-3 w-3" /> Invite a member
          </span>
        }
      />
      <table className="w-full text-[12.5px]">
        <thead>
          <tr className="border-b border-border text-muted-foreground">
            <th className="px-5 py-2 text-left font-normal">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" /> Person
              </span>
            </th>
            {apps.map((a) => (
              <th key={a} className="px-2 py-2 text-center font-normal">
                {a}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.who.id} className={cn("border-b border-border/60 last:border-0", r.who.id === people.rohan.id && step >= 1 && "lp-flash")}>
              <td className="px-5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <Face p={r.who} size="sm" />
                  <div>
                    <div className="font-medium">{r.who.name}</div>
                    <div className="text-[11px] text-muted-foreground">{r.role}</div>
                  </div>
                </div>
              </td>
              {r.access.map((on, i) => (
                <td key={apps[i]} className="px-2 py-2.5 text-center">
                  <span
                    key={String(on)}
                    className={cn(
                      "inline-grid h-4 w-4 place-items-center rounded border",
                      on ? "border-primary bg-primary text-primary-foreground" : "border-foreground/25",
                      on && r.who.id === people.rohan.id && i === 1 && "lp-pop",
                    )}
                  >
                    {on && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex min-h-[44px] items-center gap-2 border-t border-border bg-surface px-5 py-3 text-[12px] text-muted-foreground">
        <Settings className="h-3.5 w-3.5 shrink-0" />
        {step >= 1 ? (
          <span className="lp-rise">
            <span className="font-medium text-foreground">Rohan Das</span> can now open Business from his app switcher.
          </span>
        ) : (
          "Each person lands in the app they use most."
        )}
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- business: clients */

const CLIENT_TINTS = ["bg-teal-600", "bg-sky-600", "bg-amber-600", "bg-rose-600", "bg-violet-600"];

export function ClientsPanel({ play }: { play: boolean }) {
  const step = useSequence(play, [900]);
  const clients = [
    ...(step >= 1 ? [{ name: "Tidewater Exports", contact: "Neha Joshi", docs: "No documents yet", owed: 0, fresh: true }] : []),
    { name: "Kestrel Logistics Pvt Ltd", contact: "Ananya Rao", docs: "1 proposal, 1 quotation, 2 invoices", owed: 154000 },
    { name: "Harbour Freight Co.", contact: "Vikram Shah", docs: "3 invoices", owed: 0 },
    { name: "Monsoon Foods LLP", contact: "Farah Khan", docs: "1 quotation, 1 invoice", owed: 41300 },
    { name: "Saffron Health", contact: "Dev Menon", docs: "1 proposal", owed: 0 },
  ];
  return (
    <Frame label="The clients list with what each client has been sent and still owes. A new client, Tidewater Exports, is added.">
      <PanelHeader
        title="Clients"
        sub={`${clients.length} clients`}
        right={
          <span className="flex items-center gap-1 rounded-md bg-teal-600 px-2.5 py-1.5 text-[12px] font-medium text-white">
            <Plus className="h-3.5 w-3.5" /> New client
          </span>
        }
      />
      <div className="divide-y divide-border">
        {clients.map((c, i) => (
          <div key={c.name} className={cn("flex items-center gap-3 px-5 py-3", "fresh" in c && "lp-swap bg-teal-500/[0.07]")}>
            <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-md text-[11px] font-semibold text-white", CLIENT_TINTS[i % CLIENT_TINTS.length])}>
              {c.name.split(" ").slice(0, 2).map((w) => w[0]).join("")}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium">{c.name}</div>
              <div className="truncate text-[11.5px] text-muted-foreground">
                {c.contact}. {c.docs}
              </div>
            </div>
            <div className="text-right text-[12px]">
              {c.owed > 0 ? (
                <>
                  <div className="font-semibold tabular-nums">{inr(c.owed)}</div>
                  <div className="text-[11px] text-muted-foreground">outstanding</div>
                </>
              ) : (
                <span className="text-muted-foreground">Nothing due</span>
              )}
            </div>
          </div>
        ))}
      </div>
      {step >= 1 && <Toast>Client added</Toast>}
    </Frame>
  );
}

/* ---------------------------------------------------------------- business: quotation to invoice */

export function QuotePanel({ play }: { play: boolean }) {
  const step = useSequence(play, [800, 1800]);
  const status = step >= 1 ? { label: "Accepted", cls: "bg-success/15 text-success" } : { label: "Sent", cls: "bg-info/15 text-info" };
  const lines = [
    { item: "Shipment tracking dashboard: design and build", amt: 180000 },
    { item: "Carrier API integration, 3 carriers", amt: 94500 },
    { item: "Support retainer, December", amt: 25500 },
  ];
  const subtotal = lines.reduce((s, l) => s + l.amt, 0);
  return (
    <Frame label="Quotation QUO-2026-058 for Kestrel Logistics is accepted, then turned into invoice INV-2026-0148 in one step.">
      <PanelHeader
        title="QUO-2026-058"
        sub="Kestrel Logistics Pvt Ltd, from the Standard quotation template"
        right={
          <Pill key={status.label} className={cn("lp-pop", status.cls)}>
            {status.label}
          </Pill>
        }
      />
      <div className="px-5 py-4">
        <div className="space-y-2 text-[12.5px]">
          {lines.map((l) => (
            <div key={l.item} className="flex justify-between gap-4">
              <span className="text-foreground/85">{l.item}</span>
              <span className="tabular-nums">{inr(l.amt)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-border pt-2 text-muted-foreground">
            <span>IGST 18%</span>
            <span className="tabular-nums">{inr(subtotal * 0.18)}</span>
          </div>
          <div className="flex justify-between text-[13.5px] font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{inr(subtotal * 1.18)}</span>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11.5px] text-muted-foreground">
          <span>Valid until 31 Dec 2026</span>
          <span>Sent to ananya@kestrel-logistics.in</span>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border bg-surface px-5 py-3 text-[12.5px]">
        {step >= 2 ? (
          <span className="lp-rise flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-teal-600" />
            Invoice <span className="font-semibold">INV-2026-0148</span> created
          </span>
        ) : (
          <span className="text-muted-foreground">Proposal PRO-2026-031 approved on 24 Nov</span>
        )}
        <span
          className={cn(
            "flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium transition-colors",
            step >= 1 ? "bg-teal-600 text-white" : "border border-border text-muted-foreground",
            step === 1 && "ring-4 ring-teal-500/25",
          )}
        >
          Convert to invoice <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
      {step >= 2 && <Toast className="right-4 top-14">Invoice created from QUO-2026-058</Toast>}
    </Frame>
  );
}

/* ---------------------------------------------------------------- business: offer letter */

export function OfferLetterPanel({ play }: { play: boolean }) {
  const step = useSequence(play, [300, 2100]);
  return (
    <Frame label="An offer letter for Aditi Kulkarni. The authorized signatory's signature is added and the letter is sent.">
      <PanelHeader
        title="Offer letter"
        sub="Aditi Kulkarni, Frontend Engineer"
        right={
          step >= 2 ? (
            <Pill key="sent" className="lp-pop bg-info/15 text-info">
              Sent
            </Pill>
          ) : (
            <Pill className="bg-muted text-muted-foreground">Draft</Pill>
          )
        }
      />
      <div className="bg-surface p-4 md:p-6">
        <div className="rounded-md bg-white p-5 text-[12.5px] leading-[1.6] text-neutral-700 shadow-sm md:p-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded bg-teal-600 text-[11px] font-semibold text-white">KL</span>
              <span className="text-[14px] font-semibold text-neutral-900">Kestrel Labs</span>
            </div>
            <span className="text-neutral-500">8 December 2026</span>
          </div>
          <div className="mt-5 text-[16px] font-semibold text-neutral-900">Offer of employment</div>
          <p className="mt-3">Dear Aditi,</p>
          <p className="mt-2">
            We're pleased to offer you the role of <span className="font-medium text-neutral-900">Frontend Engineer</span>, starting{" "}
            <span className="font-medium text-neutral-900">5 January 2027</span>, with an annual CTC of{" "}
            <span className="font-medium text-neutral-900">{inr(1400000)}</span>.
          </p>
          <p className="mt-2">Please sign and return a copy of this letter by 18 December 2026.</p>
          <div className="mt-6 flex items-end justify-between gap-4">
            <div>
              <svg viewBox="0 0 170 50" className="h-11 w-36 text-indigo-900" aria-hidden>
                {step >= 1 && (
                  <path
                    pathLength={1}
                    className="lp-draw"
                    d="M4 36 C 14 6, 30 4, 24 34 C 21 46, 36 40, 44 24 C 50 12, 58 14, 54 30 C 52 40, 64 38, 72 26 C 78 18, 86 20, 84 32 C 83 40, 96 36, 104 22 C 110 12, 122 14, 118 30 M 112 30 C 130 28, 150 26, 166 22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </svg>
              <div className="border-t border-neutral-300 pt-1 text-[11.5px]">
                <div className="font-medium text-neutral-900">Priya Nair</div>
                <div className="text-neutral-500">Head of Engineering, authorized signatory</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {step >= 2 && <Toast>Offer letter sent to Aditi Kulkarni</Toast>}
    </Frame>
  );
}

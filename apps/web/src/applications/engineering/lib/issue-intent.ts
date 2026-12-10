/**
 * Turns one spoken or typed sentence into New-issue fields, on the device, with no network call:
 *
 *   "Checkout fails on Safari, assign to Karan, high priority, due Friday, label bug"
 *   -> title "Checkout fails on Safari", assignee Karan, HIGH, next Friday, label Bug
 *
 * It only ever picks people, teams, labels, projects and cycles that exist in the organization
 * (passed in as `ctx`), and removes the phrases it understood from the title. Anything it can't
 * place stays in the title, so nothing the user said is lost. The server's AI step
 * (POST /issues/draft) can refine the title afterwards; see issue-quick-fill.tsx for the merge.
 *
 * Kept free of React and imports so it can be unit-tested and reused.
 */

export type IntentPriority = "NONE" | "URGENT" | "HIGH" | "MEDIUM" | "LOW";

export interface IntentContext {
  people: { id: string; firstName: string; lastName: string }[];
  meId?: string | null;
  teams: { id: string; key: string; name: string }[];
  labels: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  cycles: { id: string; number: number; name: string | null; state?: string; startsAt?: string }[];
}

export interface IssueIntent {
  title: string;
  description?: string;
  teamId?: string;
  assigneeId?: string;
  priority?: IntentPriority;
  labelIds: string[];
  projectId?: string;
  cycleId?: string;
  /** Local date, YYYY-MM-DD. */
  dueDate?: string;
  estimate?: number;
  /** Names the user said that match nobody in the organization ("assign to Rakesh"). */
  unknownPeople: string[];
}

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];
const NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fifteen: 15,
  twenty: 20,
  a: 1,
  an: 1,
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const num = (s: string) => (/^\d+$/.test(s) ? Number(s) : NUMBER_WORDS[s.toLowerCase()]);

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Resolves a spoken date phrase relative to `now`. Returns YYYY-MM-DD or undefined. */
export function resolveDate(phrase: string, now: Date): string | undefined {
  const p = norm(phrase).replace(/^(the|this)\s+(?=\d)/, "");
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (/^(today|tonight|eod|end of (the )?day)$/.test(p)) return ymd(today);
  if (/^tomorrow$/.test(p)) return ymd(addDays(today, 1));
  if (/^(the )?day after tomorrow$/.test(p)) return ymd(addDays(today, 2));
  if (/^(eow|end of (the )?week|this weekend|the weekend)$/.test(p)) {
    return ymd(addDays(today, (5 - today.getDay() + 7) % 7)); // this Friday (today if Friday)
  }
  if (/^(eom|end of (the )?month)$/.test(p)) {
    return ymd(new Date(today.getFullYear(), today.getMonth() + 1, 0));
  }
  if (/^next week$/.test(p)) return ymd(addDays(today, (1 - today.getDay() + 7) % 7 || 7));
  if (/^next month$/.test(p)) return ymd(new Date(today.getFullYear(), today.getMonth() + 1, 1));

  let m = p.match(/^in (\d+|[a-z]+) (day|days|week|weeks)$/);
  if (m) {
    const n = num(m[1]);
    if (n !== undefined) return ymd(addDays(today, m[2].startsWith("week") ? n * 7 : n));
  }

  m = p.match(/^(this |next |coming )?(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)[a-z]*$/);
  if (m) {
    const target = WEEKDAYS.findIndex((w) => w.startsWith(m![2].slice(0, 3)));
    let diff = (target - today.getDay() + 7) % 7;
    if (diff === 0) diff = 7; // "Friday" said on a Friday means next week's
    // "next Friday" = Friday of next week (as in Todoist): push a week when the nearest
    // Friday still falls in this week (weeks end on Sunday).
    const daysLeftThisWeek = (7 - today.getDay()) % 7;
    if (m[1]?.trim() === "next" && diff <= daysLeftThisWeek) diff += 7;
    return ymd(addDays(today, diff));
  }

  // 15th, 15th of december, 15 dec, december 15, dec 15th, 15/12, 15-12-2026, 2026-12-15
  m = p.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return valid(+m[1], +m[2] - 1, +m[3]);
  m = p.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/);
  if (m) return future(+m[1], +m[2] - 1, m[3] ? fullYear(+m[3]) : undefined, today);
  const monthIdx = (s: string) => MONTHS.findIndex((mo) => mo.startsWith(s.slice(0, 3)));
  m = p.match(/^(\d{1,2})(?:st|nd|rd|th)?(?: of)? ([a-z]{3,9})(?: (\d{4}))?$/);
  if (m && monthIdx(m[2]) >= 0)
    return future(+m[1], monthIdx(m[2]), m[3] ? +m[3] : undefined, today);
  m = p.match(/^([a-z]{3,9}) (\d{1,2})(?:st|nd|rd|th)?(?: (\d{4}))?$/);
  if (m && monthIdx(m[1]) >= 0)
    return future(+m[2], monthIdx(m[1]), m[3] ? +m[3] : undefined, today);
  m = p.match(/^(\d{1,2})(?:st|nd|rd|th)$/);
  if (m) {
    const day = +m[1];
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), day);
    return day >= today.getDate()
      ? valid(today.getFullYear(), today.getMonth(), day)
      : valid(thisMonth.getFullYear(), today.getMonth() + 1, day);
  }
  return undefined;

  function fullYear(y: number) {
    return y < 100 ? 2000 + y : y;
  }
  function valid(y: number, mo: number, d: number) {
    const date = new Date(y, mo, d);
    return date.getDate() === d ? ymd(date) : undefined;
  }
  function future(d: number, mo: number, y: number | undefined, t: Date) {
    if (y !== undefined) return valid(y, mo, d);
    const thisYear = new Date(t.getFullYear(), mo, d);
    return valid(thisYear < t ? t.getFullYear() + 1 : t.getFullYear(), mo, d);
  }
}

const DATE_WORDS =
  "today|tonight|tomorrow|(?:the )?day after tomorrow|eod|eow|eom|end of (?:the )?(?:day|week|month)|" +
  "(?:this |the )?weekend|next week|next month|in (?:\\d+|[a-z]+) (?:days?|weeks?)|" +
  "(?:this |next |coming )?(?:sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?|" +
  "\\d{4}-\\d{1,2}-\\d{1,2}|\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?|" +
  "(?:the )?\\d{1,2}(?:st|nd|rd|th)?(?: of)? (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?: \\d{4})?|" +
  "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \\d{1,2}(?:st|nd|rd|th)?(?: \\d{4})?|" +
  "(?:the )?\\d{1,2}(?:st|nd|rd|th)";

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Collapses spacing and drops connectors left dangling once their phrase was removed. */
function tidy(s: string): string {
  let t = s
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,;:])(?:\s*[,;:.])+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  const lead = /^(?:[,.;:\s-]+|(?:and|also|with|please|then|so)\b|to\s+)+/i;
  const trail = /(?:[,;:\s-]+|\b(?:and|also|with|please|then|which is|that is))+$/i;
  for (let i = 0; i < 3; i++) t = t.replace(lead, "").replace(trail, "").trim();
  return t;
}

/** Parses the sentence. `now` is injectable for tests. */
export function parseIssueIntent(input: string, ctx: IntentContext, now = new Date()): IssueIntent {
  const text = input.replace(/\s+/g, " ").trim();
  const result: IssueIntent = { title: "", labelIds: [], unknownPeople: [] };
  if (!text) return result;

  // Spans of `text` the parser understood; removed from the title at the end.
  const spans: [number, number][] = [];
  const taken = (s: number, e: number) => spans.some(([a, b]) => s < b && e > a);
  /** Finds the first match not overlapping an earlier one; marks it taken unless keep=true. */
  const find = (re: RegExp, keep = false) => {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    for (const m of text.matchAll(g)) {
      const s = m.index!;
      const e = s + m[0].length;
      if (!taken(s, e)) {
        if (!keep) spans.push([s, e]);
        return m;
      }
    }
    return null;
  };

  // --- lead-in: "create a new high priority bug for …" -------------------------------------
  const lead = find(
    // Only a command plus an issue word ("create a bug", "new ticket"): "Add dark mode" is a title.
    /^(?:hey\s+\w+[,\s]+)?(?:please\s+)?(?:(?:create|add|open|file|log|make|raise|new)\s+)(?:me\s+)?(?:a\s+|an\s+)?(?:new\s+)?(bug|feature|improvement|task|issue|ticket|story)\b\s*(?:(?:about|called|titled|named|saying|that says)\b\s*)?[:,-]?\s*/i,
  );
  const leadType = lead?.[1]?.toLowerCase();

  // --- people ----------------------------------------------------------------------------
  const people = ctx.people.map((p) => ({
    id: p.id,
    full: norm(`${p.firstName} ${p.lastName}`),
    first: norm(p.firstName),
    last: norm(p.lastName),
  }));
  const personNamed = (said: string) => {
    const s = norm(said);
    const exact = people.filter((p) => p.full === s);
    if (exact.length === 1) return exact[0].id;
    const first = people.filter((p) => p.first === s);
    if (first.length === 1) return first[0].id;
    const last = people.filter((p) => p.last === s);
    if (last.length === 1) return last[0].id;
    return undefined;
  };
  const namePattern = people
    .flatMap((p) => [p.full, p.first, p.last])
    .filter((n, i, all) => n.length > 1 && all.indexOf(n) === i)
    .sort((a, b) => b.length - a.length)
    .map(esc)
    .join("|");

  const assignVerb = String.raw`(?:assign(?:ed)?(?:\s+(?:it|this))?\s+to|assignee\s*(?:is|:)?|give\s+(?:it|this)\s+to|owner\s+(?:is|:)|for)`;
  const me = find(
    new RegExp(
      String.raw`\b(?:assign(?:ed)?(?:\s+(?:it|this))?\s+to|give\s+(?:it|this)\s+to|assignee\s*(?:is|:)?)\s+(?:me|myself)\b`,
      "i",
    ),
  );
  if (me && ctx.meId) result.assigneeId = ctx.meId;
  if (!result.assigneeId && namePattern) {
    const m =
      // Not a possessive: "a report for Sneha's team" is about Sneha, not for her to do.
      find(new RegExp(String.raw`\b${assignVerb}\s+(${namePattern})\b(?!['’]s)`, "i")) ??
      find(new RegExp(String.raw`@(${namePattern})\b`, "i"));
    if (m) result.assigneeId = personNamed(m[1]);
  }
  if (!result.assigneeId) {
    // Said a name we don't know: report it instead of guessing.
    const m = find(
      new RegExp(
        String.raw`\b(?:assign(?:ed)?(?:\s+(?:it|this))?\s+to|give\s+(?:it|this)\s+to)\s+([a-z][\w'-]*)`,
        "i",
      ),
    );
    if (m && !/^(me|myself|the|a|an)$/i.test(m[1])) result.unknownPeople.push(m[1]);
  }

  // --- priority ----------------------------------------------------------------------------
  const PRIORITY: Record<string, IntentPriority> = {
    urgent: "URGENT",
    critical: "URGENT",
    highest: "URGENT",
    blocker: "URGENT",
    asap: "URGENT",
    high: "HIGH",
    important: "HIGH",
    medium: "MEDIUM",
    normal: "MEDIUM",
    moderate: "MEDIUM",
    low: "LOW",
    minor: "LOW",
    lowest: "LOW",
    p0: "URGENT",
    p1: "HIGH",
    p2: "MEDIUM",
    p3: "LOW",
    p4: "LOW",
    none: "NONE",
    no: "NONE",
  };
  const pri =
    find(
      /\b(?:with\s+|at\s+|set\s+)?(?:priority|prio)\s*(?:is\s+|of\s+|to\s+|:\s*|level\s+)?(urgent|critical|highest|high|medium|normal|moderate|low|lowest|none|p[0-4]|[0-4])\b/i,
    ) ??
    find(
      /\b(?:with\s+|at\s+|as\s+|is\s+)?(?:an?\s+)?(urgent|critical|highest|high|medium|normal|moderate|low|lowest|no)[\s-]+(?:priority|prio)\b/i,
    ) ??
    find(/\b(p[0-4])\b/i) ??
    find(/(?:^|[\s,])(urgent(?:ly)?|asap|critical|a blocker|it'?s blocking)\b/i);
  if (pri) {
    const word = pri[1]
      .toLowerCase()
      .replace(/ly$/, "")
      .replace(/^a /, "")
      .replace(/^it'?s blocking$/, "blocker");
    result.priority = PRIORITY[word] ?? (/^[0-4]$/.test(word) ? PRIORITY[`p${word}`] : undefined);
  }

  // --- due date ------------------------------------------------------------------------------
  const due =
    find(
      new RegExp(
        String.raw`\b(?:due|by|before|deadline(?:\s+is)?|until|no later than|for)\s+(?:on\s+)?(${DATE_WORDS})\b`,
        "i",
      ),
    ) ??
    find(new RegExp(String.raw`\b(by\s+)?(end of (?:the )?(?:day|week|month)|eod|eow|eom)\b`, "i"));
  if (due) result.dueDate = resolveDate(due[due.length - 1] ?? due[1], now);

  // --- estimate ------------------------------------------------------------------------------
  const est =
    find(
      /\b(?:estimate(?:d)?(?:\s+(?:at|of|is))?|size)\s+(\d+|one|two|three|five|eight|thirteen)\s*(?:points?|pts?)?\b/i,
    ) ?? find(/\b(\d+|one|two|three|five|eight|thirteen)\s*(?:story\s+)?(?:points?|pts?)\b/i);
  if (est) {
    const n = num(est[1]);
    if (n !== undefined && n <= 100) result.estimate = n;
  }

  // --- team ----------------------------------------------------------------------------------
  const teamPattern = ctx.teams
    .flatMap((t) => [norm(t.name), t.key.toLowerCase()])
    .sort((a, b) => b.length - a.length)
    .map(esc)
    .join("|");
  if (teamPattern) {
    const m =
      find(
        new RegExp(
          String.raw`\b(?:in|for|on|to|under)\s+(?:the\s+)?(${teamPattern})\s+team\b`,
          "i",
        ),
      ) ?? find(new RegExp(String.raw`\bteam\s*(?:is\s+|:\s*)?(${teamPattern})\b`, "i"));
    if (m) {
      const said = norm(m[1]);
      result.teamId = ctx.teams.find(
        (t) => norm(t.name) === said || t.key.toLowerCase() === said,
      )?.id;
    }
  }

  // --- project -------------------------------------------------------------------------------
  const projectPattern = ctx.projects
    .map((p) => esc(norm(p.name)))
    .sort((a, b) => b.length - a.length)
    .join("|");
  if (projectPattern) {
    const m =
      find(
        new RegExp(
          String.raw`\b(?:in|for|on|to|under|part of)\s+(?:the\s+)?(${projectPattern})\s+project\b`,
          "i",
        ),
      ) ?? find(new RegExp(String.raw`\bproject\s*(?:is\s+|:\s*)?(${projectPattern})\b`, "i"));
    if (m) result.projectId = ctx.projects.find((p) => norm(p.name) === norm(m[1]))?.id;
  }

  // --- cycle ---------------------------------------------------------------------------------
  const cyc =
    find(
      /\b(?:in|for|to|into|add (?:it )?to)\s+(?:the\s+)?(current|this|active|next|upcoming)\s+(?:cycle|sprint)\b/i,
    ) ?? find(/\b(?:cycle|sprint)\s+(\d+)\b/i);
  if (cyc && ctx.cycles.length) {
    const w = cyc[1].toLowerCase();
    const upcoming = ctx.cycles
      .filter((c) => (c.state ?? "").toLowerCase() === "upcoming")
      .sort((a, b) => (a.startsAt ?? "").localeCompare(b.startsAt ?? ""));
    const active = ctx.cycles.find((c) => (c.state ?? "").toLowerCase() === "active");
    result.cycleId = /^\d+$/.test(w)
      ? ctx.cycles.find((c) => c.number === Number(w))?.id
      : w === "next" || w === "upcoming"
        ? upcoming[0]?.id
        : active?.id;
  }

  // --- labels: explicit ("label bug", "tagged as frontend") are removed from the title;
  //     a label name used in the sentence ("fix the login bug") is added but stays in it. ----
  const labelPattern = ctx.labels
    .map((l) => esc(norm(l.name)))
    .sort((a, b) => b.length - a.length)
    .join("|");
  if (labelPattern) {
    const labelNamed = (s: string) => ctx.labels.find((l) => norm(l.name) === norm(s))?.id;
    const add = (id?: string) => id && !result.labelIds.includes(id) && result.labelIds.push(id);
    for (;;) {
      const m =
        find(
          new RegExp(
            String.raw`\b(?:label(?:l?ed)?|tag(?:ged)?|mark(?:ed)?)\s*(?:it\s+|this\s+)?(?:as\s+(?:an?\s+)?|with\s+)?(${labelPattern})\b`,
            "i",
          ),
        ) ??
        find(
          new RegExp(
            String.raw`\b(?:(?:it'?s|it is|this is)\s+an?|as\s+an?)\s+(${labelPattern})\b`,
            "i",
          ),
        );
      if (!m) break;
      add(labelNamed(m[1]));
    }
    if (leadType) add(labelNamed(leadType));
    for (const m of text.matchAll(new RegExp(String.raw`\b(${labelPattern})s?\b`, "gi")))
      add(labelNamed(m[1]));
  }

  // --- what's left: title, then an optional description ------------------------------------
  // Commands are read from the whole sentence first, so "Login fails. Assign to Karan" still
  // assigns Karan; only the words nobody claimed become the title and description.
  let rest = "";
  let cursor = 0;
  for (const [s, e] of [...spans].sort((a, b) => a[0] - b[0])) {
    if (s > cursor) rest += text.slice(cursor, s) + " ";
    cursor = Math.max(cursor, e);
  }
  rest = tidy(rest + text.slice(cursor));

  const split =
    rest.match(
      /^(.*?)(?:[.;,]\s*|\s+)(?:description|details|notes?|more info)\s*(?:is|are|:|-)?\s+(.+)$/i,
    ) ?? rest.match(/^(.+?[^.\s])[.!?]\s+(.{8,})$/);
  let title = split ? tidy(split[1]) : rest;
  if (split) result.description = sentence(tidy(split[2]));
  if (!title)
    title = (leadType && !/^(issue|ticket|task|story)$/.test(leadType) ? leadType : text).trim();
  result.title = sentence(title).replace(/[.]$/, "");
  if (result.title.length > 255) result.title = result.title.slice(0, 252) + "…";
  return result;
}

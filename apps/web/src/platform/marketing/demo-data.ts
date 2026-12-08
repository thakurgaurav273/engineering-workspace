import type { IssuePriority } from "@/applications/engineering/lib/issues";

/** Sample organization shown in the landing page's product pictures. Entirely fictional. */

export type Member = { id: string; name: string; initials: string };

export const people = {
  priya: { id: "u-priya", name: "Priya Nair", initials: "PN" },
  arjun: { id: "u-arjun", name: "Arjun Mehta", initials: "AM" },
  sana: { id: "u-sana", name: "Sana Qureshi", initials: "SQ" },
  rohan: { id: "u-rohan", name: "Rohan Das", initials: "RD" },
  meera: { id: "u-meera", name: "Meera Iyer", initials: "MI" },
} satisfies Record<string, Member>;
export type PersonKey = keyof typeof people;

export const STATES = {
  review: { category: "STARTED" as const, color: "#5e6ad2", position: 1, name: "In review" },
  progress: { category: "STARTED" as const, color: "#f2b938", position: 0, name: "In progress" },
  todo: { category: "UNSTARTED" as const, color: "#8a94a6", name: "Todo" },
  done: { category: "COMPLETED" as const, color: "#4cb782", name: "Done" },
};
export type StateKey = keyof typeof STATES;

export type Label = { name: string; color: string };
export const BUG: Label = { name: "Bug", color: "#eb5757" };
export const API: Label = { name: "API", color: "#26b5ce" };
export const WEB: Label = { name: "Web", color: "#bb87fc" };

export type Issue = {
  id: string;
  title: string;
  priority: IssuePriority;
  state: StateKey;
  labels?: Label[];
  assignee: PersonKey;
  due?: string;
};

export const issueGroups: { state: StateKey; issues: Issue[] }[] = [
  {
    state: "review",
    issues: [
      { id: "ENG-142", title: "Invoice PDF cuts off the GST summary on A4", priority: "URGENT", state: "review", labels: [BUG], assignee: "sana", due: "Dec 9" },
      { id: "ENG-138", title: "Rate-limit the public quotation endpoint", priority: "HIGH", state: "review", labels: [API], assignee: "arjun" },
    ],
  },
  {
    state: "progress",
    issues: [
      { id: "ENG-151", title: "Carrier webhook retries with exponential backoff", priority: "HIGH", state: "progress", labels: [API], assignee: "rohan", due: "Dec 12" },
      { id: "ENG-147", title: "Bulk-assign issues from the cycle view", priority: "MEDIUM", state: "progress", labels: [WEB], assignee: "priya" },
      { id: "ENG-133", title: "Remember the last-used filters per team", priority: "LOW", state: "progress", labels: [WEB], assignee: "meera" },
    ],
  },
  {
    state: "todo",
    issues: [
      { id: "ENG-155", title: "Check-in reminder respects the member's time zone", priority: "MEDIUM", state: "todo", assignee: "sana" },
      { id: "ENG-156", title: "Export review results to CSV", priority: "NONE", state: "todo", assignee: "priya" },
    ],
  },
];

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

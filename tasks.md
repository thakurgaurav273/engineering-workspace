# Tasks: Issues (built-in, Linear-style tracker)

Replaces the previous plan, which bolted teams and sub-issues onto My Workspace. That work
was reverted: My Workspace is again a personal list (items on my plate + items I assigned to
others), and the Linear-style features live in their own **Issues** app.

## Product rules

- **Tracker per org.** An org that has connected Linear keeps **Task Updates** exactly as
  before. Every other org gets **Issues** in that sidebar slot. `GET /issues/mode` returns
  `linear | internal`; nav items carry `tracker: "linear" | "internal"` and the shell
  filters on it. Connecting or disconnecting Linear in Settings swaps the entry.
- **Visibility.** As in Linear's default: every org member can see and edit every team's
  issues. Team membership drives "my teams" and who can manage a team (LEADs plus
  OWNER/ADMIN).
- **My Workspace** shows a read-only "Issues assigned to you" card on My Board and an
  "Issues you assigned" card on Assigned by Me. Neither card appears for orgs on Linear.

## Data model (`20261030125311_issues_tracker`)

- [x] `Team` (reused) + `issueCounter` / `cycleCounter`; `TeamMember` (LEAD | MEMBER).
- [x] `Issue`: `${team.key}-${number}` identifier, status (the team's own workflow
      state, see below), priority (No priority, Urgent..Low), estimate, due date,
      assignee, creator, project, cycle, parent (sub-issues, any depth, loop-checked),
      labels, sortOrder, lifecycle timestamps, archive, soft delete.
- [x] `IssueLabel` (workspace-wide or team-scoped), `IssueComment`, `IssueActivity`.
- [x] `Project` (status, lead, start/target, teams, progress) and `Cycle` (per team,
      numbered, non-overlapping, complete with rollover).
- [x] Dropped `WorkspaceItem.teamId` / `parentId` (both were empty).
- [x] `IssueState` (`20261030132005_issue_workflow_states`): per-team statuses with a name,
      colour and fixed category (Backlog, Unstarted, Started, Completed, Canceled). The
      category drives lifecycle timestamps, progress and "open" filters. New teams get the
      default six; a team always keeps at least one Unstarted and one Completed status.

## API (`apps/api/src/engineering/issues`)

- [x] Teams CRUD + members, labels CRUD (default Bug/Feature/Improvement seeded with the
      first team).
- [x] Issues: list (filters: team, status, priority, assignee me/none/id, creator, project,
      cycle incl. `current`, label, parent, search incl. `ENG-42`, top-level only, active
      only, archived; ordered by priority/updated/created/due/manual), detail by id or
      identifier (with sub-issues, progress, activity), create, update (field-level
      activity, team move renumbers), archive/restore, delete (detaches children),
      `GET /issues/mine`.
- [x] Comments with @mentions; notifications for assignment, status change and comments.
- [x] Projects and cycles with progress (done / non-canceled scope).
- [x] Unit tests: issues, cycles, teams.

## Web (`apps/web/src/applications/engineering`)

- [x] `shared/components/creatable-select.tsx`: API-backed searchable select that offers
      "Create <noun> "…"" when nothing matches, either directly (`create.action`) or through
      an extra step (`create.form`). Used for labels, statuses (asks for category + colour)
      and projects; reuse it for any other org-defined value.

- [x] `/issues`: views (My issues, Created by me, Active, Backlog, All), team filter,
      list grouped by status and a board (drag = status change), filters, `C` shortcut.
- [x] `/issues/[id]`: inline title/description, properties sidebar, sub-issues, activity +
      comments.
- [x] `/issues/projects`, `/issues/projects/[id]`, `/issues/cycles`, `/issues/cycles/[id]`.
- [x] `/issues/teams`: teams, members, workflow (statuses), labels.
- [x] My Workspace issues cards; tracker-aware sidebar.

## Later

- [ ] Seed demo issues in `seed-demo.ts`.
- [ ] Manual drag-reordering within a column (the API already accepts `sortOrder`).
- [ ] Issue relations (blocks / duplicates), saved views.
- [ ] Optional: import Linear issues for orgs switching to the built-in tracker.

---

# Tasks: Business document templates (PDF)

Modelled on OneHaul's admin PDF templates (HTML + placeholders, draft → publish → immutable
versions, browser and PDF previews, problems panel), adapted to our data: each document type
has a fixed variable tree built from our own records, so there is no per-template schema.

## Decisions

- Templates are org-owned (OWNER/ADMIN edit) plus platform starters (`orgId = null`,
  super admins only) that every org can copy. Built-in "Classic" starters live in code and are
  the fallback when an org has no published default.
- HTML/CSS code editor (CodeMirror) only; no visual block designer.
- Template language: LiquidJS (sandboxed: auto-escaped output, no includes, time/size limits).
  Custom formatters: `money`, `amount_in_words`, `number`, `percent`, `date_format`,
  `multiline`, `html` (rich text, active content stripped).
- Renderer: existing Puppeteer/Chromium, now with JavaScript off, assets only from allowed
  hosts (`PDF_ALLOWED_HOSTS` + upload stores + Google Fonts), timeouts, and an optional
  "Page X of Y" footer via `<meta name="page-numbers" content="bottom-right">` (Chromium
  ignores CSS @page margin boxes).
- Documents pin the template version they render with once they leave DRAFT
  (`templateVersionId`), so re-downloading an issued invoice is reproducible.

## Done

- [x] Models `DocumentTemplate` / `DocumentTemplateVersion` / `DocumentTemplateEvent`;
      `templateId` + `templateVersionId` on Invoice, Quotation, Proposal, OfferLetter
      (`20261030140000_document_templates`, additive).
- [x] API `business/document-templates`: catalog, starters, list, create (blank / built-in /
      copy), details, save draft (optimistic revision), discard, validate, preview (html/pdf,
      sample or a real document), publish (blocked on errors), rollback, default, archive,
      versions (+ version PDF), events. Permissions `document-template:read|write`.
- [x] Invoice / quotation / proposal / offer-letter preview, PDF and email use the org template
      (classic TS renderers kept only as a last-resort fallback).
- [x] Dockerfile installs Alpine Chromium + fonts and points Puppeteer at it (previously the
      container had no browser, so PDFs failed in production). Not yet verified with a build.
- [x] Error filter now forwards structured extras (`issues`, `currentRevision`) in `errors`;
      the web `ApiError` exposes them as `details`.
- [x] Web: Business → Templates list + editor (Design / Variables / Versions / Details).

## Next

- [ ] Pick a non-default template per document (columns exist; add to the edit forms).
- [ ] Payment receipts (RECEIPT type) on the same system.
- [ ] Image upload button in the editor (needs a `public_branding`-style upload type).
- [ ] Render log (count, failures, duration) like OneHaul's Overview, if needed.

---

# Tasks: Make the app match the new pricing + fix demo login

The pricing page (`apps/web/src/platform/marketing/pricing.ts`) now promises Free / Team /
Business plans with limits, but the API has **no concept of a plan**: no column, no limits, no
gating. The Business app is switched on for everyone by a global feature flag, not per org.
Everything below closes that gap.

## P0: Demo login (and every login) is broken in production

Root cause (verified on workspace.rentrik.in, 8 Dec): the browser blocks `POST
https://workspace-api.rentrik.in/auth/login` with a CORS error. The API answers with
`Access-Control-Allow-Origin: https://workspace.rentrik.in,https://loomwork.rentrik.in`, one
header holding two values, which browsers reject. `FRONTEND_URL` was set to a comma list, and
`main.ts` passes it straight to `enableCors({ origin })` as one string. The UI only shows
"Failed to fetch". **Normal sign-in and "Create org" fail the same way**, not only the demo.

- [x] Add `CORS_ORIGINS` (comma list), parsed with `.split(",").map(s => s.trim())`, used by
      `main.ts` `enableCors` and `notifications.gateway.ts` (socket.io has the same bug).
      Fall back to `FRONTEND_URL` when it's empty.
- [x] Keep `FRONTEND_URL` a **single** URL: invite links (`invitations.service.ts`),
      welcome-email login link (`users.service.ts`), logo URLs (`common/brand.ts`) and PDF
      allowed hosts (`pdf.service.ts`) all break with a comma list too.
- [x] Document `FRONTEND_URL` (single URL) and `CORS_ORIGINS` (comma list) in the root and API
      `.env.example` and `docker-compose.yml` (the web app reads neither).
- [ ] Prod env (Dokploy): `FRONTEND_URL=https://workspace.rentrik.in`,
      `CORS_ORIGINS=https://workspace.rentrik.in,https://loomwork.rentrik.in`, then redeploy.
- [ ] After deploy, confirm the demo account exists: run `node dist/scripts/seed-demo.js` in
      the API container, then click "Sign in as demo user".
- [ ] Schedule the demo re-seed (e.g. nightly in Dokploy) so visitor changes get reset.
- [x] `api` client: turn a network `TypeError` ("Failed to fetch") into a readable message
      ("Can't reach the server. Try again in a moment.").
- [ ] Prod web build has `NEXT_PUBLIC_APP_TAGLINE="Test Line"`, which shows on the sign-in
      page. Clear it or set a real tagline, then rebuild (it's inlined at build time).

## Decisions to make first

Defaults taken while building (change if you disagree): existing orgs are grandfathered to
**Team** by the migration; pending invites count as seats; on a downgrade everyone keeps
access and only adding is blocked.

- [ ] Existing orgs on launch: grandfather to Team, or start on Free?
- [ ] Do pending invites count toward the people limit? (Recommend: yes, so an org can't
      over-invite.)
- [ ] Downgrade with more people than the new limit: block the downgrade, or keep everyone
      and only block new invites? (FAQ only says "nothing is deleted".)
- [x] Custom roles on a lower plan: kept and listed, grant nothing, can't be edited; they
      apply again on upgrade. (App access rules: still to decide.)
- [ ] GST: the FAQ says GST is added to invoices. That needs a GSTIN. If Robin Labs isn't
      registered yet, change that copy before charging anyone.

## API: plans and entitlements

- [x] Migration: `enum Plan { FREE TEAM BUSINESS }`, `Organization.plan` (default FREE),
      `billingCycle` (MONTHLY/YEARLY), `planRenewsAt`, `planUpdatedAt`.
- [x] One set of plan numbers for the API and the pricing page: people 5/15/50, teams 2/∞/∞,
      non-archived issues 250/∞/∞, active goals 5/∞/∞, history 90 days/full/full, plus
      features per plan. Not a `packages/` import, because the API Docker image builds from
      `apps/api` alone. Instead `pricing.ts` builds its copy from
      `apps/web/src/platform/marketing/plan-limits.ts` (no imports), and
      `kernel/plans/plans-sync.spec.ts` fails if it differs from `kernel/plans/plans.ts`.
- [x] `EntitlementsService` (kernel): `limitsFor(org)`, `usage(org)`, `assertCanAdd(org, kind)`,
      `has(org, feature)`.
- [x] `GET /organizations/current/plan` returns plan, limits, usage. The web app needs it.
- [x] One error shape for every block: 403 with code `PLAN_LIMIT_REACHED` or
      `PLAN_FEATURE_LOCKED` and `{ plan, limit, used, feature }` in `errors`. The web
      `ApiError.details` already carries these.
- [x] Platform admin: endpoint and UI to set an org's plan (upgrades come by email), with an
      audit log entry for each change.

### Enforcement points

- [x] **People**: invitation create + accept, register-into-org, any admin "add user" path.
- [x] **Teams**: `teams.service` create.
- [x] **Issues (250 non-archived)**: create, restore from archive, create sub-issue. Archiving
      frees a slot.
- [x] **Active goals (5)**: create, and reactivating a paused/completed goal.
- [x] **90-day history on Free**: filter reads in check-ins, reviews, dashboard and
      leaderboard to `>= today - 90d`. Never delete data, so it comes back on upgrade.
- [x] **Manager reviews**: Team and up. Block creating `ReviewType.manager` on Free and hide
      ratings.
- [x] **Business app** (clients, proposals, quotations, invoices, payments, offer letters,
      templates): Team and up, **per org**. Today it's the global `business-operations` flag;
      make the registry/app-access report the app as locked by plan.
- [x] **Business-only**: per-person app access (PUT /platform/app-access), AI invoice drafts
      (`HF_API_KEY` stays the global kill switch on top).
- [x] **Audit log (Business)**: `GET /organizations/me/audit` (owner/admin), Settings → Audit
      log. Events come from `@Audited(...)` on member, invitation, app-access, org, team and
      Business-document handlers. Recorded on every plan, so history is there on upgrade.
- [x] **Custom roles (Business)**: Owner/Admin/Member stay the base roles. An owner or admin
      creates roles under Settings -> Roles that GRANT members specific admin-only actions
      (e.g. "Accountant": issue invoices, record payments). Never removes access.
      - Data: `AuthzRole.orgId` (`20261210090000_custom_roles`); assignments reuse
        `UserRoleAssignment` with `orgId`.
      - API `organizations/me/roles` (`kernel/authorization/custom-roles`): list, catalog,
        create, update, delete, set members (owner/admin; writes need the plan and are
        audited), `GET mine` for any member.
      - Enforcement: `RolesGuard` lets a member through when their role grants the
        endpoint's `@RequirePermission`. Grantable = permissions on endpoints limited by
        `@Roles` (today the 20 Business write/issue/send actions), discovered at runtime,
        never `platform:*`. Tag more admin-only endpoints with `@RequirePermission` to make
        them grantable (Engineering's team/people admin actions aren't tagged yet).
      - Web: `useCan()` (`platform/plan/permissions.ts`) replaces the hardcoded OWNER/ADMIN
        checks in every Business route, down to Issue and Send buttons.
      - Demo: "Hiring manager" (offer letters) for Karan and Sneha, plus an unused
        "Accountant".
- [x] History window also applies to: people profile check-ins/reviews, search, admin data
      management, opening an old review by link. Dashboards (≤30 days) and the leaderboard
      (≤1 quarter) were already inside it.
- [x] Reminders cron: Free orgs keep reminders, as the pricing page says (no plan check in the
      reminders services).
- [x] Unit tests for each limit, plus the downgrade case (over limit = read/edit allowed,
      add blocked).

## Web: show the plan in the app

- [x] `usePlan()` hook backed by `/organizations/current/plan`, cached with React Query.
- [x] Settings → **Plan and usage** page: current plan, usage bars (people, teams, issues,
      goals), "Upgrade" link (same mailto as pricing), link to /pricing.
- [x] Global handler for `PLAN_LIMIT_REACHED` / `PLAN_FEATURE_LOCKED`: toast that says which
      limit was hit, with an upgrade action.
- [x] At-limit states: disable "New team", "New issue" (incl. the `C` shortcut), "New goal" and
      "Invite" with a tooltip and upgrade link; show seats used / limit in the invite dialog.
- [x] Locked apps also appear in the top-bar app switcher, and the launcher no longer skips
      past them when only one app is unlocked.
- [x] Launcher and sidebar: Business app tile shows a lock + "Team plan" badge on Free
      instead of disappearing.
- [x] Lock UI for manager reviews, app access and the AI draft button on lower plans.
- [x] History cutoff note at the bottom of check-in and review lists on Free: "Showing the
      last 90 days. Older history is kept and comes back when you upgrade."

## Demo, content and cleanup

- [x] `seed-demo.ts`: set the Nimbus Labs org to `BUSINESS` so the demo shows every feature.
- [x] Landing page and site header: add a "Try the demo" link to `/login`, so visitors find the
      one-click demo.
- [x] Terms page: add plans, billing period, cancellation and "back to Free" wording to match
      the pricing FAQ.
- [x] Old brand leftovers in `.env.example`: `MAIL_FROM="Grovyn One <…>"` and
      `FRONTEND_URL="https://tracker.grovyn.in"`.
- [ ] Commit the pending `.env.example` / `ENGINEERING.md` changes and the untracked
      `README.md`.

---

# Tasks: Create issues by voice (or one typed sentence)

"Checkout fails on Safari, assign to Karan, high priority, due Friday, label bug" fills the
New issue form. Nothing is created until the person presses Create.

- [x] On-device parser `apps/web/src/applications/engineering/lib/issue-intent.ts`: assignee
      (full/first/last name, "me"; never guesses between two people with the same first name;
      reports unknown names), priority (urgent/high/medium/low, P0-P4), due date (today,
      tomorrow, Friday, next Friday, end of week/month, in 3 days, 15th Dec, 20/12), labels
      (explicit "label bug" and label words in the sentence), team, project, cycle
      (current/next/number), estimate ("3 points"), description (second sentence or
      "description …"). Instant, offline, every plan.
- [x] Speech: `shared/hooks/use-speech-recognition.ts` (browser's Web Speech API; Chrome/Edge,
      Android, Safari). No audio reaches our servers; unsupported browsers just type (or use
      the keyboard's dictation).
- [x] AI refine (when `HF_API_KEY` is set): `GET /issues/draft/status`, `POST /issues/draft`
      (`IssueDraftService`). Model sees org names only and answers with names; mapped back to
      ids server-side. 9s timeout, 20 requests / 10 min per person. Merge: device picks win,
      AI fills empty fields and tidies an untouched title/description; manual edits never
      overwritten.
- [x] UI: quick-fill bar in New issue (`issue-quick-fill.tsx`), "By voice" button on Issues,
      `/issues?new=voice`, and a "New issue by voice" home-screen shortcut (manifest).
- [ ] Later: a mic on the issue comment box; Hindi phrases ("kal tak", "Karan ko assign karo").

---

# Tasks: Settings -> AI (bring your own key)

- [x] Providers (`kernel/ai/ai-providers.ts`): Google Gemini, Groq, OpenRouter, Mistral,
      Hugging Face (free tiers) and OpenAI, Anthropic. Fixed official URLs only (no custom base
      URL, so no SSRF and no key redirection); redirects refused; provider error text never
      passed on (it can echo the key).
- [x] Keys (`OrgAiKey`, migration `20261210140000_org_ai_keys`): verified with the provider
      before saving (list/who-am-I calls, no tokens spent), encrypted with AES-256-GCM bound to
      org + provider (`common/utils/secret-box.ts`), never returned (last-4 hint only), never
      in audit metadata. Refuses to store keys in production without a 32+ char ENCRYPTION_KEY.
- [x] `OrgAiService.complete()` is the single path to a model: org's chosen key, else the
      platform's HF_API_KEY, else "not set up". `aiEnabled = false` stops all AI calls. Issue
      drafts and AI invoice drafts now use it.
- [x] API `organizations/me/ai` (owner/admin; not grantable by custom roles; audited);
      per-org caps on key checks and tests. Web: Settings -> AI.
- [ ] Prod: set ENCRYPTION_KEY (32+ chars) before anyone saves a key, and back it up.
- [ ] Later: key rotation tooling for ENCRYPTION_KEY (re-encrypt with a new key).


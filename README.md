# LoomWork

Daily check-ins, goals, issues, reviews and invoicing for small teams, in one workspace.

LoomWork is a multi-tenant web app with three apps that share one sign-in, one set of
people and one permissions model:

- **Engineering:** daily check-ins with reminders, goals linked to issues, a Linear-style
  issue tracker (teams, cycles, projects, sub-issues, custom workflow states), weekly self
  and manager reviews, recognition and a leaderboard, a personal action-item board
  (My Workspace) and a people directory. Orgs that use Linear can connect it instead of
  the built-in tracker.
- **Business:** clients, proposals, quotations, GST invoices, payments, offer letters,
  document templates with your branding, and AI-drafted invoices.
- **Admin:** platform administration for super-admins: organizations, users, roles and
  permissions, per-person app access, feature flags and the audit log.

One account can belong to several organizations and switch between them without signing
out. The public website (landing, product, pricing, security, about, contact, privacy and
terms pages) lives in the same Next.js app.

Live at [workspace.rentrik.in](https://workspace.rentrik.in). Built by Robin Labs.

## Tech stack

| Layer | Tools |
| --- | --- |
| Web | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Radix UI, TanStack Query, Tiptap, Socket.IO client |
| API | NestJS 10, TypeScript, Prisma 5, PostgreSQL 16, Passport JWT, Socket.IO, Swagger |
| Email | Resend |
| Push notifications | Firebase Cloud Messaging |
| File uploads | Cloudflare R2 or Cloudinary (direct browser uploads) |
| PDFs | Puppeteer with Liquid templates |
| AI invoice drafts | Hugging Face inference router |
| Deploy | Docker Compose on Dokploy |

## Repository layout

```
apps/
  api/                NestJS API (port 3001)
    prisma/           Schema and migrations
    src/
      platform/       Auth, users, organizations, invitations, mail, notifications, storage, PDF
      kernel/         App registry, app access, authorization, audit log, feature flags
      engineering/    Check-ins, goals, issues, reviews, recognition, leaderboard, people
      business-operations/  Clients, proposals, quotations, invoices, payments, offer letters
      workspace/      My Workspace (personal action items)
      scripts/        Demo data seed
  web/                Next.js app (port 3000)
    app/
      (marketing)/    Public website pages
      (auth)/         Sign in and accept invite
      (engineering)/  Engineering app
      (business)/     Business app
      (platform)/     Admin app
      (launcher)/     App launcher
    src/              Feature code, shared components and API clients
packages/
  types/  ui/  utils/   Shared types, UI components and utilities
docs/                 Deployment and architecture docs
scripts/              Production-to-staging data restore scripts
```

## Run it locally

### Prerequisites

- Node.js 20 or newer
- npm (the repo uses npm workspaces and `package-lock.json`; CI runs `npm ci`)
- Docker, for the local Postgres database

### 1. Install dependencies

From the repo root:

```bash
npm install
```

### 2. Start Postgres

```bash
docker compose -f apps/api/docker-compose.yml up -d postgres
```

This starts Postgres 16 on `localhost:5432` with user `postgres`, password `password` and
database `grovyn_one`, which is what `apps/api/.env.example` expects. Use this file rather
than the root `docker-compose.yml`, which is for deployment and doesn't publish the
database port.

### 3. Configure the API

```bash
cp apps/api/.env.example apps/api/.env
```

For local development the defaults work. Before going anywhere near production, change
`JWT_SECRET`, `JWT_REFRESH_SECRET` and `ENCRYPTION_KEY`.

The example file turns on the feature flags for the Business and Admin apps
(`FEATURE_FLAGS`). The Admin app is also limited to platform super-admins, so add your
email to `PLATFORM_SUPER_ADMINS` and restart the API if you want it.

### 4. Configure the web app

```bash
cp apps/web/.env.example apps/web/.env.local
```

`NEXT_PUBLIC_API_URL` should be `http://localhost:3001`.

### 5. Set up the database

```bash
npm run api:db:generate
npm run api:db:migrate
```

### 6. Start both apps

```bash
npm run dev
```

| What | URL |
| --- | --- |
| Website and app | http://localhost:3000 |
| API | http://localhost:3001 |
| API docs (Swagger) | http://localhost:3001/api/docs |

Open http://localhost:3000, choose **Create an organization**, and you're the Owner of a
new workspace.

### Optional: demo data

The demo seed creates an organization ("Nimbus Labs") with people, check-ins, goals,
issues, reviews, clients and invoices. It runs from the built API:

```bash
npm run api:build
npm run db:seed:demo --workspace @grovyn/api
```

It prints the demo login when it finishes. Set `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD`
in `apps/api/.env` to choose your own. To show a one-click demo login on the sign-in
page, set the same values as `NEXT_PUBLIC_DEMO_EMAIL` and `NEXT_PUBLIC_DEMO_PASSWORD` in
the web env. They end up in the browser bundle, so only use a throwaway account.

## Environment variables

Each example file documents every variable it lists:

- `apps/api/.env.example`: the API, for local development
- `apps/web/.env.example`: the web app, for local development
- `.env.example` (repo root): everything the root `docker-compose.yml` needs when deploying

Only the database URL, the two JWT secrets, `FRONTEND_URL` and `NEXT_PUBLIC_API_URL` are
required to run. Everything else turns on an optional feature and is safe to leave
empty:

| Feature | Variables | When empty |
| --- | --- | --- |
| Email (invites, password resets, reminders) | `RESEND_API_KEY`, `MAIL_FROM` | Emails aren't sent |
| Push notifications | `FIREBASE_*` (API), `NEXT_PUBLIC_FIREBASE_*` (web) | No push notifications |
| File uploads (avatars, logos, signatures, images) | `STORAGE_PROVIDER`, `R2_*` or `CLOUDINARY_*` | Uploads are disabled |
| AI invoice drafts | `HF_API_KEY`, `HF_MODEL` | The AI draft button is hidden |
| Business and Admin apps | `FEATURE_FLAGS` | Only Engineering is shown |
| Admin app users | `PLATFORM_SUPER_ADMINS` | Nobody can open the Admin app |
| Product name and logo | `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_APP_LOGO_URL` (web), `APP_NAME`, `APP_LOGO_URL` (API) | LoomWork and its default logo |
| Public site URL (canonical links, sitemap, social cards) | `NEXT_PUBLIC_SITE_URL` | https://workspace.rentrik.in |

Never commit a real `.env` file. They're git-ignored, apart from the examples.

## Scripts

Run from the repo root.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the web app and the API together |
| `npm run web:dev` / `npm run api:dev` | Starts one of them |
| `npm run build` | Builds every workspace |
| `npm run lint` | Lints every workspace |
| `npm run typecheck` | Type-checks every workspace |
| `npm test` | Runs every workspace's tests |
| `npm run api:test` | Runs the API's unit tests (Jest) |
| `npm run api:db:generate` | Generates the Prisma client |
| `npm run api:db:migrate` | Creates and applies migrations in development |
| `npm run api:db:studio` | Opens Prisma Studio |
| `npm run format` | Formats everything with Prettier |

`npm run api:db:migrate` runs `prisma migrate dev`, which can reset the database. Only
run it against your local database. Deployments apply migrations with
`prisma migrate deploy` when the API container starts.

## Deployment

Production and staging run the root `docker-compose.yml` (Postgres, API and web) as a
Dokploy Compose app. Set the variables from the root `.env.example` in Dokploy's
environment settings, not in a committed file.

- The web image inlines `NEXT_PUBLIC_*` values at build time, so changing one needs a
  rebuild, not just a restart.
- Set `STAGING_SAFE_MODE=true` on any environment holding a copy of production data. It
  stops scheduled jobs and blocks outgoing email and push notifications.

See [docs/DEPLOY-STAGING.md](docs/DEPLOY-STAGING.md) for the full staging setup and
restoring production data into it.

## CI

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs on every pull
request and on pushes to `main`:

- **API:** Prisma generate, lint, build and unit tests
- **Web:** typecheck, lint and production build

## Documentation

| Doc | What's in it |
| --- | --- |
| [ENGINEERING.md](ENGINEERING.md) | API reference: auth, multi-organization membership, invitations and every endpoint |
| [docs/DEPLOY-STAGING.md](docs/DEPLOY-STAGING.md) | Deploying staging and seeding it from production |
| [docs/MIGRATION-READINESS.md](docs/MIGRATION-READINESS.md) | Readiness report for seeding staging from production |
| [docs/SCHEMA-COMPATIBILITY.md](docs/SCHEMA-COMPATIBILITY.md) | How the production schema maps to the current Prisma schema |
| [docs/platform/](docs/platform/README.md) | Platform architecture, implementation spec and migration roadmap |
| [BACKLOG-ENGINEERING.md](BACKLOG-ENGINEERING.md) | Work that was deliberately left out, and why |
| [tasks.md](tasks.md) | Build plan and progress for the Issues tracker |

## Contact

Robin Labs, Mumbai. Email [robin_dev@zohomail.in](mailto:robin_dev@zohomail.in).

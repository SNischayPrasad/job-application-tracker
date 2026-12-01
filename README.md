<div align="center">

# 🎯 JobTrackr — Job Application Tracker Portal

**A full-stack portal to track job applications through every stage (Saved → Applied → OA → Interviews → Offer), with tasks & reminders, contacts, per-application documents, funnel analytics, and JD keyword extraction for resume tailoring.**

![Next.js](https://img.shields.io/badge/Next.js_15-000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61DAFB)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-0ea5e9?logo=tailwindcss&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS_11-e0234e?logo=nestjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma_6-2d3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169e1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/BullMQ_+_Redis-dc382d?logo=redis&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Docker](https://img.shields.io/badge/Docker_Compose-2496ed?logo=docker&logoColor=white)

![Pipeline board](screenshots/linkedin/02-pipeline-board.png)

</div>

---

## 📑 Table of contents

1. [Why this project](#-why-this-project)
2. [Features](#-features)
3. [Screenshots](#-screenshots)
4. [Architecture](#-architecture)
5. [Tech stack](#-tech-stack)
6. [Repository layout](#-repository-layout)
7. [Data model](#-data-model)
8. [Getting started](#-getting-started)
   - [Option A — Local, no Docker](#option-a--local-development-no-docker-required)
   - [Option B — Docker Compose](#option-b--full-stack-with-docker-compose)
9. [Environment variables](#-environment-variables)
10. [API reference](#-api-reference)
11. [How the key features work](#-how-the-key-features-work)
12. [Testing](#-testing)
13. [Security](#-security)
14. [Scripts reference](#-scripts-reference)
15. [Regenerating screenshots](#-regenerating-the-screenshots)
16. [Troubleshooting](#-troubleshooting)
17. [Roadmap](#-roadmap)
18. [License](#-license)

---

## 💡 Why this project

Students and professionals juggle dozens of roles across LinkedIn, careers pages, referrals and campus drives. Spreadsheets break down quickly: follow-ups slip, interview notes get lost and you never learn *which* channel actually gets replies.

JobTrackr gives every application a **structured pipeline**, puts **everything about a role in one panel** (tasks, notes, documents, contacts, JD), **reminds you before deadlines**, and turns your history into **analytics** — conversion funnel, response rate, time-to-response and weekly velocity. The same architecture maps directly onto CRM-style hiring tools for small recruiting teams, placement cells and bootcamps.

---

## ✨ Features

### Core
| Feature | Details |
|---|---|
| 🔐 **Auth** | Register / login with **bcrypt**-hashed passwords and **JWT** (httpOnly cookie *or* `Authorization: Bearer`). Demo account one click away. |
| 🗂️ **Kanban pipeline** | 8 columns (Saved, Applied, OA, Screen, Technical, Hiring Manager, Offer, Rejected). **Drag & drop** to move stages, optimistic UI updates, KPI strip on top. |
| 🧾 **Application detail drawer** | Stage selector, stage **timeline**, tasks, JD keywords, resume match score, documents, contacts and notes — all in one slide-over panel. |
| ⏰ **Tasks & reminders** | Tasks per application with due dates. A **BullMQ delayed job** fires **30 minutes before** each due time and generates an **.ics** calendar invite. Overdue / Today / This week grouping. |
| 📅 **Calendar export** | Download an `.ics` per task or subscribe to a full feed of open tasks (`/tasks/calendar.ics`). |
| 👥 **Contacts** | Recruiters, referrers and interviewers linked to companies and applications. |
| 📎 **Documents** | Upload a resume / cover letter / portfolio per application (type + 5 MB size limits, per-user storage keys, authenticated download). |
| 📝 **Notes & tags** | Timestamped call notes; free-form tags (`#dream`, `#referral`) usable as filters. |
| 🔎 **Quick search** | Search across role, company, location, source and extracted skills; filter by stage. |
| 📥 **CSV / JSON import** | Bulk import with header **aliases** (`Title`, `Status`, `Company Name`…), auto-created companies, per-row error reporting, downloadable template. |
| 📊 **Analytics** | Cumulative stage **funnel** with step conversion, **response rate**, **avg. days to first response**, **offer rate**, applications **per week**, response rate **by source**, current stage distribution and **most requested skills**. |

### Smart / nice-to-have
| Feature | Details |
|---|---|
| ✨ **Quick Add from JD** | Paste a JD (and optional URL) → role title, company, source and skills are **auto-filled** using regex heuristics and job-board URL slugs (Greenhouse, Lever, Ashby…). No server-side scraping. |
| 🧠 **JD keyword extraction** | 45+ skills dictionary with word-boundary-aware patterns (e.g. *Java* ≠ *JavaScript*). Runs in the optional **FastAPI** microservice, with an identical in-process fallback. |
| 🎯 **Resume match score** | Paste resume text → % of JD keywords covered, with **matched** (green) and **missing** (red) skills highlighted. |
| 🔖 **Browser bookmarklet** | One click on any job page saves the selected JD text + URL into your pipeline. |
| 📱 **PWA** | Web app manifest, installable icon and a service worker that caches the app shell (never the API). Fully responsive layout. |

---

## 📸 Screenshots

| | |
|---|---|
| **Login** ![](screenshots/linkedin/01-login.png) | **Pipeline board** ![](screenshots/linkedin/02-pipeline-board.png) |
| **Application detail + resume match** ![](screenshots/linkedin/03-application-detail.png) | **Analytics** ![](screenshots/linkedin/04-analytics.png) |
| **Tasks & reminders** ![](screenshots/linkedin/05-tasks-reminders.png) | **Import & Quick Add** ![](screenshots/linkedin/06-import-quick-add.png) |

Social-media-ready assets are in [`screenshots/`](screenshots):

- **LinkedIn** (1920×1080, 16:9) → [`screenshots/linkedin/`](screenshots/linkedin)
- **Instagram carousel** (1080×1350, 4:5) → [`screenshots/instagram/`](screenshots/instagram)

<p>
<img src="screenshots/instagram/01-cover.png" width="24%" />
<img src="screenshots/instagram/02-pipeline.png" width="24%" />
<img src="screenshots/instagram/04-analytics.png" width="24%" />
<img src="screenshots/instagram/07-stack.png" width="24%" />
</p>

---

## 🏗️ Architecture

```mermaid
flowchart TB
  subgraph Client
    B[Browser / PWA<br/>Next.js 15 + Tailwind + Recharts]
  end
  subgraph Web["apps/web (Next.js)"]
    MW[Middleware<br/>route guard]
    RW["Rewrite /api/* → API<br/>(same-origin, httpOnly cookie)"]
  end
  subgraph API["apps/api (NestJS)"]
    AUTH[/auth/]
    APPS[/applications/]
    TASKS[/tasks/]
    CON[/contacts/]
    DOCS[/docs/]
    REP[/reports/]
    IMP[/import/]
    RQ[ReminderQueue]
  end
  W[[Reminder worker<br/>BullMQ]]
  DB[(PostgreSQL<br/>Prisma)]
  R[(Redis)]
  NLP[apps/nlp<br/>FastAPI /keywords]
  FS[(Doc storage<br/>disk · MinIO/S3-ready)]

  B --> MW --> RW --> API
  API --> DB
  APPS -- "NLP_URL (optional)" --> NLP
  TASKS --> RQ -- "delayed job" --> R --> W
  W --> DB
  W -- ".ics invite" --> FS
  DOCS --> FS
```

**Design decisions**

- **Separation of concerns** — core CRUD stays in the NestJS API; NLP and background jobs are optional services that degrade gracefully:
  - no `NLP_URL` → the API uses an identical in-process extractor;
  - no `REDIS_HOST` → reminders fall back to in-process timers, so local dev needs nothing but Postgres.
- **Same-origin proxy** — the browser only ever calls `/api/*` on the web origin; Next.js rewrites to the API. The JWT lives in an **httpOnly, SameSite=Lax** cookie, so no token handling in JS and no CORS headaches.
- **Stage history as events** — every stage move writes a `StageEvent`. Analytics are computed from history, so the funnel counts applications that **reached** a stage (even if later rejected), and time-to-response is measured precisely.
- **Row-level ownership** — every query is scoped by `userId`; nested resources (tasks, notes, docs) verify the parent application belongs to the caller.

---

## 🧰 Tech stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3, Recharts, lucide-react |
| API | NestJS 11, class-validator / class-transformer, @nestjs/jwt, @nestjs/throttler, helmet, cookie-parser, multer |
| Database | PostgreSQL 16/17 via Prisma 6 |
| Jobs | BullMQ 5 + Redis 7, `ics` for calendar files |
| NLP (optional) | Python 3.12, FastAPI, Pydantic |
| Tests | Jest + ts-jest, Supertest, Playwright, pytest |
| Infra | Docker, Docker Compose, MinIO (S3-compatible), `embedded-postgres` for Docker-free local dev |

---

## 📁 Repository layout

```
job-tracker/
├── apps/
│   ├── api/                      # NestJS + Prisma REST API
│   │   ├── prisma/
│   │   │   ├── schema.prisma     # data model
│   │   │   └── seed.ts           # demo data (26 applications, 10 weeks of history)
│   │   ├── scripts/dev-db.mjs    # zero-install local Postgres (no Docker)
│   │   ├── src/
│   │   │   ├── auth/             # register/login/me, JwtGuard
│   │   │   ├── applications/     # CRUD, stage moves, notes, skills, match, quick-add
│   │   │   ├── tasks/            # tasks, ReminderQueue (BullMQ | timers), ICS export
│   │   │   ├── contacts/         # contacts CRUD
│   │   │   ├── docs/             # upload / download / delete documents
│   │   │   ├── reports/          # analytics (metrics.ts is pure + unit tested)
│   │   │   ├── import/           # CSV / JSON import + template
│   │   │   ├── nlp/              # keyword extractor, match score, quick-add heuristics
│   │   │   ├── worker/           # standalone BullMQ reminder worker
│   │   │   └── main.ts
│   │   ├── test/                 # Supertest e2e
│   │   └── Dockerfile
│   ├── web/                      # Next.js frontend
│   │   ├── app/                  # dashboard, applications, tasks, contacts, reports, import, login
│   │   ├── components/           # Shell, AppDetail drawer, NewAppModal, UI kit
│   │   ├── lib/                  # API client, stage metadata
│   │   ├── public/               # manifest.webmanifest, sw.js, icon.svg
│   │   ├── e2e/                  # Playwright tests
│   │   └── Dockerfile
│   └── nlp/                      # FastAPI keyword microservice (optional)
│       ├── app.py
│       ├── test_app.py
│       └── Dockerfile
├── infra/
│   └── docker-compose.yml        # db, redis, minio, api, worker, web, nlp
├── scripts/
│   ├── screenshots.mjs           # Playwright: LinkedIn + Instagram assets
│   └── poster.html               # Instagram poster template
└── screenshots/                  # generated marketing images
```

---

## 🗃️ Data model

```mermaid
erDiagram
  User ||--o{ Application : owns
  User ||--o{ Contact : owns
  Company ||--o{ Application : "hires for"
  Company ||--o{ Contact : employs
  Application ||--o{ Task : has
  Application ||--o{ Document : has
  Application ||--o{ Note : has
  Application ||--o{ StageEvent : "history"
  Application ||--o{ Contact : "linked"

  Application {
    string roleTitle
    Stage stage
    string source
    string url
    string jdText
    string[] skills
    string[] tags
    datetime appliedAt
  }
  StageEvent { Stage from  Stage to  string note  datetime at }
  Task { string title  datetime dueAt  bool done  datetime remindedAt }
  Document { string kind  string filename  string url  int size }
```

`Stage` enum: `SAVED · APPLIED · OA · SCREEN · TECH · HM · OFFER · REJECT · WITHDRAWN · ACCEPTED`

Full schema: [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma). Compared with a minimal schema, it adds `StageEvent` (audit trail for analytics), `tags`, `appliedAt`, `Task.remindedAt`, `Document.size`, contact ↔ application links, cascade deletes and a `(userId, stage)` index.

---

## 🚀 Getting started

### Prerequisites

- **Node.js 20+** (22/24 recommended — scripts use `node --env-file`)
- **Python 3.11+** (only for the optional NLP service)
- **Docker** (only for Option B)

### Option A — Local development (no Docker required)

The API ships a tiny script that downloads and runs a real PostgreSQL binary via `embedded-postgres`, so you can run everything without installing Postgres or Docker.

```bash
git clone https://github.com/SNischayPrasad/job-application-tracker.git
cd job-application-tracker

# 1) API
cd apps/api
npm install
cp .env.example .env              # DATABASE_URL points at localhost:5455
npm run db:dev                    # terminal 1 – starts Postgres on :5455 (data in apps/api/.pgdata)
npx prisma db push                # terminal 2 – create tables
npm run db:seed                   # demo user + 26 applications
npm run build && npm start        # API on http://localhost:3001 (or PORT from .env)

# 2) Web (new terminal)
cd apps/web
npm install
echo "API_URL=http://localhost:3001" > .env.local
npm run dev                       # http://localhost:3000

# 3) Optional NLP service (new terminal)
cd apps/nlp
pip install -r requirements.txt
uvicorn app:app --port 8000       # then set NLP_URL=http://localhost:8000 in apps/api/.env
```

Open **http://localhost:3000** and click **“Explore the demo account”**
(credentials: `demo@jobtracker.dev` / `demo1234`).

> Already have Postgres? Skip `npm run db:dev` and point `DATABASE_URL` at your server.
> Ports busy? Change `PORT` in `apps/api/.env`, `PGPORT` for the dev DB, and `API_URL` in `apps/web/.env.local`.

### Option B — Full stack with Docker Compose

```bash
docker compose -f infra/docker-compose.yml up --build
docker compose -f infra/docker-compose.yml exec api npm run db:seed   # optional demo data
```

| Service | URL |
|---|---|
| Web | http://localhost:3000 |
| API | http://localhost:3001 |
| NLP | http://localhost:8000/docs |
| MinIO console | http://localhost:9001 (`minio` / `minio12345`) |
| Postgres | `localhost:5432` (`postgres` / `postgres`) |
| Redis | `localhost:6379` |

Compose runs a separate **`worker`** container that processes reminder jobs from Redis.

---

## ⚙️ Environment variables

**`apps/api/.env`**

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | — | PostgreSQL connection string (**required**) |
| `JWT_SECRET` | `dev-secret-change-me` | Secret used to sign JWTs — **change in production** |
| `PORT` | `3001` | API port |
| `REDIS_HOST` / `REDIS_PORT` | unset / `6379` | Enables BullMQ. Unset → in-process reminder timers |
| `NLP_URL` | unset | FastAPI base URL. Unset → in-process keyword extractor |
| `STORAGE_DIR` | `./storage/docs` | Where uploaded documents are stored |
| `REMINDER_DIR` | `./storage/reminders` | Where generated reminder `.ics` files are written |

**`apps/web/.env.local`**

| Variable | Default | Description |
|---|---|---|
| `API_URL` | `http://localhost:3001` | API origin used by the `/api/*` rewrite (read at build time) |

---

## 📡 API reference

All endpoints except `/auth/register`, `/auth/login` and `/health` require a JWT (cookie `jt_token` or `Authorization: Bearer <token>`). Request bodies are validated; unknown fields are stripped.

### Auth
| Method | Path | Body | Notes |
|---|---|---|---|
| `POST` | `/auth/register` | `{ email, password (≥8), name? }` | Sets cookie, returns `{ token, user }` |
| `POST` | `/auth/login` | `{ email, password }` | Rate-limited to 10/min |
| `POST` | `/auth/logout` | — | Clears cookie |
| `GET` | `/auth/me` | — | Current user |

### Applications
| Method | Path | Notes |
|---|---|---|
| `GET` | `/applications?search=&stage=&tag=` | List with company, next open task and counts |
| `POST` | `/applications` | `{ roleTitle, companyName?, location?, source?, url?, salaryNote?, stage?, jdText?, tags?, appliedAt? }` — skills auto-extracted from `jdText` |
| `POST` | `/applications/quick-add` | `{ url?, jdText? }` → role/company/source/skills inferred |
| `GET` | `/applications/:id` | Full detail: tasks, docs, notes, contacts, stage events |
| `PATCH` | `/applications/:id` | Partial update |
| `PATCH` | `/applications/:id/stage` | `{ stage, note? }` — records a `StageEvent` |
| `DELETE` | `/applications/:id` | Cascades to tasks/notes/docs/events |
| `POST` | `/applications/:id/notes` | `{ content }` |
| `DELETE` | `/applications/:id/notes/:noteId` | |
| `POST` | `/applications/:id/skills` | Re-extract skills from stored JD (NLP service or local) |
| `POST` | `/applications/:id/match` | `{ resumeText }` → `{ score, matched, missing }` |

### Tasks & reminders
| Method | Path | Notes |
|---|---|---|
| `GET` | `/tasks?open=true` | All tasks across applications |
| `POST` | `/tasks` | `{ applicationId, title, dueAt }` — schedules a reminder 30 min before |
| `PATCH` | `/tasks/:id` | `{ title?, dueAt?, done? }` — reschedules / cancels reminder |
| `DELETE` | `/tasks/:id` | |
| `GET` | `/tasks/:id/ics` | Calendar invite for one task |
| `GET` | `/tasks/calendar.ics` | Feed of all open tasks |

### Contacts, documents, reports, import
| Method | Path | Notes |
|---|---|---|
| `GET/POST` | `/contacts` | `?search=`; body `{ name, email?, phone?, title?, notes?, companyName?, applicationId? }` |
| `PATCH/DELETE` | `/contacts/:id` | |
| `POST` | `/docs` | `multipart/form-data`: `file`, `applicationId`, `kind` (`resume·cover·portfolio·other`); pdf/doc/docx/txt/md/rtf/odt, ≤ 5 MB |
| `GET` | `/docs/:id/download` | Authenticated download |
| `DELETE` | `/docs/:id` | |
| `GET` | `/reports/summary` | Funnel, conversion, response rate, avg days to response, offer rate, per-week, by source, top skills, task counts |
| `POST` | `/import/csv` | `multipart/form-data` `file` (≤ 1000 rows, 2 MB) |
| `POST` | `/import/json` | `{ rows: [...] }` |
| `GET` | `/import/template.csv` | Template with expected headers |

### NLP service (`apps/nlp`)
| Method | Path | Body |
|---|---|---|
| `POST` | `/keywords` | `{ text }` → `{ skills }` |
| `POST` | `/match` | `{ jd, resume }` → `{ score, matched, missing }` |
| `GET` | `/health` | |

**Example**

```bash
TOKEN=$(curl -s -X POST localhost:3001/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"demo@jobtracker.dev","password":"demo1234"}' | jq -r .token)

curl -s -X POST localhost:3001/applications/quick-add \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"url":"https://boards.greenhouse.io/figma/jobs/1","jdText":"Figma is hiring a Software Engineer Intern. React, TypeScript"}'
# → { "roleTitle": "Software Engineer Intern", "company": { "name": "Figma" }, "skills": ["react","typescript"], ... }
```

---

## 🔬 How the key features work

### Reminders (BullMQ → .ics)
1. `POST /tasks` creates the task and calls `ReminderQueue.schedule()`.
2. With Redis configured, a job `notify` is added to the `reminders` queue with `delay = dueAt − now − 30 min` and `jobId = taskId` (so edits replace, completions cancel).
3. The standalone worker (`src/worker/reminder.worker.ts`) loads the task + application + user, builds an `.ics` event with a 30-minute alarm and writes it to `REMINDER_DIR`, then sets `remindedAt`. Swapping the `writeFile` for an email provider (SES, SendGrid, Resend) sends it as an attachment.
4. Without Redis, the same `deliverReminder()` runs on an in-process timer.

### Analytics
`src/reports/metrics.ts` is a pure function over applications + their stage events:
- **Funnel**: for each pipeline stage, count applications whose *furthest* stage reached ≥ that stage (cumulative, so rejected-after-OA still counts at OA).
- **Conversion**: `reached(stage) / reached(previous stage)`.
- **Response rate**: applied applications that moved past `APPLIED` (including rejections).
- **Avg. time to response**: days from `appliedAt` to the first subsequent stage event.
- **Per week**: a parameterised SQL `date_trunc('week', …)` query (`Prisma.sql`, never string interpolation).

### Keyword extraction & match score
A dictionary of 45+ skills → regex aliases (e.g. `postgres(?:ql)?` → `sql`, `k8s` → `kubernetes`) with boundary guards so `java` doesn't match `javascript`. The match score is `|JD skills ∩ resume skills| / |JD skills|`.

### Quick Add heuristics
Looks for `Title:`/`Role:` lines, a role regex (`(Senior|…)? (Backend|…)? (Engineer|Developer|…)`), “*X* is hiring” / “at *X*” patterns, and falls back to the URL (job-board slug for Greenhouse/Lever/Ashby, otherwise the domain).

---

## 🧪 Testing

| Suite | Command | Covers |
|---|---|---|
| API unit (Jest) | `cd apps/api && npm test` | keyword extraction, match score, quick-add heuristics, funnel / response-rate math |
| API e2e (Jest + Supertest) | `cd apps/api && npm run test:e2e` | auth & validation, 401s, create → stage move → task → ICS → report, **cross-user isolation** (needs `DATABASE_URL`) |
| Web e2e (Playwright) | `cd apps/web && BASE_URL=http://localhost:3000 npx playwright test` | login → add application → move stage → add & complete task → delete |
| NLP (pytest) | `cd apps/nlp && python -m pytest` | `/keywords`, `/match` |

> Playwright uses its bundled Chromium by default; set `PW_CHANNEL=chrome` to use your installed Chrome instead.

Current status: **8/8 unit, 5/5 API e2e, 1/1 Playwright, 2/2 pytest passing.**

---

## 🛡️ Security

- Passwords hashed with **bcrypt** (cost 10); emails normalised to lowercase.
- **JWT** in an **httpOnly, SameSite=Lax** cookie (7-day expiry); Bearer header also accepted for API clients.
- **helmet** security headers, global **rate limiting** (300 req/min) and stricter limits on auth (10/min).
- **DTO validation** with `whitelist: true` — unknown properties stripped, lengths bounded.
- **Per-user row-level checks** on every query, including nested resources.
- File uploads: extension allow-list, 5 MB limit, random storage keys, path-traversal guard on download.
- Raw SQL only via parameterised `Prisma.sql` template tags.
- Before deploying: set a strong `JWT_SECRET`, serve over HTTPS and add `secure: true` to the cookie options.

---

## 📜 Scripts reference

**`apps/api`**
| Script | What it does |
|---|---|
| `npm run db:dev` | Start the embedded Postgres (port 5455 by default, override with `PGPORT`) |
| `npm run db:push` | Sync the Prisma schema to the database |
| `npm run db:seed` | Reset and seed demo data |
| `npm run build` / `npm start` | Compile and run the API |
| `npm run dev` | Watch mode |
| `npm run worker` | Run the BullMQ reminder worker (needs `REDIS_HOST`) |
| `npm test` / `npm run test:e2e` | Unit / integration tests |

**`apps/web`**
| Script | What it does |
|---|---|
| `npm run dev` | Next.js dev server on :3000 |
| `npm run build` / `npm start` | Production build (standalone output) |
| `npm run e2e` | Playwright tests |

---

## 🖼️ Regenerating the screenshots

With the API and web app running and the demo data seeded:

```bash
cd apps/web && npm install            # provides @playwright/test
cd ../..
BASE_URL=http://localhost:3000 node scripts/screenshots.mjs
```

This writes **LinkedIn** images (1920×1080) to `screenshots/linkedin/` and an **Instagram carousel** (1080×1350) to `screenshots/instagram/`, built from `scripts/poster.html`. The script uses installed Chrome by default (`PW_CHANNEL=chrome`).

---

## 🩺 Troubleshooting

| Problem | Fix |
|---|---|
| `EADDRINUSE` on 3000/3001/5455 | Another app is using the port; change `PORT`, `PGPORT` or `next dev -p` and update `API_URL`. |
| `Environment variable not found: DATABASE_URL` | Run scripts via `npm run …` (they load `.env` with `node --env-file`) or export the variable. |
| Seed fails with an encoding error (`WIN1252`) | Your database isn't UTF-8. `dev-db.mjs` initialises with `--encoding=UTF8`; delete `apps/api/.pgdata` and restart it. |
| Web calls go to the wrong API | `API_URL` is baked in at build time — rebuild the web app after changing it. |
| Reminders don't arrive | Without `REDIS_HOST` they run in-process (lost on restart). With Redis, make sure the `worker` is running. |

---

## 🗺️ Roadmap

- [ ] S3/MinIO storage driver with signed download URLs (schema and compose already prepared)
- [ ] Email delivery for reminders (SES / Resend)
- [ ] Gmail / Outlook sync to auto-detect recruiter replies
- [ ] Calendar webhooks (Google Calendar) instead of file export
- [ ] Chrome extension (successor to the bookmarklet)
- [ ] Team workspaces for placement cells / recruiting teams
- [ ] Embedding-based skill extraction in the NLP service

---

## 📄 License

MIT — free to use, modify and share.

<div align="center"><sub>Built with Next.js · NestJS · Prisma · PostgreSQL · BullMQ · FastAPI</sub></div>

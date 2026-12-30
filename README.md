# Second School Classes (SSC)

Full-stack academic coaching institute web application built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, and **PostgreSQL 18**. Designed for managing classes, faculty, previous year question papers, study materials, ebooks, timed online test series, student portals, enquiries, and all public website content from a unified admin dashboard.

---

## Key Features

- **Public Academic Website:** Dynamic homepage (hero banners, highlights, about overview, courses, faculty, achievements, announcements, testimonials, FAQs, contact CTA), course detail pages (`/classes/[slug]`), and enquiry capture saved to PostgreSQL.
- **Learning Libraries:** Searchable and filterable Previous Year Question Papers, Study Materials, and Ebooks directories with download/preview access rules.
- **Timed Test Series Platform:** Multi-series test catalogue, pre-test readiness gate, server-issued attempt tokens, countdown workspace, single-attempt enforcement, negative-marking support, and post-submission scoring without leaking answer keys before evaluation.
- **Student Portal:** Cookie-backed authenticated student portal (`/student/dashboard/*`) with course enrollments, test history/results, profile editing, and password recovery flow.
- **Full Admin CMS & Operations Panel:** Protected admin dashboard (`/admin/*`) backed by real PostgreSQL analytics, full CRUD across all modules, student account/enrollment management, test series and question bank builder, local file uploads, enquiry status/notes tracking, website settings/legal editor, and audit logs.

---

## Technology Stack

- **Framework:** Next.js `13.5.1` (App Router), React `18`, TypeScript `5`
- **Styling & UI:** Tailwind CSS `3`, shadcn/ui (`@radix-ui/*`), Lucide React, React Hook Form + Zod
- **Backend & Database:** Next.js Route Handlers (`app/api/*`), PostgreSQL 18 via `pg` connection pooling (`node-postgres`)
- **Authentication:** `crypto.scryptSync` per-user salted password hashes, `crypto.timingSafeEqual`, `HttpOnly` session cookies backed by `admin_sessions` and `student_sessions`, plus server-rendered layout session guards.

---

## Installation & Local Setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/mayanksahu2136/secondschoolclasses.git
cd secondschoolclasses
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` (never commit `.env`):

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE_NAME?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://USER:PASSWORD@DIRECT_HOST:5432/DATABASE_NAME?sslmode=require
DATABASE_SSL=false
NODE_ENV=development
NEXT_PUBLIC_SITE_URL=http://localhost:3000
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=CHANGE_ME_STRONG_PASSWORD

# Production object storage (Neon Object Storage S3 credentials; leave unset for local disk fallback)
AWS_ENDPOINT_URL_S3=https://BRANCH_ID.storage.REGION.aws.neon.tech
AWS_REGION=ap-southeast-1
STORAGE_BUCKET=uploads
AWS_ACCESS_KEY_ID=YOUR_NEON_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY=YOUR_NEON_S3_SECRET_ACCESS_KEY
```

### 3. PostgreSQL 18 database setup & migrations

Create an empty PostgreSQL database (matching `DATABASE_NAME` in `.env`), then initialize the schema, sample catalog data, initial admin user (using `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env`), and v2 schema extensions using the scripts defined in `package.json`:

```bash
# Apply schema (db/schema.sql) and seed data (db/seed.sql + env-configured admin)
npm run db:setup

# Apply non-destructive v2 schema additions (db/migrate_v2.sql)
npm run db:migrate
```

Individual database commands available in `package.json`:

- `npm run db:schema` — Apply `db/schema.sql` only
- `npm run db:seed` — Apply `db/seed.sql` and provision initial admin from `.env` if set
- `npm run db:migrate` — Apply `db/migrate_v2.sql` safely (`IF NOT EXISTS` / `ON CONFLICT DO NOTHING`)
- `npm run db:setup` — Apply schema + seed together

### 4. Storage directory & Neon Object Storage for uploaded files

Admin file uploads (`POST /api/admin-upload`) validate file MIME types and magic-byte signatures (PDF up to 20 MB locally; PNG, JPEG, WebP up to 5 MB).

- **Production (Cloudflare Workers + Neon Object Storage):** Set `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `STORAGE_BUCKET`, `AWS_ACCESS_KEY_ID`, and `AWS_SECRET_ACCESS_KEY` in Cloudflare Worker bindings/secrets (declared in `cloudflare.config.ts`). Uploads persist in Neon's S3-compatible bucket and are served via `/api/uploads/[folder]/[filename]` (streamed directly up to 4 MB or redirected via short-lived presigned URLs for larger files).
- **Local Development:** When S3 environment variables are unset, uploads automatically fall back to `storage/uploads/<folder>/` (ignored by Git).

---

## Safe Production Database Script Order

1. Use `DATABASE_URL` with the Neon `-pooler` hostname for Next.js runtime traffic.
2. Point `DATABASE_URL_UNPOOLED` to the direct (non-pooler) Neon host for schema/migration scripts (`db/setup.mjs` prefers `DATABASE_URL_UNPOOLED`).
3. Do **not** run `npm run db:seed` or `npm run db:setup` blindly against an active production database (`db/setup.mjs` skips `db/seed.sql` when `NODE_ENV=production` unless `ALLOW_PRODUCTION_SEED=true`). Use additive migrations (`npm run db:migrate`) only.

---

## Development, Quality Checks & Production Build

All scripts match `package.json`:

```bash
# Run development server (http://localhost:3000)
npm run dev

# Run TypeScript typechecking
npm run typecheck

# Run ESLint
npm run lint

# Build production bundle (requires reachable PostgreSQL for dynamic/static routes)
npm run build

# Start production server after building
npm run start

# Cloudflare Workers (vinext) workflow
npm run dev:vinext
npm run build:vinext
npm run start:vinext
npm run deploy:vinext
```

---

## Application Routes

### Public Routes
- `/` — Homepage
- `/about` — Institute overview, mission, vision, history & faculty
- `/classes` and `/classes/[slug]` — Course catalogue & detailed syllabus/timetable views
- `/previous-year-papers` — Filterable archive of previous year papers
- `/test-series` and `/test-series/[id]` — Test series directory and live timed test runner
- `/study-material` — Filterable notes and worksheets
- `/ebooks` — Digital handbook and ebook library
- `/contact` — Contact information and enquiry form
- `/privacy-policy` and `/terms` — Admin-editable legal pages
- `/sitemap.xml` and `/robots.txt` — Search engine metadata

### Student Portal Routes
- `/login`, `/register`, `/forgot-password` — Student authentication views
- `/student/dashboard` — Overview, enrollments, recent results
- `/student/dashboard/classes` — Enrolled & available courses
- `/student/dashboard/my-tests` — Assigned tests & attempt history
- `/student/dashboard/papers` — Question papers library
- `/student/dashboard/materials` — Study materials library
- `/student/dashboard/ebooks` — Ebooks library
- `/student/dashboard/profile` — Profile management & account settings

### Admin Panel Routes
- `/admin/login` — Admin sign-in
- `/admin` — Live PostgreSQL analytics dashboard & recent activity
- `/admin/students` — Student search, status toggle, enrollments, test history
- `/admin/courses` — Classes & syllabus CRUD
- `/admin/faculty` — Faculty profile CRUD & ordering
- `/admin/question-papers` — Question papers CRUD & PDF upload
- `/admin/tests` — Test series manager, test scheduler, question bank & negative marking
- `/admin/study-materials` — Study materials CRUD & PDF upload
- `/admin/ebooks` — Ebooks CRUD, cover & PDF upload
- `/admin/achievements` — Student achievements CRUD
- `/admin/testimonials` — Testimonials CRUD
- `/admin/announcements` — Notices CRUD
- `/admin/faqs` — FAQ CRUD
- `/admin/enquiries` — Enquiry pipeline, status updates, internal notes & delete
- `/admin/settings` — Homepage content, branding, contact info, legal pages & admin password update
- `/admin/audit-logs` — Read-only administrative audit trail

---

## API Overview

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Database connectivity & application health check |
| `GET /api/settings` | Fetch public website settings |
| `POST /api/submit-enquiry` | Validate and store enquiry records in PostgreSQL |
| `POST /api/start-test` | Start timed test attempt and issue server attempt token |
| `POST /api/submit-test` | Grade answers server-side (with negative marking) & save attempt |
| `GET / POST /api/auth` | Student session verification (`?check=1`), registration, login, profile update, reset & logout |
| `GET /api/student/attempts` | Fetch authenticated student's own test attempts & scores |
| `POST /api/admin-auth` | Admin sign-in, session verification & logout (`HttpOnly` cookie) |
| `POST /api/admin-account` | Admin email/password update with scrypt verification |
| `POST /api/admin-crud` | Protected CRUD gateway with per-table/column allowlists & audit logging |
| `GET / PATCH / DELETE /api/admin/students` | Admin student directory, enrollments, activation & safe deletion |
| `POST /api/admin-upload` | Admin-only PDF/image upload with magic-byte validation |
| `GET /api/uploads/[folder]/[filename]` | Serves uploaded media from `storage/uploads/` |

---

## Security & Deployment Notes

- **Zero Secrets in Repo:** Never commit `.env`, database credentials, private backups, or real user data. Set strong credentials in `.env` or host secret manager before running `npm run db:setup` or `npm run build`.
- **Change Seeded Admin Passwords Immediately:** Update your initial admin password right after first login via `/admin/settings`.
- **Server-Enforced Authorization:** All `/admin/*` and `/student/dashboard/*` layouts and API routes verify `HttpOnly` sessions against PostgreSQL on the server (`force-dynamic`). Students only access their own attempts/profile, and question answer keys are withheld until submission.
- **Deployment Requirements:** Node.js 18/20+ runtime with persistent filesystem access (or object storage adaptation) if using local `storage/uploads/`, plus reachable PostgreSQL 18 (`DATABASE_URL` configured; set `DATABASE_SSL=true` for SSL-enforced cloud PostgreSQL).

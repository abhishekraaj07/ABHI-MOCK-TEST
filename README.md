<div align="center">

# ⚡ ABHI MOCK TEST

### **Next-Gen University Degree & Competitive Exam Engine & AI Diagnostic Platform**

*Engineered with NTA / TCS-iON simulation fidelity, real-time response persistence, explicit practice feedback, adaptive error analytics, and Google Gemini AI tutoring.*

---

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Cloudflare%20Pages-F38020?logo=cloudflare&logoColor=white)](https://abhi-mock-test.pages.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![BCA CCSU](https://img.shields.io/badge/BCA%205th%20Sem-400%20Questions%20Live-success?logo=bookstack&logoColor=white)](https://abhi-mock-test.pages.dev/exams/bca-5th-sem)
[![RRB NTPC](https://img.shields.io/badge/RRB%20NTPC%202026-100%20Questions%20Live-orange?logo=train&logoColor=white)](https://abhi-mock-test.pages.dev/exams/rrb-ntpc-ug)
[![Tests Passing](https://img.shields.io/badge/Tests-77%2F77%20Passing-brightgreen?logo=checkmarx&logoColor=white)]()
[![TypeCheck](https://img.shields.io/badge/TypeCheck-0%20Errors-emerald)]()
[![Security](https://img.shields.io/badge/Security-Hardened-blueviolet?logo=shield&logoColor=white)]()

### 🔗 **Live URL:** [https://abhi-mock-test.pages.dev](https://abhi-mock-test.pages.dev)

</div>

---

## 🌟 Overview

**ABHI MOCK TEST** is a full-stack mock test and diagnostic platform built for university students and competitive exam aspirants. It ships with **620 curated questions across 45 tests and 8 exam tracks**—including **BCA 5th Semester (CCSU)** (400 syllabus-aligned questions), **RRB NTPC (UG) 2026 (CEN 07/2026)**, **SBI PO**, **IBPS PO**, **SSC CGL**, **RBI Grade B**, **RRB PO**, and **SBI Clerk**.

The application supports two deployment targets from a single repository:
1. **Full-Stack Node.js + Express + Prisma** (`server.ts` + SQLite/PostgreSQL) with JWT cookie auth for native accounts, Supabase Auth (Google OAuth + email) when configured, guest mode, persistent attempts, and admin CRUD.
2. **Cloudflare Pages + Pages Functions Edge API** (`functions/api/[[path]].ts`), serving static SPA assets globally with edge API parity for exams, tests, practice feedback, daily challenges, and Gemini mentoring.

> **Unified repository (Dec 2026):** This repo is the single merged home of the earlier `Mock_test`, `ABHI-MOCK-TEST`, and `ABHI-MOCK-TESting` codebases — deduplicated, with the RRB NTPC practice categories restored (620 questions / 45 tests / 11 practice categories) and the Express seed loading the full dataset. Verified: 77/77 tests passing, TypeScript 0 errors, production build succeeds.

---

## 🚀 Key Features

### 🎯 1. Examination Engine (TCS-iON Simulation Fidelity)
- **Official 5-State Question Palette:** Visited, Not Visited, Answered, Marked for Review, and Answered & Marked for Review.
- **Resilient Response Persistence:** 400 ms debounced auto-save paired with `localStorage` crash-recovery drafts and `keepalive: true` flush on navigation/unload.
- **Authoritative Server Timer:** Countdown syncs against server `startedAt`; timed submissions past `duration × 60 + 30s` grace period are rejected (`403 ATTEMPT_EXPIRED`).
- **Interactive Question Reporting:** Flag errors, typos, or wrong answer keys directly from the live canvas.

### ✅ 2. Explicit Practice Mode Feedback Engine
- **Zero Early Key Leakage:** `GET /api/attempts/:id` strips `isCorrect`, `explanation`, and `shortcut` across both Practice and timed modes.
- **On-Demand Evaluation:** In **Practice** tests, selecting an option auto-saves silently; right/wrong status, correct answer, explanation, and shortcut are revealed only when clicking **Submit Answer** (`submitAnswer: true`).
- **Timed Mode Isolation:** `Full Length`, `Sectional`, `Previous Year`, and `Custom` tests never receive per-question feedback until final submission.
- **Shared Parity Logic:** Express ([`server/routes/attempts.ts`](server/routes/attempts.ts)) and Cloudflare Edge ([`functions/api/[[path]].ts`](functions/api/%5B%5Bpath%5D%5D.ts)) share pure evaluation helpers from [`src/lib/answerFeedback.ts`](src/lib/answerFeedback.ts).

### 🚆 3. RRB NTPC (UG) 2026 OOP CBT-1 Engine (`CEN 07/2026`)
- Clean OOP domain modeling in [`src/models/rrb/`](src/models/rrb/) using **Strategy** (`RrbNtpcScoringStrategy`), **Factory** (`QuestionFactory`), and **Builder** (`ExamPaperBuilder`) patterns.
- Enforces official CBT-1 distribution across General Awareness, Mathematics, and General Intelligence & Reasoning with 1/3rd negative marking and category cutoffs.

### 🎓 4. BCA 5th Semester (CCSU) Master Suite (400 Questions)
- **4 Core University Subjects (100 questions each):**
  - **BCA-501 DBMS:** ANSI-SPARC 3-tier architecture, Relational Algebra, 1NF–5NF normalization, ACID transactions, B+ trees, ARIES recovery.
  - **BCA-502 Java & Webpage Design:** JVM internals, OOP inheritance & interfaces, exception handling, multithreading, applets, JDBC.
  - **BCA-503 Computer Networks:** OSI/TCP-IP stacks, HDLC framing, sliding window ARQ, CRC/Hamming codes, IPv4/IPv6 subnetting, routing protocols.
  - **BCA-504 Numerical Methods:** Error analysis, Bisection, Regula Falsi, Newton-Raphson, Gauss Elimination/Seidel, interpolation, RK4.
- **10 Dedicated BCA Mock Tests** (4 subject master tests, 4 semester mocks, 1 Grand Semester Final, and 1 40-question Practice Mock) plus **20 targeted topic drills** (11 practice categories total in the dataset).

### 📓 5. Mistake Notebook & Retention System
- Aggregates missed questions across completed attempts with repeat-error tracking.
- Filter by Subject, Topic, Exam, or Difficulty and run flashcard-style active recall drills.

### ⚡ 6. Daily Sprint Challenge & Adaptive Custom Test Builder
- **Daily Sprint:** 5-minute, 5-question daily drill with streak tracking and instant post-submit breakdown.
- **Custom Test Builder:** Generate tailored tests by exam, subject, difficulty, question count, and duration (clamped within validated bounds).

### 🤖 7. Google Gemini AI Academic Mentor
- Powered by `@google/genai` with selectable personas (*Exam Mentor*, *Quant & Reasoning Master*, *Lightning Doubts*, *Question Dissector*).
- Falls back gracefully to built-in pedagogical guidance when `GEMINI_API_KEY` is not configured.

### 📊 8. Diagnostic Analytics, Leaderboard & Admin Console
- Score trends and weak-subject detection (<60% accuracy alerts) rendered with **Recharts**.
- Leaderboard ranking with tie-breakers, plus an Admin Console supporting CSV/JSON bulk question import, audit logs, and user dispute resolution.

---

## 📐 Scoring Formula & Mathematical Model

$$\text{Final Score} = (\text{Correct Count} \times \text{Marks}) - (\text{Wrong Count} \times \text{Negative Marks})$$

$$\text{Accuracy} = \begin{cases} \left(\dfrac{\text{Correct Count}}{\text{Attempted Count}}\right) \times 100\% & \text{if Attempted} > 0 \\ 0\% & \text{otherwise} \end{cases}$$

$$\text{Percentage} = \begin{cases} \left(\dfrac{\text{Final Score}}{\text{Total Maximum Marks}}\right) \times 100\% & \text{if Maximum Marks} > 0 \\ 0\% & \text{otherwise} \end{cases}$$

> [!NOTE]
> Tests configured with `negativeMarks: 0` incur zero penalty on wrong responses. When penalties exceed earned marks, negative totals are preserved accurately without artificial zero-clamping.

---

## 🏗️ Architecture & Directory Structure

```text
ABHI-MOCK-TEST/
├── .github/workflows/
│   ├── ci.yml                     # Lint, Prisma generate, test suite & production build CI
│   └── deploy.yml                 # Automated Cloudflare Pages deployment workflow
├── functions/api/
│   └── [[path]].ts                # Cloudflare Pages Functions catch-all Edge API (620 Qs, 45 tests)
├── prisma/
│   ├── schema.prisma              # 16 Prisma models (SQLite dev / PostgreSQL production)
│   └── seed.ts                    # Idempotent database seeder (exams, subjects, tests, users)
├── public/
│   ├── _headers                   # Edge security & immutable asset cache headers
│   ├── _redirects                 # SPA fallback routing (`/* -> /index.html 200`)
│   ├── manifest.webmanifest       # PWA manifest
│   └── robots.txt / sitemap.xml   # SEO & crawler directives
├── scripts/                       # Python & Node question bank builders and JSON exporters
├── server/
│   ├── middleware/
│   │   ├── auth.ts                # JWT verification, HTTP-only cookie config, RBAC guards
│   │   └── security.ts            # Sliding-window rate limiters, CSP/HSTS, strict CORS, error handler
│   ├── routes/                    # 14 Express API route modules (auth, attempts, tests, admin, gemini...)
│   ├── validators/schemas.ts      # Zod v4 request validation schemas
│   ├── db.ts                      # Shared PrismaClient instance
│   └── scoring.ts                 # Core mathematical scoring & percentile utilities
├── src/
│   ├── components/                # Navbar, Footer, PaletteLegend, GeminiChatbot, QuestionReportModal...
│   ├── contexts/                  # AuthContext, RouterContext, ThemeContext
│   ├── data/                      # Demo question datasets (BCA & SBI PO Quant)
│   ├── lib/
│   │   ├── answerFeedback.ts      # Shared Practice-only answer evaluation helper (Node + Edge)
│   │   ├── api.ts                 # Client API wrapper
│   │   ├── dbData.json            # Bundled edge dataset (620 questions, 45 tests, 11 categories)
│   │   ├── fallbackData.ts        # Offline/local fallback data provider
│   │   ├── supabase.ts            # Supabase Auth client setup
│   │   └── logger.ts              # Structured client logger
│   ├── models/rrb/                # RRB NTPC OOP models (ExamPaper, QuestionFactory, ScoringStrategy)
│   ├── pages/                     # 27 React pages (LiveTestEnginePage, ResultPage, AdminPage...)
│   ├── App.tsx                    # Client router & layout shell
│   └── main.tsx                   # React 19 entrypoint
├── tests/
│   ├── audit.test.ts              # Zod validation & admin audit serialization tests
│   ├── auth.test.ts               # Password hashing, JWT, cookie, RBAC tests
│   ├── exam_security.test.ts      # Sanitization, expiry enforcement, idempotency & IDOR tests
│   ├── features.test.ts           # CSV/JSON import, builder clamping & question validation tests
│   ├── guest.test.ts              # Guest session isolation tests
│   ├── leaderboard.test.ts        # Leaderboard ranking & tie-breaker tests
│   ├── realtime_feedback.test.ts  # Express + Cloudflare Edge Practice feedback tests
│   ├── rrb_oop.test.ts            # RRB NTPC Strategy/Factory/Builder pattern tests
│   └── scoring.test.ts            # Scoring & percentile mathematical unit tests
├── server.ts                      # Express server entrypoint + Vite/static serving
├── wrangler.toml                  # Cloudflare Pages configuration
├── vite.config.ts                 # Vite 6 + Tailwind v4 build config
├── tsconfig.json                  # TypeScript 5.8 strict config
└── package.json                   # Scripts, dependencies & Wrangler CLI
```

---

## ⚡ Quick Start Guide

### Prerequisites
- **Node.js:** v20+ (tested on Node v22)
- **npm:** v10+

### 1. Clone the Repository
```bash
git clone https://github.com/abhishekraaj07/ABHI-MOCK-TEST.git
cd ABHI-MOCK-TEST
```

### 2. Install Dependencies
```bash
npm ci
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Update `.env` with your local configuration (`ADMIN_PASSWORD` is required by `prisma/seed.ts`):
```env
PORT=3000
DATABASE_URL="file:./dev.db"
JWT_SECRET="replace_with_a_64_hex_char_random_secret"
ADMIN_EMAIL="admin@abhimocktest.com"
ADMIN_PASSWORD="YourStrongAdminPassword123!"
GEMINI_API_KEY="your_google_gemini_api_key_here"
# Supabase Auth (optional — Google OAuth + email sign-in when configured)
SUPABASE_URL="https://your-project-ref.supabase.co"
SUPABASE_ANON_KEY="your-supabase-anon-key"
VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"
```

### 4. Generate Prisma Client & Seed Database
```bash
npx prisma generate
npx prisma db push
npm run seed
```

### 5. Start Development Server
```bash
npm run dev
```
Open **`http://localhost:3000`** in your browser.

---

## 🧪 Automated Testing & Quality Verification

Run the automated test suite (`tsx --test tests/*.test.ts`):
```bash
npm test
```

Verified suite summary (**77 / 77 passing across 19 suites**):
- `audit.test.ts` — Input validation schemas & audit serialization
- `auth.test.ts` — Bcrypt hashing, JWT signing, cookie flags & RBAC
- `exam_security.test.ts` — Question key sanitization, expiry checks, submission idempotency & IDOR checks
- `features.test.ts` — CSV/JSON parsing, custom test clamping & duration validation
- `guest.test.ts` — Guest session access control
- `leaderboard.test.ts` — Ranking aggregation & tie-breakers
- `realtime_feedback.test.ts` — Explicit Practice feedback in Express & Cloudflare Pages Edge API
- `rrb_oop.test.ts` — RRB NTPC OOP Strategy, Factory & Builder architecture
- `scoring.test.ts` — Positive/negative marking, zero-question edge cases & percentiles

TypeScript check & production builds:
```bash
# Strict TypeScript compilation (0 errors)
npm run lint

# Production client + Express server build
npm run build

# Verify Cloudflare Pages Functions bundle
npx wrangler pages functions build --outdir .wrangler/tmp-fn-check
```

---

## ☁️ Cloudflare Pages Deployment

Deploy the static Vite bundle and [`functions/api/[[path]].ts`](functions/api/%5B%5Bpath%5D%5D.ts) Edge API directly with Wrangler:

```bash
# 1. Build clean frontend static assets into dist/
npx vite build

# 2. Deploy to Cloudflare Pages (create project first if new)
npx wrangler pages deploy dist --project-name=abhi-mock-test --branch=main
```

To enable live Gemini responses on Cloudflare Pages instead of the built-in mentor fallback, add your API key as a Pages secret:
```bash
npx wrangler pages secret put GEMINI_API_KEY --project-name=abhi-mock-test
```

---

## 🛡️ Security Architecture

```text
                                 Client Browser
                                       │
          ┌────────────────────────────┴───────────────────────────┐
          ▼                                                        ▼
   HTTPS / Edge Headers                                    HTTP-Only Cookie
  CSP · HSTS · Nosniff                                    SameSite=Lax JWT
  Permissions-Policy                                               │
          │                                                        │
          ▼                                                        ▼
   Express / Edge Gateway ────────────────────────────────► Auth & RBAC Middleware
  (Strict Origin Allowlist)                               (DB Role Verification)
          │
          ├─► Sliding-Window Rate Limiters
          │     Auth: 15 req / 15m · AI: 20 req / 1m · Submit: 20 req / 10m
          │     Admin: 60 req / 1m · Reports: 10 req / 1h
          ├─► Active Exam Isolation (Strips isCorrect, explanation & shortcut)
          ├─► Server-Authoritative Timer (30s network grace; rejects expired attempts)
          └─► Idempotent Atomic Submissions (Prisma transactions)
```

### Key Safeguards
1. **No Hardcoded Admin Escalation:** Admin privileges come exclusively from database roles seeded via `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
2. **HTTP-Only Cookie Sessions:** JWTs are issued via `httpOnly`, `SameSite=Lax` cookies (`AUTH_COOKIE_OPTIONS`).
3. **Supabase Auth Verification:** Google OAuth and email sign-in run through Supabase Auth when configured; the Express server verifies the Supabase session server-side before linking it to the local account. Native email/password accounts use the JWT cookie flow, and guest mode needs no external provider.
4. **Practice-Only Explicit Feedback:** Answer keys remain stripped on active test load and auto-save; feedback is returned only on explicit Practice submissions (`submitAnswer: true`).
5. **Strict Origin CORS:** Controlled by `ALLOWED_ORIGINS` (defaults to local Vite/Express origins and `https://abhi-mock-test.pages.dev`). Add any additional production domain to `ALLOWED_ORIGINS` when pointing an Express backend to it.

---

## 🐘 Production PostgreSQL Migration Guide

1. Update the datasource provider in [`prisma/schema.prisma`](prisma/schema.prisma) to `"postgresql"`.
2. Set `DATABASE_URL` in your production environment:
   ```env
   DATABASE_URL="postgresql://user:password@db-host.provider.com:5432/abhimocktest?sslmode=require"
   ```
3. Run migrations and seed:
   ```bash
   npx prisma migrate deploy
   npm run seed
   ```
4. Build and start the server:
   ```bash
   npm run build && npm start
   ```

---

## 🔑 Seeded Accounts

After running `npm run seed`, the following accounts are available locally:

| Role | Email | Password | Access |
|---|---|---|---|
| **Administrator** | `ADMIN_EMAIL` (default `admin@abhimocktest.com`) | Value of `ADMIN_PASSWORD` in `.env` | Admin console, bulk import, dispute resolution |
| **Student (Demo)** | `student@abhimocktest.com` | Value of `SEED_STUDENT_PASSWORD` in `.env` (documented dev fallback `Student123!` when unset) | Mock tests, Practice mode, Mistake Notebook, AI mentor |

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Motion (`motion`), Lucide React, Recharts 3
- **Backend:** Node.js 22, Express 4, `tsx`, Zod v4, `jsonwebtoken`, `bcryptjs`, `cookie-parser`
- **Edge & Hosting:** Cloudflare Pages & Pages Functions (`wrangler` 4)
- **Database & Auth:** Prisma ORM 6.4 (SQLite dev / PostgreSQL prod), Supabase Auth (Google OAuth + email, when configured) alongside native JWT-cookie accounts and guest mode
- **AI Engine:** Google Gemini SDK (`@google/genai` 2.4)
- **Testing:** Node.js Native Test Runner (`node:test`, `node:assert/strict` via `tsx --test`)

---

<div align="center">
Built with ❤️ for university and competitive exam aspirants by <a href="https://github.com/abhishekraaj07">Abhishek Sharma</a>.
</div>

---

## Data source of truth

`src/lib/dbData.json` is the master dataset. `prisma/seed.ts` loads it into the database for the Express runtime; the Cloudflare Pages edge serves it directly. Edit `dbData.json` — do not regenerate it with the deprecated scripts in `scripts/`.

# PrepVise: Ace Every Interview

A full-stack MERN application for structured interview preparation — a question bank built from openly licensed sources (Open Trivia DB, Stack Exchange API, MDN) spanning DSA, Web Development, Computer Science, HR, and Aptitude, with attributed study material, timed and difficulty-adaptive mock interview sessions, spaced-repetition review, personal goals and achievements, custom question decks, company-tag filtering (tags are suggested by users and approved by admins), and a full admin console for content moderation, platform analytics, and user management.

## Tech Stack

- **Frontend:** React 19 (Vite), React Router, Axios, Recharts
- **Backend:** Node.js, Express
- **Database:** MongoDB (Mongoose ODM)
- **Auth:** JWT + bcrypt password hashing, role-based middleware (candidate / admin), account-disable enforcement
- **AI:** OpenRouter (optional) for subjective-answer grading and question explanations

## Features

**Practice & prep**
- Categorized question bank imported from real, openly licensed sources (see [Content sources](#content-sources)), with server-side search, filtering, pagination, and per-question source attribution
- **Learn** page: attributed excerpts of MDN Web Docs with links to the full pages
- Standard mock interview sessions (fixed question set, session countdown timer, auto-submit)
- Difficulty-adaptive sessions — difficulty rises/falls in real time based on a running correct-streak
- Company-tag prep paths — browse or start a session filtered by company tag. Candidates suggest tags; admins approve them
- Custom decks — curate your own question collections and practice them as a session
- Spaced repetition review queue (Leitner system) fed automatically by wrong answers and bookmarks
- Self-rating for subjective answers, feeding real mastery/score credit — or **AI grading** (via OpenRouter) that judges the answer against the reference answer and gives written feedback
- **AI-generated explanations** — a deeper, personalized "why" for any question, or specifically why a chosen wrong MCQ answer was wrong
- Per-question personal notes and issue reporting

**Progress tracking**
- Dashboard: score trend, topic-wise performance, topic mastery (difficulty-weighted), percentile rank, practice-streak heatmap, daily streak
- Goals — set a target streak / average score / weekly attempt pace, tracked with live progress bars
- Achievements — 11 unlockable badges with toast notifications
- Leaderboard, and full attempt history with domain/score filtering
- Export attempt history as CSV or a print-ready PDF summary

**Admin console**
- Question CRUD, JSON/CSV bulk import, company-tag autocomplete
- **Content Review** queue for imported/LLM-generated questions and company-tag suggestions
- User management — search, promote/demote role, disable/re-enable accounts, inspect any candidate's attempt history
- Platform analytics — attempts over time, domain breakdown, completion rate, active users
- Content moderation — review and resolve candidate-reported question flags
- Question quality tools — never-attempted questions, suspiciously low-accuracy questions, duplicate titles
- Live-tunable settings — adaptive difficulty thresholds, review intervals, session size bounds

**Platform**
- Dark/light theme toggle
- Command palette (⌘K) for fast navigation and question search

## Project Structure

```
PrepVise/
├── server/                     # Express API
│   ├── config/db.js            # MongoDB connection
│   ├── models/                 # User, Question, Attempt, Bookmark, ReviewItem,
│   │                           # Note, Deck, QuestionFlag, UserAchievement, AppSettings
│   ├── controllers/            # Route handlers (auth, question, attempt, dashboard,
│   │                           # review, note, deck, admin, content)
│   │   └── contentController.js  # Admin import trigger, candidate review, company-tag suggestions, study materials
│   ├── routes/                 # Express routers
│   ├── middleware/             # auth (JWT + disabled check), requireRole, asyncHandler, errorHandler
│   ├── utils/                  # settings, achievements, reviewLeitner, streak, csvParse
│   ├── importers/              # Open Trivia DB, Stack Exchange API, MDN importers + runner
│   ├── jobs/                   # Optional nightly import (node-cron)
│   ├── seed/                   # seed.js (demo users + import), purgeSynthetic.js
│   └── server.js               # App entry point
└── client/                     # React (Vite) frontend
    └── src/
        ├── context/            # AuthContext, ToastContext, ThemeContext
        ├── services/api.js     # Axios instance with JWT interceptor
        ├── components/         # Navbar, ProtectedRoute, TagInput, QuestionNote,
        │                       # ReportFlag, AddToDeck, TiltCard, Confetti, ...
        └── pages/               # Dashboard, QuestionBank, MockInterview, Review,
                                  # CompanyPrep, Decks, Bookmarks, Leaderboard,
                                  # Profile, AdminPanel, Login, Register
```

## Architecture

```mermaid
flowchart LR
    User["Candidate or admin (browser)"] --> SPA["React + Vite SPA"]
    SPA -->|"Axios with JWT"| API["Express server"]
    subgraph srv["Node.js server"]
        API --> MW["Middleware: CORS, JWT auth, role check, errorHandler"]
        MW --> RT["Routes and controllers"]
        RT --> UT["utils: reviewLeitner, streak, achievements, settings"]
        RT --> AIU["utils/ai.js"]
        CRON["jobs/nightly.js (node-cron, optional)"] --> IMP["importers"]
        ADM["Admin import via contentController"] --> IMP
    end
    RT --> DB[("MongoDB via Mongoose")]
    UT --> DB
    IMP --> DB
    AIU --> OR["OpenRouter API (optional)"]
    IMP --> OTDB["Open Trivia DB"]
    IMP --> SE["Stack Exchange API"]
    IMP --> MDN["MDN content on GitHub"]
```

- **React SPA**: `client/src/` (`pages/`, `components/`, `services/api.js` Axios instance with JWT interceptor).
- **Express entry, middleware and routes**: `server/server.js`, `server/middleware/`, `server/routes/`, `server/controllers/`.
- **Data store**: `server/models/` (Mongoose schemas) via `server/config/db.js`.
- **AI grading and explanations**: `server/utils/ai.js`, used by `attemptController.js` and `questionController.js`.
- **Content importers and nightly job**: `server/importers/` (`opentdb.js`, `stackexchange.js`, `mdn.js`), `server/jobs/nightly.js` (enabled with `ENABLE_IMPORT_CRON=true`).

## Setup

### 1. Backend

```bash
cd server
npm install
cp .env.example .env   # fill in MONGO_URI and JWT_SECRET
npm run seed             # creates admin/candidate demo users, then imports real content (needs internet, a few minutes)
npm run dev               # starts API on http://localhost:5000
```

AI grading/explanations are optional — set `OPENROUTER_API_KEY` in `server/.env` (get one at https://openrouter.ai/keys). Without it, those features return a clear "not configured" message and manual self-rating still works.

Demo accounts created by the seed script (local development only; never use these credentials on a deployed instance):

| Role      | Email                  | Password       |
|-----------|-------------------------|-----------------|
| Admin     | admin@prepwise.com      | Admin@123        |
| Candidate | candidate@prepwise.com  | Candidate@123    |

### 2. Frontend

```bash
cd client
npm install
cp .env.example .env   # set VITE_API_URL if backend isn't on localhost:5000
npm run dev               # starts Vite dev server, default http://localhost:5173
```

If port 5173 is occupied, Vite/`npm run dev` will pick the next free port — update `CLIENT_ORIGIN` in `server/.env` to match so CORS allows it.

## API Overview

### Auth (`/api/auth`)
| Method | Endpoint    | Access        | Description                          |
|--------|-------------|----------------|----------------------------------------|
| POST   | /register   | Public         | Register a candidate account           |
| POST   | /login      | Public         | Log in, returns JWT                     |
| GET    | /me         | Authenticated  | Current user profile                    |
| PUT    | /me         | Authenticated  | Update name                             |
| PUT    | /password   | Authenticated  | Change password                         |
| PUT    | /goals      | Authenticated  | Set target streak / score / weekly attempts |

### Questions (`/api/questions`)
| Method | Endpoint          | Access        | Description                          |
|--------|-------------------|----------------|----------------------------------------|
| GET    | /                 | Authenticated  | Paginated list/search/filter (domain, difficulty, companyTag, type, search) |
| GET    | /:id              | Authenticated  | Get one question                        |
| GET    | /bookmarks        | Authenticated  | List bookmarked questions               |
| GET    | /daily/today      | Authenticated  | Today's daily challenge question        |
| GET    | /companies        | Authenticated  | Distinct company tags with question counts |
| POST   | /:id/bookmark     | Authenticated  | Toggle bookmark (auto-enters review queue) |
| POST   | /:id/flag         | Authenticated  | Report a question for admin review      |
| POST   | /:id/ai-explain   | Authenticated  | AI-generated explanation for a question (optionally relative to a given answer) |
| POST   | /                 | Admin          | Create a question                       |
| PUT    | /:id              | Admin          | Update a question                       |
| DELETE | /:id              | Admin          | Delete a question                       |
| POST   | /import           | Admin          | Bulk import questions from JSON or CSV  |

### Attempts (`/api/attempts`)
| Method | Endpoint                          | Access        | Description                          |
|--------|------------------------------------|----------------|----------------------------------------|
| POST   | /start                            | Authenticated  | Start a session (standard, adaptive, deck-based, or company-filtered) |
| POST   | /:id/submit                       | Authenticated  | Submit a standard session; auto-scores MCQs |
| POST   | /:id/next                         | Authenticated  | Grade one question and fetch the next (adaptive mode) |
| PATCH  | /:id/answers/:questionId/self-rate | Authenticated  | Self-rate a subjective answer; recomputes score |
| POST   | /:id/answers/:questionId/ai-grade | Authenticated  | AI-grade a subjective answer against the reference answer; recomputes score |
| GET    | /                                  | Authenticated  | Paginated attempt history with domain/score/date filters |
| GET    | /:id                               | Authenticated  | View a single attempt in detail          |

### Dashboard (`/api/dashboard`)
| Method | Endpoint       | Access        | Description                          |
|--------|-----------------|----------------|----------------------------------------|
| GET    | /               | Authenticated  | Total attempts, average score, topic breakdown |
| GET    | /mastery        | Authenticated  | Difficulty-weighted mastery per domain  |
| GET    | /percentile     | Authenticated  | Percentile rank per domain among candidates |
| GET    | /leaderboard    | Authenticated  | Top candidates by average score          |
| GET    | /achievements   | Authenticated  | Achievement definitions + earned status |
| GET    | /admin          | Admin          | Platform-wide usage stats                |

### Reviews, Notes, Decks
| Method | Endpoint                    | Access        | Description                          |
|--------|------------------------------|----------------|----------------------------------------|
| GET    | /api/reviews/due             | Authenticated  | Paginated spaced-repetition queue       |
| POST   | /api/reviews/:questionId/grade | Authenticated | Grade a review item (correct/wrong)     |
| GET/PUT/DELETE | /api/notes/:questionId | Authenticated | Personal note on a question             |
| GET/POST | /api/decks                  | Authenticated  | List / create decks                     |
| GET/DELETE | /api/decks/:id             | Authenticated  | View / delete a deck                    |
| POST/DELETE | /api/decks/:id/questions[/:questionId] | Authenticated | Add / remove a question from a deck |

### Admin (`/api/admin`, admin-only)
| Method | Endpoint                    | Description                          |
|--------|------------------------------|----------------------------------------|
| GET    | /users                       | Search/paginate users                   |
| PATCH  | /users/:id/role              | Promote/demote a user                   |
| PATCH  | /users/:id/status            | Disable/re-enable a user                |
| GET    | /users/:id/attempts          | View a candidate's attempt history      |
| GET    | /attempts/:id                | Full attempt detail (any user)          |
| GET    | /analytics                   | Platform-wide analytics                 |
| GET    | /flags                       | List question flags (open/resolved)     |
| PATCH  | /flags/:id                   | Resolve/reopen a flag                   |
| GET    | /question-quality            | Never-attempted, low-accuracy, duplicate-title questions |
| GET/PUT | /settings                   | Read/update tunable app settings        |

## Data Model Summary

- **User** — name, email, hashed password, role (`candidate` \| `admin`), `disabled`, `dailyStreak`/`longestStreak`, `timezoneOffsetMinutes`, `goals`
- **Question** — domain (`DSA` \| `Web Development` \| `HR` \| `Aptitude`), type (`mcq` \| `subjective`), difficulty, companyTags, title, options/correctOptionIndex or modelAnswer, explanation
- **Attempt** — user, domain, mode (`standard` \| `adaptive`), the exact `questionIds` issued at session start, per-question answers with correctness/grading source (`self` \| `ai`)/AI feedback, score, adaptive state, timestamps
- **Bookmark** — user + question pair (unique index)
- **ReviewItem** — Leitner-box spaced-repetition state per user/question
- **Note** — personal free-text note per user/question
- **Deck** — user-owned named collection of question IDs
- **QuestionFlag** — user-reported issue on a question, with a resolution status
- **UserAchievement** — earned achievement keys per user
- **AppSettings** — singleton doc for adaptive thresholds, review intervals, session size bounds

## Scope Notes

Live video interviewing and payment integration are out of scope for this version and are listed as future enhancements. AI-based subjective answer grading and AI question explanations are implemented (optional, via OpenRouter — see Setup).

## License

[MIT](LICENSE)

Built for 22MDC55 — Full Stack Development Laboratory.

## Content sources

Questions and study material are imported, not generated from templates. Every imported item stores its source, link, licence and attribution, which the app shows next to the question.

| Source | What it provides | Licence | Goes live |
|---|---|---|---|
| [Open Trivia DB](https://opentdb.com) | Computer-science and maths multiple-choice questions | CC BY-SA 4.0 | Directly |
| [Stack Exchange API (Stack Overflow)](https://api.stackexchange.com) | High-score questions with an accepted answer (DSA, web, CS), as subjective questions | CC BY-SA 4.0 / 3.0 (by post date) | After admin approval |
| [MDN Web Docs](https://github.com/mdn/content) | Study material excerpts on the **Learn** page; with `OPENROUTER_API_KEY` set, an LLM also drafts MCQs grounded in each page | CC BY-SA 2.5 | Material directly; questions after admin approval |

Run the importers with `npm run import` (or `npm run import -- opentdb mdn`), or turn on the nightly job with `ENABLE_IMPORT_CRON=true` (schedule in `IMPORT_CRON`). Imports are idempotent. Admins can also trigger one from **Admin > Content Review**.

Not used on purpose: LeetCode, GeeksforGeeks, InterviewBit and IndiaBIX (copyrighted, scraping breaks their terms) and Glassdoor (no legitimate bulk source). HR questions are not covered by a free source yet: add your own through the admin console or bulk import.

Upgrading a database seeded by the old template generators: `npm run purge-synthetic` (dry run) then `npm run purge-synthetic -- --yes` removes questions that have no source. Back up first.

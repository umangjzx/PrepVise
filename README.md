# PrepWise: Ace Every Interview

A full-stack MERN application for structured interview preparation — a 53,000+ question bank spanning DSA, Web Development, HR, and Aptitude, timed and difficulty-adaptive mock interview sessions, spaced-repetition review, personal goals and achievements, custom question decks, company-specific prep paths, and a full admin console for content moderation, platform analytics, and user management.

Built for 22MDC55 — Full Stack Development Laboratory.

## Tech Stack

- **Frontend:** React 19 (Vite), React Router, Axios, Recharts
- **Backend:** Node.js, Express
- **Database:** MongoDB (Mongoose ODM)
- **Auth:** JWT + bcrypt password hashing, role-based middleware (candidate / admin), account-disable enforcement

## Features

**Practice & prep**
- Categorized question bank (53,000+ questions) with server-side search, filtering, and pagination
- Standard mock interview sessions (fixed question set, session countdown timer, auto-submit)
- Difficulty-adaptive sessions — difficulty rises/falls in real time based on a running correct-streak
- Company-specific prep paths — browse or start a session filtered to a target company's questions
- Custom decks — curate your own question collections and practice them as a session
- Spaced repetition review queue (Leitner system) fed automatically by wrong answers and bookmarks
- Self-rating for subjective answers, feeding real mastery/score credit
- Per-question personal notes and issue reporting

**Progress tracking**
- Dashboard: score trend, topic-wise performance, topic mastery (difficulty-weighted), percentile rank, practice-streak heatmap, daily streak
- Goals — set a target streak / average score / weekly attempt pace, tracked with live progress bars
- Achievements — 11 unlockable badges with toast notifications
- Leaderboard, and full attempt history with domain/score filtering
- Export attempt history as CSV or a print-ready PDF summary

**Admin console**
- Question CRUD, JSON/CSV bulk import, company-tag autocomplete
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
│   │                           # review, note, deck, admin)
│   ├── routes/                 # Express routers
│   ├── middleware/             # auth (JWT + disabled check), requireRole, asyncHandler, errorHandler
│   ├── utils/                  # settings, achievements, reviewLeitner, streak, csvParse
│   ├── seed/                   # Large-scale question generators + seed.js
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

## Setup

### 1. Backend

```bash
cd server
npm install
cp .env.example .env   # fill in MONGO_URI and JWT_SECRET
npm run seed             # creates admin/candidate demo users + 50,000+ seeded questions
npm run dev               # starts API on http://localhost:5000
```

Demo accounts created by the seed script:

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

- **User** — name, email, hashed password, role (`candidate` \| `admin`), `disabled`, `dailyStreak`/`longestStreak`, `goals`
- **Question** — domain (`DSA` \| `Web Development` \| `HR` \| `Aptitude`), type (`mcq` \| `subjective`), difficulty, companyTags, title, options/correctOptionIndex or modelAnswer, explanation
- **Attempt** — user, domain, mode (`standard` \| `adaptive`), per-question answers with correctness/self-rating, score, adaptive state, timestamps
- **Bookmark** — user + question pair (unique index)
- **ReviewItem** — Leitner-box spaced-repetition state per user/question
- **Note** — personal free-text note per user/question
- **Deck** — user-owned named collection of question IDs
- **QuestionFlag** — user-reported issue on a question, with a resolution status
- **UserAchievement** — earned achievement keys per user
- **AppSettings** — singleton doc for adaptive thresholds, review intervals, session size bounds

## Scope Notes

Live video interviewing, AI-based subjective answer grading, and payment integration are out of scope for this version (see `PrepWise_Scope_FR_OnePage.pdf`) and are listed as future enhancements.

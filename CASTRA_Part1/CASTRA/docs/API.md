# CASTRA API Documentation

All mutating endpoints verify CSRF `Origin` headers and require authentication unless explicitly marked public.

## Authentication (`/api/auth/*`)
- `POST /api/auth/register` — Create a new `PLAYER` account, initialize profile/wallet, send verification email, set HTTP-only session cookie.
- `POST /api/auth/login` — Authenticate with email or username + password (rate-limited, bcryptjs verified).
- `POST /api/auth/logout` — Revoke server-side session token and clear cookie.
- `GET /api/auth/me` — Retrieve active session user + unread notification count.
- `POST /api/auth/forgot-password` — Issue expiring SHA-256 hashed reset token.
- `POST /api/auth/reset-password` — Reset password using valid token and revoke active sessions.
- `POST /api/auth/verify-email` — Mark account email verified via token.

## Learning & Practice
- `GET /api/learn?language=slug` — List courses and per-user lesson progress.
- `GET /api/learn/[slug]` — Course outline, lessons, examples, quizzes, and linked challenges.
- `POST /api/learn/progress` — Save lesson completion & award one-time lesson XP atomically.
- `GET /api/challenges?q=&language=&difficulty=&topic=&minXp=` — Search & filter published challenges.
- `GET /api/challenges/[id]` — Fetch challenge details (masks hidden test cases & gates editorial solutions until solved or GM).
- `POST /api/submissions` — Execute (`RUN`) or judge (`SUBMIT`) code via isolated judge engine. Updates submissions, challenge completions, atomic XP/wallet rewards, streaks, missions, achievements, rank snapshots, battle scoreboards, and competition standings.

## Progression & Economy
- `GET /api/dashboard` — Aggregated player KPIs, 7-day XP chart, language proficiency, daily missions, recommendations, competitions, recent activity.
- `GET /api/leaderboard?scope=&key=&q=&page=` — Database-driven leaderboards (`GLOBAL`, `WEEKLY`, `MONTHLY`, `ALL_TIME`, `SEASONAL`, `LANGUAGE`, `COMPETITION`).
- `GET /api/missions` / `POST /api/missions` — List missions with progress; atomically claim completed mission rewards.
- `GET /api/achievements` — List achievements with unlock conditions & progress.
- `GET /api/wallet` — Wallet balance, lifetime earnings, reward config, XP & wallet transaction ledgers.
- `GET /api/profile/[username]` — Public profile, language proficiency, badges, battle history.
- `GET /api/notifications` / `PATCH /api/notifications` — List notifications and mark read.
- `PATCH /api/settings` — Update bio, country, preferred language, theme, or password.

## Battles & Competitions
- `GET /api/battles` / `POST /api/battles` — List rooms/invites or create a Duel/Team/Private battle room.
- `GET /api/battles/[id]` / `POST /api/battles/[id]` — Fetch live battle state & execute actions (`join`, `ready`, `start`, `invite`, `finish`).
- `GET /api/competitions` / `GET /api/competitions/[slug]` / `POST /api/competitions/[slug]` — List, view standings/challenges, and register.

## Game Master Admin APIs (`/api/admin/*`, requires `role = GAME_MASTER`)
- `GET /api/admin/overview` — Platform metrics, audit logs, high-value/flagged wallet transactions.
- `GET / PATCH /api/admin/players` — Search players, suspend/restore accounts, update roles.
- `GET / POST / PATCH / DELETE /api/admin/challenges` — Full challenge & test case CRUD + publish toggle.
- `GET / POST / PATCH / DELETE /api/admin/learning` — Courses & lessons CRUD + publish toggle.
- `GET / POST / PATCH /api/admin/competitions` — Competition creation, challenge assignment, status management.
- `GET / POST /api/admin/economy` — Reward config updates, announcements, seasons, missions, transaction ledger review.

## WebSocket Endpoint (`/api/ws`)
Authenticated via the HTTP-only `castra_session` cookie during HTTP Upgrade.
- Client -> Server: `{ "type": "join", "room": "battle:<id>" }`, `{ "type": "leave", "room": "battle:<id>" }`, `{ "type": "ping" }`
- Server -> Client events: `connected`, `notification`, `presence`, `battle:created`, `battle:started`, `battle:scoreboard`, `battle:update`, `battle:completed`, `pong`.

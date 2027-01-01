# CASTRA — Programming Learning & Competitive Coding Platform

CASTRA is a full-stack, database-driven programming learning and competition platform built with **Next.js 15**, **React 19**, **TypeScript**, **PostgreSQL 16**, **Prisma ORM**, **Tailwind CSS**, **Monaco Editor**, and **WebSockets**.

Designed with a warm, calm, Claude-inspired minimalist aesthetic (parchment light mode and warm charcoal dark mode).

## Supported Languages (8)
1. **C** (`gcc`)
2. **C++** (`g++`)
3. **Python** (`python3`)
4. **Java** (`javac` / `java`)
5. **JavaScript** (`node`)
6. **SQL** (Isolated in-memory SQLite WASM sandbox — blocks DDL/DML mutations)
7. **HTML** (Live sandboxed iframe preview + automated JSDOM semantic/accessibility evaluation)
8. **CSS** (Live sandboxed iframe preview + automated PostCSS AST rule evaluation)

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js 20+ (tested on Node 22)
- PostgreSQL 16+ (or Docker Compose)
- Compilers/runtimes if using `JUDGE_ENGINE=local` (`gcc`, `g++`, `python3`, `javac`/`java`, `node`)

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env and set a strong random SESSION_SECRET (openssl rand -hex 32)
```

### 3. Start PostgreSQL
```bash
docker compose up -d postgres
```

### 4. Install, Migrate & Seed
```bash
npm install
npx prisma migrate deploy
npm run db:seed
```

### 5. Launch CASTRA (Next.js + WebSocket Server)
```bash
npm run dev
```
Visit `http://localhost:3000`.

### Default Seeded Game Master Credentials (Local Setup Only)
- **Email:** `gm@castra.local`
- **Password:** `CastraGM#2026` (override via `SEED_GM_EMAIL` and `SEED_GM_PASSWORD` before seeding; change immediately in production!)

## Code Execution Infrastructure

CASTRA supports three pluggable judging backends via `JUDGE_ENGINE` in `.env`:

| Mode | Recommended Use | How It Works |
|---|---|---|
| `judge0` | **Production** | Calls an external or self-hosted Judge0 CE/Pro API (`JUDGE0_API_URL`, optional `JUDGE0_API_KEY` & `JUDGE0_API_HOST`). |
| `docker` | **Self-hosted Production** | Executes each submission in an ephemeral container from `judge-worker/Dockerfile` with `--network=none`, `--memory`, `--cpus=1.0`, `--pids-limit=64`, `--cap-drop=ALL`, `--security-opt=no-new-privileges`, and unprivileged user `65534:65534`. Build via `docker compose --profile build-only build judge-sandbox`. |
| `local` | **Local Dev Only** | Runs in isolated temp directories with minimal environment variables and hard `SIGKILL` timeouts. Never use `local` for untrusted public internet traffic. |

SQL runs safely in-memory via `sql.js` (WASM SQLite) with mutating statements rejected. HTML/CSS run inside a sandboxed `<iframe sandbox="allow-scripts">` preview and are evaluated server-side via `jsdom` and `postcss`.

## External Credentials You May Configure
- **PostgreSQL:** `DATABASE_URL`
- **Session Signing:** `SESSION_SECRET`
- **Judge0 API (if `JUDGE_ENGINE=judge0`):** `JUDGE0_API_URL`, `JUDGE0_API_KEY`, `JUDGE0_API_HOST`
- **SMTP Email (optional):** `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (when omitted in dev with `ENABLE_DEV_OUTBOX="true"`, emails are stored in the `DevEmailOutbox` table and reset links are returned for local testing).

## Scripts & Testing
```bash
npm run typecheck       # TypeScript strict check
npm run lint            # ESLint check
npm test                # Vitest unit & real multi-language judge integration tests
npm run build           # Prisma generate + production Next.js build
npm run start           # Production HTTP + WebSocket server (server.ts)
npm run db:studio       # Inspect PostgreSQL data with Prisma Studio
```

## Production Deployment
```bash
docker compose up --build -d
```
Ensure `NODE_ENV=production`, `ENABLE_DEV_OUTBOX=false`, `JUDGE_ENGINE=judge0` (or `docker`), HTTPS termination via reverse proxy (Nginx/Caddy), and strong secrets are configured.

## Documentation
- [API Documentation](docs/API.md)
- [Security & Backup Guide](docs/SECURITY.md)

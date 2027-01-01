# CASTRA Security & Reliability Guide

## Implemented Controls
1. **Authentication:** Opaque random session tokens stored as HMAC-SHA256 hashes in PostgreSQL (`Session`). Cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production.
2. **Passwords:** Hashed with `bcryptjs` (cost factor 12).
3. **RBAC:** Every admin endpoint calls `requireGameMaster()` on the server and records actions in `AuditLog`.
4. **Atomic Economy:** Rewards are written inside `prisma.$transaction` using unique `idempotencyKey` constraints on `XpTransaction` and `WalletTransaction`, plus a unique `(userId, challengeId)` constraint on `ChallengeCompletion`. Duplicate submissions or race conditions cannot grant duplicate rewards.
5. **SQL Injection & XSS:** Parameterized Prisma queries everywhere; HTML/CSS preview runs inside a sandboxed `<iframe sandbox="allow-scripts">` without `allow-same-origin`.
6. **CSRF Protection:** `SameSite=Lax` cookies plus `Origin`/`Host` verification on mutating endpoints.
7. **Rate Limiting:** PostgreSQL-backed sliding-window limiter on auth and code execution endpoints.
8. **Secrets Hygiene:** No API keys, tokens, or database URLs are exposed via `NEXT_PUBLIC_*`.

## Code Execution Isolation
- Always run `JUDGE_ENGINE=judge0` or `JUDGE_ENGINE=docker` in production.
- `docker` mode runs with `--network=none`, `--cap-drop=ALL`, `--security-opt=no-new-privileges`, `--pids-limit=64`, memory/CPU caps, and unprivileged UID `65534`.
- SQL evaluations run in fresh in-memory `sql.js` instances and reject DDL/DML keywords (`DROP`, `ALTER`, `INSERT`, `UPDATE`, `DELETE`, `ATTACH`, `PRAGMA`, etc.).

## PostgreSQL Backup & Restore
```bash
# Daily compressed backup
pg_dump "$DATABASE_URL" | gzip > castra_backup_$(date +%Y%m%d).sql.gz

# Restore
gunzip -c castra_backup_20261223.sql.gz | psql "$DATABASE_URL"
```
Automate backups via cron or managed PostgreSQL point-in-time recovery (PITR).

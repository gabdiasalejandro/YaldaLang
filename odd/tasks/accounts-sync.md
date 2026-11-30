# Optional accounts and event sync

Objective: optional username/password accounts that sync progress events across devices (AGENTS.md
§5.2, §7), with SQLite. Branch: `feat/remake-v2`. Delivery: ask-on-risk. Checks: `pnpm test`,
`pnpm check`, `pnpm test:offline`; API tests with Vitest.

## Specs

- **S1 — Optional.** User: "que no obligue a iniciar sesión, solo ponemos un botón arriba de iniciar
  sesión/registrarse y yap que se sincronice a partir de ahí". The app works exactly as today without
  an account. A button at the top opens sign in / sign up. Once signed in, progress syncs.
- **S2 — Credentials.** User: "sencillo, solo username y contraseña". Contract in
  packages/shared/src/sync.ts (username 3–32 `[a-z0-9_]`, lowercased; password 8–200).
- **S3 — Storage.** User: "vamos a usar sqlite". One SQLite file (Node 26 `node:sqlite`) in the API
  container's persistent `/data`. Tables: `user` (id, username unique, password hash), `session`
  (token hash, user, expiry), `event` (id uuid PK from the client, user_id, type, payload json,
  occurred_at, device_id, server_seq autoincrement cursor).
- **S4 — Sync.** `POST /sync {cursor, events}` inserts events idempotently by id (an id that exists
  for another user is rejected, never overwritten), returns this account's events above the cursor
  (oldest first, bounded), the new cursor and `more`. The client uploads every local event the server
  lacks (all of them on first sign in, so existing local progress merges), stores the cursor, imports
  downloaded events into IndexedDB idempotently, and syncs: after signing in, on app start with a
  session, after each recorded event (debounced), and when the browser comes back online. Offline the
  app keeps working; failures retry later and never block study.
- **S5 — Sign out.** Assumption (flagged to the user): sign out first syncs, then deletes local
  progress, so another account on the same device starts clean.
- **S6 — Security.** Passwords hashed with scrypt + per-user salt (Node crypto); session = random
  token in an HttpOnly, Secure, SameSite=Lax cookie, stored hashed; login/register rate-limited per IP
  and username; CORS with credentials only for the origins in `WEB_ORIGINS` (exact match; default
  `https://lang.yaldapika.com,https://prueba.yaldapika.com`); JSON body size limits; generic
  "credentials" error on bad login (no user enumeration beyond "taken" on register).
- **S7 — Deploy.** API as a Rosemary `api` project (`lang-api.yaldapika.com`, Docker, `/data`
  persistent), web reads the API base URL from `VITE_API_URL`; docs/deploy.md and AGENTS.md updated
  (SQLite and own minimal auth instead of Postgres/Drizzle/Better Auth).

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T0 | S2, S4 | inline: packages/shared/src/sync.ts contract | done | c21f9b8 |
| T1 | S2–S4, S6, S7 (API part) | delegated, parallel with T2 (apps/api, deploy/) | done: 26 RED→GREEN + 3, docker build ok | 7799fd9 |
| T2 | S1, S4, S5 (client) | delegated, parallel with T1 (packages/engine, apps/web, i18n, tools/web) | done: RED→GREEN, 119 tests | c21f9b8 |
| T3 | S6 | independent verifier (Risk item 2: auth) | done: S1–S5, S7 pass; B1 fixed, rechecked | 22b9ec9 |
| T4 | S7 | end-to-end check, docs, deploy (needs user authorization for the VPS) | pending | — |

## Log

- **L1 (2026-11-30, user):** "Qué tanto costaría ya implementar cuentas para compartir progreso entre
  dispositivos aunque perdamos parte del local first? sencillo, solo username y contraseña." Then: "no
  te preocupes por el dominio viejo, solo lo usé yo para probar. aún no hay usuarios. vamos a usar
  sqlite, puedes irlo implementando? que no obligue a iniciar sesión, solo ponemos un botón arriba de
  iniciar sesión/registrarse y yap que se sincronice a partir de ahí".
- **L2 (2026-11-30, user):** "para el cors tmb el dominio de prueba que es prueba.yaldapika.com, no?"
  → S6 changed to a configurable origin list; prueba.yaldapika.com was not among the Rosemary projects
  listed on 2026-11-30 (`lab ls`), so it may not exist yet.
- **L3 (T2):** uploads tracked with `synced:<id>` marks, cursor `sync:cursor`, one sync in flight,
  401 → signed out; sign-out refuses (`unsynced`) when the final sync fails; bookmarks/settings kept
  on sign-out; deriveProgress ignores unknown event types. To reconcile with T1: client expects JSON
  from logout (T1 spec says 204), dev port 8787 guessed.
- **L4 (T1 + parent):** API on node:sqlite + Hono; 204 on logout reconciled in the client (e4165fe,
  RED→GREEN); flaky same-millisecond ordering in an engine test fixed. Local two-device e2e passed
  (sign up on A uploads local progress, sign in on B imports it, wrong password message, sign out
  clears B). `pnpm check` 206 tests. Blocked by permission settings: root `.env.example` and
  `apps/web/.env.example` (port 8787 → should be 8080) — left to the user.
- **L5 (T3):** verifier: isolation, SQL injection, sessions, scrypt, CORS/CSRF pass. Blocker B1:
  spoofable `cf-connecting-ip` bypassed the per-IP limit and grew memory (166→752 MB). One correction
  (22b9ec9, 3 RED→GREEN): only valid IPs trusted, limiter capped at 50 000 keys, exact JSON media type.
  Recheck limited to B1: garbage headers share one bucket (29 990/30 000 limited); 90 000 valid
  spoofed IPs peak 209 MB RSS with a 160 MB heap and the server stays up. Remaining condition for
  deploy: the VPS must accept only Cloudflare on 80/443, otherwise valid spoofed IPs still bypass the
  per-IP limit (per-username limit holds). Advisories left: username lockout by others (A1),
  cross-account id silently ignored (A3), sign-out race and 401 leftovers on shared devices (A5).

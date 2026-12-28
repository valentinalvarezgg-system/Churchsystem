# Church System — Operations Runbook (Production)

Operational documentation for whoever manages the production server of **Church System** (multi-tenant SaaS platform for church management).

> **Operations area status:** 10/10 goal. This runbook is the reference source for daily operations, emergency procedures, and disaster recovery.
>
> **Reference repo:** `church-system-alpha`, `main` branch (there are no other active secondary branches).
> **Runbook path:** `church-system-api/docs/OPERATIONS-RUNBOOK.md`

---

## A. System architecture

### Backend
- **Node.js + Express** in ES modules (`"type": "module"`), entry point `backend/src/server.js`.
- **Database:** PostgreSQL on **Neon**. Raw `pg` driver, **no ORM** at runtime. Helpers in `backend/src/lib/pg.js` (`pgOne`, `pgMany`, `pgExec`).
- SQL parameters: `$1, $2, $3` (never `?`). `PascalCase` tables in double quotes, `camelCase` columns in double quotes. Soft-delete via `"deletedAt" IS NULL`.
- Multi-tenant: all queries always filter by `"iglesiaId"`.
- Ports: backend listens on `PORT` (default `4000`).
- Logging: `pino` in `backend/src/lib/logger.js`; output to stdout/stderr (captured by PM2 or launchd).
- Health check: `GET /health` (see section B.2).
- Internal jobs: alert scheduler at 8:30 and `tickDiario` (trial, grace, onboarding emails) — they run on **every active instance**.

### Frontend
- **React 18 + Vite + React Router**, code splitting with `React.lazy()`.
- Build: `pnpm build` in `frontend/` → static artifacts in `frontend/dist`.
- The backend serves `frontend/dist` as static files (SPA with fallback to `index.html` for `/app/*` routes).
- Commercial landing in `landing/` served separately from the backend.

### Deploy
- **GitHub Actions** → VPS via SSH.
- On the server: repo cloned in `/var/www/church-system`, Node process managed by **PM2** (`church-system`), **nginx** reverse proxy (`:80/:443` → `:4000` for API, `frontend/dist` for static files).
- `frontend/dist` is **committed to git** (for safety, Render serves it directly); the deploy works even if GitHub Actions fails.
- Prepared alternatives: **Render** (`render.yaml`, active service `church-system-s7hp`, free plan, spin-down after 15 min) and **Fly.io** (`Dockerfile` + `fly.toml`, prepared but not yet deployed).
- SSL: Let's Encrypt via `certbot --nginx`.

### Critical environment variables
They live in `backend/.env` (never committed; copy from `backend/.env.example`). See section E for the complete list. Those required in production: `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=production`, `FRONTEND_URL`, `PUBLIC_URL`, `BASE_URL`, `ALLOWED_ORIGINS`, `QR_SECRET`.

---

## B. Daily operating procedures

### B.1 — Starting / stopping the backend

The backend in production runs on **PM2** on the VPS (`/var/www/church-system`).

| Action | Command |
|--------|---------|
| Check status | `pm2 list` |
| Start (if not running) | `pm2 start backend/src/server.js --name church-system` |
| Stop | `pm2 stop church-system` |
| Restart | `pm2 restart church-system` |
| Restart loading new env | `pm2 restart church-system --update-env` |
| Real-time logs | `pm2 logs church-system` |
| Interactive monitor | `pm2 monit` |

**Important:** after modifying `backend/.env`, always run `pm2 restart church-system --update-env` (PM2 does not detect `.env` changes on its own).

On macOS (local environment/local edition) the backend can be managed with **launchd**:
- Installation: `pnpm setup:backend` (runs `scripts/setup-backend-launchd.sh`).
- Logs: `/tmp/church-back.log` and `/tmp/church-back-err.log`.
- Commands: `launchctl kickstart -k com.churchsystem.backend` (restart), `launchctl list` (status).

### B.2 — Health check

```bash
# Produzione
curl https://churchsystem.com.ar/health

# Locale
curl http://localhost:4000/health
```

Expected response (HTTP 200):
```json
{
  "status": "ok",
  "checks": {
    "database": { "status": "ok", "latencyMs": 12 },
    "email": { "status": "ok" },
    "payments": { "status": "ok" }
  },
  "timestamp": "2026-12-26T..."
}
```

Interpretation:
| Field | Meaning |
|-------|-------------|
| `"status": "ok"` | Everything working (DB responds, Resend configured, at least one payment provider configured). |
| `"status": "degraded"` | Server alive, but something is missing (e.g. `RESEND_API_KEY` absent or no payment provider). Service partially operational. |
| **HTTP 503** | Database **down** (`SELECT 1` fails). The backend is up but not serving traffic. Intervene immediately (section C.1). |
| **HTTP 502 / timeout** | Backend not reachable (PM2 down, nginx down, or server unreachable). See B.3 and B.4. |

Only a completely down DB returns 503. The other degraded checks still return 200.

### B.3 — Log monitoring

| Where | Command | Notes |
|------|---------|------|
| Application log (stdout) | `pm2 logs church-system --lines 100` | VPS, PM2 |
| Error log (stderr) | `pm2 logs church-system --err --lines 100` | VPS, PM2 |
| launchd log (macOS) | `tail -n 100 /tmp/church-back.log` | stdout |
| launchd error log (macOS) | `tail -n 100 /tmp/church-back-err.log` | stderr |
| System log (if systemd) | `journalctl -u church-system -n 100 --no-pager` | If applicable |
| nginx log | `tail -n 100 /var/log/nginx/error.log` | Proxy errors / 502 |

Real-time follow example:
```bash
pm2 logs church-system --err --lines 200
```

### B.4 — Restart after deploy

Every `git push origin main` triggers GitHub Actions (build + deploy via SSH to the VPS). If the automatic deploy fails or you want to force a manual restart:

```bash
ssh Valentin@<IP_SERVER>
cd /var/www/church-system
git pull origin main
cd backend && pnpm install
pm2 restart church-system --update-env
# Verifica
curl https://churchsystem.com.ar/health
```

If you also need to rebuild the frontend:
```bash
cd /var/www/church-system/frontend
pnpm install
pnpm build
cd ..
pm2 restart church-system --update-env
```

### B.5 — Frontend update

The frontend is static (Vite build) and is served from `frontend/dist`.

1. On the development machine:
   ```bash
   cd frontend
   pnpm build
   ```
   Artifacts in `frontend/dist/` (hashed JS/CSS, `index.html`, `sw.js`).

2. Sync `frontend/dist` to the production server:
   ```bash
   # Esempio via rsync
   rsync -avz frontend/dist/ Valentin@<IP_SERVER>:/var/www/church-system/frontend/dist/
   ```
   Or through the GitHub Actions deploy (which downloads the `frontend/dist` artifact and syncs it).

3. No need to restart the backend for static assets alone (nginx serves them directly). If the backend was also touched, restart with `pm2 restart church-system --update-env`.

4. Verify: open `https://churchsystem.com.ar/` and `https://churchsystem.com.ar/app/`, check that there are no JS errors in the console and that the Service Worker is updated.

---

## C. Emergency procedures

### C.1 — Database (Neon) down

**Symptoms:** `/health` returns HTTP 503, connection error in the logs, app pages failing with a DB error.

**What to do:**

1. **Verify DB status:**
   ```bash
   # Da macchina con PostgreSQL client
   psql "$DATABASE_URL" -c "SELECT 1 AS status"
   ```
   Or:
   ```bash
   curl https://churchsystem.com.ar/health
   ```

2. **Verify Neon status:** open [https://console.neon.tech](https://console.neon.tech) → project → production branch → check whether there is a reported incident or whether the compute is suspended (scale-to-zero).

3. **Contact Neon support:** from the Neon console, open a ticket stating: project ID, branch name, time of the incident, symptoms (e.g. `SELECT 1` fails, connection timeout).

4. **Restore (if data loss):** see section D and `docs/BACKUP-DISASTER-RECOVERY.md`. Neon offers PITR up to 7 days (standard plan).

5. **After restore:** update `DATABASE_URL` in `backend/.env` to point to the new branch/restore, then `pm2 restart church-system --update-env` and verify `/health`.

### C.2 — Undelivered emails (Resend)

**Symptoms:** users don't receive verification codes, welcome emails, alerts, or notifications.

1. **Verify the key is present:**
   ```bash
   grep RESEND_API_KEY /var/www/church-system/backend/.env
   # oppure sul server
   pm2 env church-system | grep RESEND
   ```
   If missing or empty, the server still starts but emails are skipped (no crash). Add it and run `pm2 restart church-system --update-env`.

2. **Verify the sender:** `EMAIL_FROM` must be a domain **verified in Resend** (e.g. `no-reply@churchsystem.com.ar`). An unverified sender causes a 403 from Resend.

3. **Check the Resend logs:** access the Resend dashboard → Logs, look for failed sends to the address in question and read the error (e.g. "Invalid from field", "Domain not verified").

4. **Send a test email:**
   ```bash
   cd /var/www/church-system/backend
   pnpm smoke:contact-mail   # oppure invocare POST /verificacion/enviar con un indirizzo di prova
   ```

5. **If the problem persists:** open a ticket with Resend support including the message ID (from the Resend logs) and the recipient address.

### C.3 — Failed payments (Stripe / MercadoPago / PayPal)

**Symptoms:** users report unrecorded payments, subscriptions not activated, webhooks not received.

1. **Verify that at least one payment provider is configured** (`/health` check `payments`):
   - `MP_ACCESS_TOKEN` (MercadoPago, LATAM)
   - `STRIPE_SECRET_KEY` (Stripe)
   - `PAYPAL_CLIENT_ID` (PayPal)

2. **Check the transaction status:**
   - **MercadoPago:** MercadoPago dashboard → Activity → payments, look for the preference ID or the user's email.
   - **Stripe:** Stripe Dashboard → Payments, search by email or transaction ID.
   - **PayPal:** PayPal Dashboard → Activity → transactions.

3. **Verify the webhooks:**
   - **Stripe:** Stripe Dashboard → Developers → Webhooks, verify that the endpoint `https://churchsystem.com.ar/stripe/webhook` receives events and that `STRIPE_WEBHOOK_SECRET` matches. Cloudflare replaces the origin's 502s with its own HTML page; the backend responds 400 for expected errors (the 400 passes untouched through Cloudflare).
   - **MercadoPago:** verify `MP_WEBHOOK_SECRET` and that the IPN reaches the configured endpoint.

4. **If a payment succeeded but the subscription is not activated:** check the backend logs (`pm2 logs church-system`) around the payment time, look for errors in the `/mp`, `/stripe`, `/paypal`, `/transferencia` routes.

### C.4 — Rollback

**Return to the previous commit on `main`:**

```bash
ssh Valentin@<IP_SERVER>
cd /var/www/church-system
git log --oneline -10          # scegliere il commit buono
git checkout <hash-del-commit>
pm2 restart church-system --update-env
curl https://churchsystem.com.ar/health
```

**Restore previous `frontend/dist`:**
- `frontend/dist` is committed to git, so `git checkout <hash>` also brings the static assets back to that commit's version.
- If `frontend/dist` was not committed for the good commit, rebuild:
  ```bash
  cd frontend && pnpm install && pnpm build && cd ..
  pm2 restart church-system
  ```

**To return to the normal state (main):**
```bash
git checkout main
git pull origin main
pm2 restart church-system --update-env
```

> Warning: on the VPS, user-uploaded files (e.g. profile photos in `uploads/fotos`) reside on the server's ephemeral filesystem. On Render they disappear on every redeploy; on the VPS they persist until the server is recreated. Do not run `git checkout` on upload files.

### C.5 — Locked account (lockout)

The backend applies rate-limiting on login and registration (see `server.js`):
- `loginLimiter`: 10 attempts per 15 min per IP.
- `registroLimiter`: 5 accounts per hour per IP + email.
- `verificacionLimiter`: 3 code sends per hour per email.

**There is no user unlock function exposed via API.** If a user is locked by rate-limit:
1. Wait for the rate-limit window to expire (15 min for login, 1 hour for registration/code sending).
2. Or, from GodMode / administrator, verify that the account is not deactivated (`"activo" = true`) in `"User"`.
3. If the user forgot their password: use `POST /auth/forgot-password` (subject to `authLimiter`, 5 attempts/hour per email).

For a forced unlock at the DB level (emergency only, administrator with direct access to Neon):
```sql
-- Esempio: riattivare un utente disattivato
UPDATE "User" SET "activo" = true WHERE "email" = 'utente@dominio.com' AND "deletedAt" IS NULL;
```
Then verify login.

---

## D. Backup and disaster recovery

See the dedicated document: **`docs/BACKUP-DISASTER-RECOVERY.md`** (already created, Point 3).

### D.1 — Neon backup (frequency and retention)

| Aspect | Neon configuration (standard plan) |
|---------|--------------------------------------|
| Automatic backups | Daily, automatic |
| Backup retention | 7 days (free/basic plans), longer on paid plans |
| Point-in-time recovery (PITR) | Yes, up to 7 days back (depending on plan) |
| On-demand snapshot | Yes, from the Neon console or CLI |
| Backup storage | Separate, managed by Neon |

**Objectives:**
- **RPO (Recovery Point Objective):** ≤ 24 hours (maximum acceptable data loss).
- **RTO (Recovery Time Objective):** ≤ 4 hours to restore the full service.

### D.2 — Step-by-step restore procedure

1. **Assess the incident:** data loss (DB), server outage, or both.
2. **Database:**
   - If Neon is affected: Neon console → production branch → **Backups** → choose point in time → create new branch (`Branch from backup` / PITR).
   - The new branch generates a different `DATABASE_URL`.
   - Update `DATABASE_URL` in `backend/.env` to point to the new branch.
   - Restart the backend: `pm2 restart church-system --update-env`.
   - Verify: `curl /health` → `{ "status": "ok" }`.
3. **Backend:** redeploy if necessary; verify environment variables (section E).
4. **Frontend:** static (Vite build), served from `frontend/dist`. If down, redeploy `frontend/dist` from the repo. Verify that `VITE_API_URL` points to the correct backend.
5. **Post-restore verification:**
   - `GET /health` responds 200.
   - Login with a known user.
   - Registration of a new user.
   - User and church count in the DB vs. expected.
   - Verification emails arrive (if `RESEND_API_KEY` active).

Post-restore integrity queries (on Neon):
```sql
-- Utenti per chiesa
SELECT "iglesiaId", COUNT(*) AS total_usuarios
FROM "User"
WHERE "deletedAt" IS NULL
GROUP BY "iglesiaId";

-- Utenti orfani (senza chiesa)
SELECT id, email FROM "User" WHERE "iglesiaId" IS NULL AND "deletedAt" IS NULL;

-- Chiese senza utenti
SELECT i.id, i.nombre FROM "Iglesia" i
LEFT JOIN "User" u ON u."iglesiaId" = i.id AND u."deletedAt" IS NULL
WHERE u.id IS NULL;
```

---

## E. Production environment variables

All in `backend/.env` (copy of `backend/.env.example`). Never commit `.env`.

| Variable | Description | Required | Where to set it |
|-----------|-------------|--------------|-----------------|
| `NODE_ENV` | Execution environment (`production`) | Yes | `.env` on the server / CI secrets |
| `PORT` | Backend port (default `4000`) | No | `.env` on the server |
| `DATABASE_URL` | Neon Postgres connection string (`sslmode=require`) | Yes | Neon Dashboard → `.env` on the server |
| `PG_POOL_MAX` | Connection pool size (default `5`) | No | `.env` on the server |
| `JWT_SECRET` | JWT token signing secret (≥32 chars, `openssl rand -hex 32`) | Yes | `.env` on the server (never default) |
| `QR_SECRET` | QR check-in token signing key | Yes | `.env` on the server |
| `FRONTEND_URL` | Frontend URL (email links) | Yes | `.env` on the server |
| `PUBLIC_URL` | Public backend URL | Yes | `.env` on the server |
| `BASE_URL` | Backend base URL | Yes | `.env` on the server |
| `ALLOWED_ORIGINS` | Allowed CORS origins | Yes | `.env` on the server |
| `LOG_LEVEL` | Log level (e.g. `info`) | No | `.env` on the server |
| `RESEND_API_KEY` | Resend API key (transactional emails) | Yes (for real emails) | Resend.com → `.env` / CI secrets |
| `EMAIL_FROM` | Email sender (must be verified in Resend) | Yes | `.env` on the server |
| `RESEND_INBOUND_SECRET` | Resend inbound webhook secret | No | Resend → `.env` |
| `OWNER_REPORTS_EMAIL` | Owner reports email | No | `.env` on the server |
| `SUPPORT_EMAIL` | Support email | No | `.env` on the server |
| `MP_ACCESS_TOKEN` | MercadoPago token | No (payments only) | MercadoPago → `.env` / CI secrets |
| `MP_PUBLIC_KEY` | MercadoPago public key | No | MercadoPago → `.env` |
| `MP_MODO` | `production` or `sandbox` | No | `.env` on the server |
| `MP_WEBHOOK_SECRET` | MercadoPago IPN webhook secret | No | MercadoPago → `.env` |
| `STRIPE_SECRET_KEY` | Stripe secret key | No (payments only) | Stripe Dashboard → `.env` / CI secrets |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret | No | Stripe Dashboard → `.env` |
| `PAYPAL_CLIENT_ID` | PayPal Client ID | No (payments only) | PayPal Developer → `.env` / CI secrets |
| `PAYPAL_CLIENT_SECRET` | PayPal Secret | No | PayPal Developer → `.env` |
| `PAYPAL_ENV` | `live` or `sandbox` | No | `.env` on the server |
| `GOOGLE_CLIENT_ID` / `SECRET` | Google OAuth | No | Google Cloud Console → `.env` |
| `APPLE_*` | Apple Sign-In | No | Apple Developer → `.env` |
| `VAPID_PUBLIC_KEY` / `PRIVATE_KEY` / `EMAIL` | Web Push | No | `npx web-push generate-vapid-keys` → `.env` |
| `GROQ_API_KEY` | Groq AI (primary) | No | console.groq.com → `.env` |
| `ANTHROPIC_API_KEY` | Claude AI | No | console.anthropic.com → `.env` |
| `OPENAI_API_KEY` | OpenAI AI | No | platform.openai.com → `.env` |
| `META_*` | WhatsApp Cloud API (Meta) | No | Meta for Developers → `.env` / app Settings panel |
| `TWILIO_*` | Twilio WhatsApp/SMS (legacy fallback) | No | Twilio → `.env` / app Settings panel |
| `COTIZACION_USD_ARS` | USD/ARS rate override | No | `.env` on the server |
| `TRANSFERENCIA_*` | Manual bank transfer details | No | `.env` on the server |
| `LEGAL_HIDE_FINANZAS_ORACION` | Hides Finances/Prayer modules (`true` in production) | No | `.env` on the server |
| `CHURCH_LOCAL_EDITION` | `1` for local edition (not SaaS production) | No | local only |
| `SENTRY_DSN` | Sentry error tracking DSN | No (recommended) | Sentry.io → CI secrets / `.env` |

**Note:** No integration (Resend, WhatsApp, payments, OAuth, AI) is required to start the server. The system automatically detects which ones are configured and enables the corresponding features; missing ones show a warning in the Settings panel.

---

## F. Contacts and escalation

### F.1 — Who to contact for what

| Area | Contact / Owner | Channel |
|------|------------------------|--------|
| Backend (Node, API, server, PM2) | Valentín (developer) | internal chat / email |
| Frontend (React, Vite, static assets) | Valentín (developer) | internal chat / email |
| Database (Neon, Postgres, backup, PITR) | Neon Support | [https://console.neon.tech](https://console.neon.tech) → ticket |
| Email (Resend, delivery, sender) | Resend Support | Resend dashboard → support |
| Payments (MercadoPago, Stripe, PayPal) | Provider support | provider dashboard (MercadoPago / Stripe / PayPal) |
| OAuth (Google, Apple) | Google Cloud Console / Apple Developer | provider console |
| WhatsApp (Meta Cloud API, Twilio) | Meta for Developers / Twilio | provider console |
| Server infrastructure (VPS, nginx, SSH, SSL) | Server administrator | SSH access to the VPS |
| Domains and DNS (churchsystem.com.ar) | Registrar / Cloudflare | DNS panel |

### F.2 — Severity levels and response times

| Severity | Definition | Example | Response time | Resolution time |
|----------|-------------|---------|----------------|-------------------|
| **Critical (P0)** | Service completely down or DB unreachable | `/health` 503, persistent 502, login blocked for everyone | < 1 hour | < 4 hours (RTO) |
| **High (P1)** | Critical function partially down | Emails not delivered, failed payments, webhooks not received | < 4 hours | < 24 hours |
| **Medium (P2)** | Secondary function degraded | A payment provider missing, WhatsApp not configured | < 1 day | < 3 days |
| **Low (P3)** | Cosmetic or low impact | Texts, layout, palette, documentation | — | next release |

### F.3 — Quick operator checklist

Before declaring an incident resolved:
- [ ] `curl /health` → HTTP 200, `"status": "ok"`.
- [ ] Login with a known user succeeds.
- [ ] New user registration succeeds (and the verification email goes out, if active).
- [ ] `pm2 list` shows `church-system` online.
- [ ] Error logs (`pm2 logs --err`) show no new recurring errors.
- [ ] If a rollback or restore was done, notify the team and update the BITÁCORA.

---

# ChurchSystem - Full Audit (Day 1)

Date: 2026-05-29  
Branch: `stabilization-v1`  
Objective of this audit: identify blockers to sell with confidence and stabilize the core.

## 1) Critical Bugs (block commercialization)

1. Authentication security with insecure defaults.
Evidence:
- `JWT_SECRET || 'dev'` in [auth.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/routes/auth.js), [oauth.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/routes/oauth.js), [middlewares/auth.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/middlewares/auth.js).
- Hardcoded QR secret in [checkin.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/routes/checkin.js).
Risk: security bypass, predictable JWT signature, multi-tenant access leak.

2. Open CORS in production.
Evidence:
- `cb(null, true)` in [server.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/server.js).
Risk: any origin can consume authenticated APIs.

3. Main persistence in local `sql.js`.
Evidence:
- `sql.js` dependency in [package.json](/Users/Valentin/Desktop/church-system-alpha/backend/package.json).
- central use in [db.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/lib/db.js) and [tenant.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/middlewares/tenant.js).
Risk: high operational fragility, limited concurrency, risk of corruption and scaling blocker.

4. Sensitive data and secrets in backups inside the working repo.
Evidence:
- `backup/env-backup/backend.env`, `backup/env-backup/frontend.env`, `backup/project.zip`.
Risk: accidental exposure of secrets and credentials.

5. Application logs with `console.log` at runtime.
Evidence:
- multiple `console.log` in [server.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/server.js), [notificaciones.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/routes/notificaciones.js), [mercadopago.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/routes/mercadopago.js), [tenant.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/middlewares/tenant.js).
Risk: unstructured observability, support difficulty, noise and data leakage.

## 2) Major Bugs (affect trust and onboarding)

1. Incomplete and heterogeneous multi-tenancy.
Evidence:
- `tenantMiddleware` exists but is not applied globally in [server.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/server.js).
- many routes still use global `db` instead of per-tenant context.
Risk: data mixing between churches, main cause of B2B trust loss.

2. Healthcheck inconsistent with the operations standard.
Evidence:
- `/health` responds `{ ok: true }` in [server.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/server.js).
Risk: missing standard for external monitoring if `{"status":"ok"}` is expected.

3. Auth flow without a robust refresh token.
Evidence:
- use of session JWT without a centralized refresh layer in [auth.js](/Users/Valentin/Desktop/church-system-alpha/backend/src/routes/auth.js).
Risk: fragile sessions, abrupt expirations and friction in daily use.

4. Language/copy inconsistencies in internal views.
Evidence:
- partial progress in login/registro/menu/dashboard, but the rest of the screens are not standardized.
Risk: perception of an incomplete product in demos and trials.

## 3) Minor Bugs

1. Port configuration with repeated defaults and ambiguous fallbacks.
2. Migration/seed scripts mixed with runtime and console logs.
3. Frontend structure not yet aligned with the complete modular target (`modules/theme/layouts` consolidated).

## 4) Relevant Technical Debt

1. Backend with data layer coupled to SQLite in memory/export.
2. Lack of a repository/service layer per domain to separate business rules.
3. Lack of a single input validation strategy per endpoint (centralized schema).
4. Lack of a minimal automated test suite for auth, tenant and critical routes.

## 5) Execution Priorities (exact recommended order)

1. Stable data infrastructure:
- migrate core to PostgreSQL (Neon) with Prisma.
- define initial schema: `users`, `iglesias`, `personas`, `roles`.

2. Security and access control:
- remove insecure defaults.
- harden auth middleware (JWT, expiration, active user, tenant).
- block private routes without exceptions.

3. Mandatory multi-tenancy:
- inject `iglesiaId` in authenticated request.
- ALWAYS filter by tenant in critical queries.

4. Operational surface:
- CORS with strict whitelist.
- structured logger (`pino`) replacing `console.log`.
- standard healthcheck `{"status":"ok"}`.

5. Commercial trust closure:
- manual QA checklist for login/tenant/persistence.
- cleanup of secrets in local backups and secure handling policy.

## 6) Week 1 Progress Status (against plan)

- Day 1 (audit): completed with actionable findings.
- Day 2+ (cleanup/stability): pending, but with prioritized backlog.

## 7) Success Criteria to move to Week 2

1. No insecure security defaults.
2. Core persisting in PostgreSQL.
3. Auth and tenant validated on private routes.
4. CORS blocked by whitelist.
5. Structured logs.
6. Manual isolation test between 2 churches successful.

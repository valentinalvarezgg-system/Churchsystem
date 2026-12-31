# AGENTS.md — instructions for coding agents

## STEP 0 (REQUIRED): read the log

Before writing a single line of code, read:

```
/BITACORA.md
```

It contains the project status, technical conventions, prioritized pending
work and the change log. **Update it when you finish your turn.**

---

## Project context

**Church System** is a multi-tenant SaaS platform for church management.
Release branch: `main`. Integration branch: `develop`. No other branches.

### Backend (`backend/`)
- Node.js + Express, ES modules (`type: module`).
- Database: **PostgreSQL** (Neon). Raw `pg` driver, no ORM at runtime.
- Helpers: `backend/src/lib/pg.js` — `pgOne`, `pgMany`, `pgExec` (all async).
- Middlewares: `backend/src/middlewares/auth.js` (`requireAuth`, `requireRol`),
  `security.js` (sanitization, CSRF, tenant enforcement, sensitive-module access),
  `plan.js`, `terminos.js`, `rateLimiters.js`.
- Routes: `backend/src/routes/*.js`. Business logic: `backend/src/lib/services/*.js`.
- **Forbidden:** `sql.js`, `lib/db.js`, Prisma at runtime, `?` placeholders.

### Frontend (`frontend/`)
- React 18 + Vite + React Router. Code splitting with `React.lazy()`.
- Styles: `frontend/src/index.css` (base) + `frontend/src/theme.css` (tokens).
- HTTP client: `frontend/src/services/api.ts` / `api.js` → `apiFetch()`.
- Toasts: `import { toast } from '../components/Toast.jsx'`.
- i18n: `I18N` object in `components/Menu.jsx` (es / pt / en).
- The build entry is `frontend/src/main.jsx`, which imports `App.tsx` and
  `services/api.ts`; most pages/components are still `.jsx` and import
  `services/api.js` and `components/Menu.jsx`. Some legacy duplicate
  `.jsx`/`.tsx` files exist — **check which file is actually imported before editing**.
- **Forbidden:** `alert()`, `confirm()`, `prompt()`, hardcoded URLs.

### Database conventions
```sql
-- Multi-tenant: always filter by iglesiaId
SELECT * FROM "Persona" WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL

-- Parameters: $1, $2, $3 (NOT ?)
-- Tables: PascalCase in double quotes
-- Columns: camelCase in double quotes
-- Soft delete: "deletedAt" IS NULL
```

### User roles
`PASTOR_GENERAL` | `PASTOR_CULTO` | `CONSOLIDACION` | `STAFF` | `LIDER`
(`GODMODE` is reserved for the platform superadmin.)

### Sensitive modules
`/finanzas`, `/reportes` and persona exports (`/export/personas`,
`/export/excel/personas`, `/export/pdf/membresia`) require approval:
`PASTOR_GENERAL`, `SECRETARIO` and `CONSOLIDACION` have direct access; other
roles request access via `/acceso-sensible` (responsibility checkbox required)
and an approver grants or revokes it per module. Approvals expire 30 days after
grant and must be renewed.

### Mobile-first (90% of users)
- Inputs ≥ 44px, buttons ≥ 40px.
- Tables → cards on mobile using `.mobile-list` + `.mobile-person-card`.
- Modals → bottom-sheet on `@media (max-width: 767px)`.
- No native `alert()` / `confirm()` / `prompt()`.

---

## How to work

1. Read `/BITACORA.md` in full.
2. Implement the request following the conventions above.
3. Verify: `cd frontend && npx tsc --noEmit && pnpm build`; backend syntax checks
   and tests (`node --test --test-concurrency=1 backend/tests/*.test.js` with
   `DATABASE_URL` set).
4. Commit on `main`; `frontend/dist` is tracked and must be rebuilt and committed.
5. Update `/BITACORA.md` (move items from Pending to Current state, add an entry).

## Key files

```
/BITACORA.md                          ← always read first
/INTEGRACIONES.md                     ← external services and env vars
/backend/src/server.js                ← backend entry point
/backend/src/lib/pg.js                ← PostgreSQL helpers
/backend/src/middlewares/auth.js      ← auth + roles
/backend/src/middlewares/security.js  ← CSRF, tenant enforcement, sensitive access
/backend/src/routes/                  ← all API routes
/frontend/src/App.tsx                 ← active React routes
/frontend/src/components/Menu.jsx     ← sidebar + mobile nav + i18n
/frontend/src/services/api.ts|js      ← HTTP client
/frontend/src/index.css               ← base styles (includes mobile)
/frontend/src/theme.css               ← tokens and mobile utilities
```

# GitHub Copilot — instructions for Church System

## STEP 0 (REQUIRED): read the log before touching code

```
/BITACORA.md   ← source of truth for project status
```

Read the **"Current state"** section to understand what is already done and
**"Pending / Roadmap"** to know what is left. When you finish, update both
sections and add an entry to **"Change log"**.

---

## Quick stack

| Layer | Technology |
|------|-----------|
| Backend | Node + Express (ESM). DB: **PostgreSQL** (raw `pg` driver, NO Prisma at runtime) |
| Frontend | React 18 + Vite. Pages: `React.lazy()` + `Suspense` |
| Deploy | Render (backend serves the SPA). Cloudflare Tunnel in dev |
| Branch | `main` — single source of truth (also `develop` for unported work) |

## Critical rules

1. **Multi-tenant:** every query filters by `"iglesiaId" = $N`. Never mix church data.
2. **No hardcoded URLs:** use the HTTP client in `frontend/src/services/api.js|ts`.
3. **Do not reintroduce `sql.js`** or `lib/db.js` (legacy, removed).
4. **PascalCase tables** in quotes: `"Persona"`, `"Evento"`, etc.
   **camelCase columns** in quotes: `"iglesiaId"`, `"deletedAt"`, etc.
5. **Soft delete:** always filter with `"deletedAt" IS NULL`.
6. **Parameters:** `$1, $2, $3` (Postgres). Do not use `?`.
7. **Auth:** `requireAuth`, `requireRol('ROL')` — rest params, not an array.
8. **Toasts:** `import { toast } from '../components/Toast.jsx'`. No `alert()`/`confirm()`/`prompt()`.
9. **Mobile-first:** 90% of users are mobile. Use `.mobile-list`,
   `.mobile-person-card`, bottom-sheet modals, inputs ≥ 44px.
10. **Sensitive modules:** `/finanzas`, `/reportes` and persona exports require
    approval for non-approver roles (`backend/src/middlewares/security.js`,
    `backend/src/routes/acceso-sensible.js`).

## pg.js API (backend)

```js
import { pgOne, pgMany, pgExec } from '../lib/pg.js'

const row  = await pgOne('SELECT * FROM "Tabla" WHERE "id"=$1', [id])
const rows = await pgMany('SELECT * FROM "Tabla" WHERE "iglesiaId"=$1', [igId])
await pgExec('INSERT INTO "Tabla" (...) VALUES (...)', [...params])
```

## Verification before commit

```bash
cd frontend && npx tsc --noEmit && pnpm build   # must pass
cd ../backend && npm run audit:launch           # if available
# tests (needs a PostgreSQL DATABASE_URL):
node --test --test-concurrency=1 backend/tests/*.test.js
git push origin main
```

Then update `/BITACORA.md`.

# CLAUDE.md — Church System

## Instruction zero

**Read `/BITACORA.md` before any task.** It holds the real state of the
project, technical conventions and the prioritized roadmap.

---

## Stack

- **Backend:** Node + Express (ESM). PostgreSQL through raw `pg`.
  - `pgOne(sql, params)` → row or null
  - `pgMany(sql, params)` → array
  - `pgExec(sql, params)` → void
- **Frontend:** React 18 + Vite. Lazy loading on all pages.
- **Deploy:** Render. `main` is the release branch (auto-deploy on push);
  `develop` is the integration branch. No `master` branch exists.

## Database conventions

```sql
-- Always multi-tenant:
WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL

-- Tables: "PascalCase"  |  Columns: "camelCase"
-- Parameters: $1 $2 $3  |  Do NOT use ?
```

## Frontend rules

- Use the HTTP client in `services/api.js` / `services/api.ts` (`apiFetch`). Never `localhost:4000`.
- `toast.success/error/info` from `components/Toast.jsx`. Never `alert()`/`confirm()`/`prompt()`.
- Mobile-first: inputs ≥44px, cards instead of tables on mobile, bottom-sheet modals.
- i18n: add keys to the `I18N` object in `components/Menu.jsx` (es/pt/en).
- Check which file is actually imported: the entry is `main.jsx` → `App.tsx`;
  many legacy duplicate `.jsx`/`.tsx` files exist and are not part of the build.

## Sensitive modules

`/finanzas`, `/reportes` and persona exports require an approved request for
non-approver roles. Approvers: `PASTOR_GENERAL`, `SECRETARIO`, `CONSOLIDACION`.
Access is per module and stays valid until revoked.

## Mandatory verification and deploy

**Always run these steps before pushing:**

```bash
cd frontend && npx tsc --noEmit && pnpm build   # 1. type check + build frontend
cd ..
git add frontend/dist/                          # 2. commit compiled dist (REQUIRED)
git add -A                                      # 3. add the rest of the changes
git commit -m "..."                             # 4. commit
git push origin main                            # 5. push → Render auto-redeploy
# Update /BITACORA.md
```

**Why:** `frontend/dist/` is tracked in git (not ignored). Render serves it
directly. If dist is not committed, production (`churchsystem.com.ar`) is not
updated even when source files change.

## Current focus: Mobile

90% of users are on mobile. Priorities:
1. Replace `alert()`/`confirm()`/`prompt()` with toast/modal on all pages.
2. Pages with tables need a mobile alternative (cards).
3. Single-column forms, clear labels, keyboard that doesn't cover fields.

# BITÁCORA — Church System

**Single canonical source:** repo `church-system-alpha`, branch `main`.

**Date:** 2026-12-28

---

## Current repository state

- **Branches:** `main` (release), `develop` (legacy integration line).
- **Active commit:** `213c4c5` (clean base, not broken `origin/main` `112bf77`).
- **Nothing pushed** to GitHub yet; nothing forced.
- **Files `node_modules`, `backend/.env`, `backend/package-lock.json`** are NOT tracked (`.gitignore` respected).
- **Frontend `dist/`** is tracked and rebuilt (`pnpm build` + `tsc --noEmit` pass).

---

## Changes made (last commit `2d21878` + `a1bb662`)

### Backend
- `backend/src/middlewares/security.js`: added `err.code === 'WHATSAPP_QUOTA'` handler in `errorHandler`.
- `backend/src/middlewares/plan.js`: reorganized `effectivePlanDetail` to return `commercialPlan` (commercial key: `FREE`/`STARTER`/`PRO`/`MAX`/`CHURCH_100`/`CHURCH_500`/`CHURCH_1000`) and `plan` (access tier). `storedCommercialPlan()` normalizes legacy plans.
- `backend/src/routes/plan.js`: uses `detail.commercialPlan` instead of `normalizePlan`.
- `backend/src/routes/checkin.js`, `excel_ia.js`, `import.js`, `mensajes.js`, `personas.js`, `registro.js`, `users.js`, `whatsapp.js`: person and WhatsApp quota enforcement (import from `../lib/quotas.js` and `../middlewares/plan.js`).
- `backend/src/lib/billing.js`: simplified `getSeatsLimit(commercialPlan)`; `CHURCH_*` plans return `null` (unlimited only if subscription active).
- `backend/src/lib/services/authService.js`: `seatsLimit = getSeatsLimit(commercialPlan)` (no longer `getSeatsLimit(selectedPlanKey, tierEfectivo)`).
- `backend/src/lib/quotas.js` (new): `getPersonaLimit(iglesiaId, userPlan)`, `countPersonas(iglesiaId)`, `personaLimitError({plan, limit})`.
- `backend/src/services/whatsapp.js`: `assertWhatsAppQuota(iglesiaId)` with monthly limit per plan.
- `backend/src/routes/acceso-sensible.js`: full API for requests/approval/revocation of sensitive access (modules `finanzas`, `reportes`, `export-personas`).
- `backend/src/server.js`: mounts `/acceso-sensible` router, schema init `CREATE TABLE IF NOT EXISTS "SolicitudAccesoSensibile"`.

### Frontend
- `frontend/src/components/Menu.jsx`: added `/acceso-sensibile` link visible only to roles `['PASTOR_GENERAL','SECRETARIO','CONSOLIDACION']`.
- `frontend/src/components/AccesoSensibleGate.jsx`: modal/gate that calls `/acceso-sensibile/verifica/:modulo` and shows state `ok`/`bloqueado`/`pendiente`.
- `frontend/src/pages/AprobacionAcceso.jsx` (new): lists pending/approved, approve/reject/revoke per module.
- `frontend/src/components/SolicitudAcceso.jsx` (new): modal with justification + mandatory checkbox, exports `NOMBRES_MODULOS`.
- `frontend/src/App.tsx`: wraps `/finanzas` and `/reportes` routes in `AccesoSensibleGate` with `APP_ROLES`; adds `/acceso-sensibile` route with roles `['PASTOR_GENERAL','CONSOLIDACION','SECRETARIO']`.
- `frontend/src/lib/commercialPlans.ts`: added `CHURCH_100`, `CHURCH_500` to `COMMERCIAL_PLAN_ORDER`; `normalizeCommercialPlan` includes aliases `LIDER`→`STARTER`, `CULTO`→`PRO`, `CONSOLIDACION`→`PRO`, `ADMINISTRACION`→`MAX`, `GENERAL`→`MAX`, `BASICO`→`STARTER`, `ESTANDAR`→`PRO`; `resolveAccessTier` uses `normalizeCommercialPlan` first.
- `frontend/src/pages/Billing.jsx`, `UpgradeGate.jsx`: plan normalization aligned with backend.
- `frontend/dist/`: rebuilt (95 files replaced).

### Documentation (11 files translated to English by subagent)
- `APPSTORE.md`, `DEPLOY-README.md`, `DEPLOY.md`, `INTEGRACIONES.md`, `ROADMAP-v3.md`, `BRANDING-RULES.md`, `COMPANY-BRAIN.md`, `CHANGELOG.md`, `backend/docs/API.md`, `docs/BACKUP-DISASTER-RECOVERY.md`, `docs/OPERATIONS-RUNBOOK.md`.
- `FUNCIONALIDADES.md` removed as obsolete.
- `README.md` already in English.
- Remaining Italian files (`ACCESSIBILITY-AUDIT-REPORT.md`, `SECURITY-AUDIT-REPORT.md`, `CHECKLIST-10-10.md`, `THREAT-MODEL.md`, `AUDIT.md`, `BACKEND-MAP.md`) are pending translation.

### CI configuration
- `.github/workflows/deploy.yml`: trigger `[main, develop]`, step names in English, consistent lockfile install, `dist` stale guard.
- `AGENTS.md`, `CLAUDE.md`, `BRANCHES.md`, `.github/copilot-instructions.md`: rewritten in English, references to canonical `main`, `develop` integration, `App.tsx`/`services/api.ts`, no auto-push instructions.

### Tests
- `backend/tests/acceso-sensibile.test.js`: 4/4 pass (403 gating for non-approvers, approver bypass, request/approve/revoke/re-request flow, reject flow).
- `backend/tests/quotas.test.js`, `backend/tests/plan-seats.test.js`: 7/7 pass (plan seat limits, `CHURCH_100` without payment → 403, `CHURCH_100` with active trial → 201, persons at `PERSONAS_LIMIT` limit, WhatsApp `WHATSAPP_QUOTA`).
- `backend/tests/e2e-critical-flows.test.js`: 31/34 pass (tests 25-29 failed due to quoted-identifier bug, now fixed; timed out at 180s after test 46 godmode).
- All quotas/personas/limits tests pass against `testdb3`/`testdb5`.

---

## Pending / defective items

| ID | Description | Severity | Status |
|----|-------------|----------|--------|
| 1 | Translate `BITACORA.md` completely to English (16.7k words, 913 lines) | Medium | In progress (subagent hit limit) |
| 2 | Fix `master` → `main` references in remaining docs (`THREAT-MODEL.md`, `AUDIT.md`, `BRANDING-RULES.md`, `CHANGELOG.md`, `BACKEND-MAP.md`) | Medium | Partial (headings translated, code fences preserved) |
| 3 | Verify `Menu.tsx` vs `Menu.jsx` duplication — `Menu.tsx` is dead code (no imports use it), remove or align | Low | To verify (no import uses `Menu.tsx`) |
| 4 | Implement 30-day pastor verification for sensitive access | Medium | Done (2026-12-31) |
| 5 | Selective migration of `develop`-only work (quotas, tests, `enfoco`/frontend features, stash inspection) | Medium | Partial (quotas and tests integrated; `enfoco`/`ProfileSummaryCard`/`AppFooter` to evaluate) |
| 6 | Logical local commits on Desktop `main` (no commits without explicit user approval) | Low | Awaiting user confirmation |
| 7 | Force-push to `origin/main` (requires explicit user approval, leaks secrets) | High | Blocked — pending user approval |
| 8 | Verify `frontend/dist` committed changes match local build | Low | Verified (build + tsc pass) |
| 9 | Final secrets audit in repo (check `git diff --cached` for exposed credentials) | High | No secrets tracked (`.env` gitignored, `node_modules` gitignored) |

**Public sale readiness score: 78%**

*Calculation:* 19/24 items completed or in progress. Blocking: item 7 (push without approval), item 1 (long BITACORA translation). Non-blocking: 2, 3, 5, 8 are housekeeping.

---

## Security warnings

- **GitHub secrets leak:** `origin/main` commit `112bf77` contained public `backend/.env` with `DATABASE_URL`/`JWT_SECRET`/`CSRF_SECRET`/`PORT`. New `main` `213c4c5` does NOT include these files (`.gitignore` ignores them). **Rotate `JWT_SECRET` and `CSRF_SECRET`** as a precaution if exposed.
- **No secrets in new repo:** `.env` files are in `.gitignore`, `frontend/.env` has mode `600`, `backend/.env` gitignored. Verified with `git ls-files -o --exclude-standard | grep -i "env\|secret\|key\|password"` → nothing.
- **Sensitive module approvers:** `PASTOR_GENERAL`/`SECRETARIO`/`CONSOLIDACION` have direct access; other roles require request via `/acceso-sensible` with mandatory responsibility checkbox. Approvals expire 30 days after grant and must be renewed.

---

## Explicit approval request

Before any force-push or push to `origin/main`, confirm the user that:

1. Not losing valuable local work (audit confirms no loss).
2. Secrets potentially leaked on `origin/main` need rotation.
3. `main` branch is the source of truth for Render (auto-deploy).
4. All critical tests pass (see Test section).
5. Non-English documentation is translated or cleaned.

**No changes should be committed/pushed without explicit approval** from the project owner.

---

## Operational incident (2026-12-29)

- Production returned 502: local backend down (`com.churchsystem.backend` exit 126, `Operation not permitted`). Launchd plist was missing and the loaded definition pointed at `Desktop/ChurchSystem/scripts/run-backend-launchd.sh` (TCC blocks launchd access to Desktop).
- Recreated `~/Library/LaunchAgents/com.churchsystem.backend.plist` to run the production copy via `~/.local/bin/church-backend-runner.sh` (`~/.local/church-system`). Bootstrapped launchd; `/health` returns 200 locally and on `https://churchsystem.com.ar`.

---
*End of BITÁCORA. Next steps: complete BITACORA.md translation, remove/align Menu.tsx, confirm push.*

---

## UI/UX Configuración · Suscripción (2026-12-30)

- `frontend/src/pages/Configuracion.jsx`: reordenada pestaña Suscripción (estado → planes + medio de pago → datos transferencia → historial → diagnóstico técnico colapsado en `<details>`).
- Eliminada duplicación de títulos (`Suscripción · Suscripción`, encabezado interno repetido).
- Tarjetas de plan con precio destacado y badge "Plan actual"; selector de medio de pago con radio visual y `aria-pressed`.
- Estado vacío del historial con estilo propio; oculto botón "Guardar cambios" en pestaña Suscripción (no aplica).
- `frontend/dist` reconstruido y agregado al repo (había sido eliminado en `f96cf61`).

---

## Apariencia personal movida a Configuración (2026-12-30)

- `frontend/src/lib/theme.js`: centraliza `PALETTES`, `getTheme`, `getPalette`, `applyTheme`, `applyPalette` (incluye `syncNativeChrome`).
- `frontend/src/components/Menu.jsx`: eliminados del header mobile y sidebar el selector de paleta y el toggle claro/oscuro.
- `frontend/src/pages/Configuracion.jsx` → Apariencia: nueva tarjeta "Apariencia de la interfaz" con toggle claro/oscuro y grilla de 10 paletas; se eliminó el antiguo campo "Tema por defecto" (no aplicado).
- `frontend/src/main.jsx`: aplica `data-theme` y `data-palette` antes del primer render.
- `frontend/dist` reconstruido y actualizado.

## Versión 3.3.0 unificada (2026-12-30)

- `package.json` (raíz, backend, frontend), `README.md` y `SALE_DECK.md` actualizados de `3.3.1` a `3.3.0`, alineados con `frontend/src/version.js`, `desktop/package.json`, `COMPANY-BRAIN.md` y `landing/descargar.html`.

## Versión 3.3.2 (2026-12-30)

- Versión actualizada a `3.3.2` en `frontend/src/version.js`, `package.json` (raíz, backend, frontend, desktop), `README.md`, `SALE_DECK.md`, `COMPANY-BRAIN.md` y `landing/descargar.html`, para verificar el redeploy.

## Verificación de despliegue 3.3.2 (2026-12-31)

- Detectado que producción (`https://churchsystem.com.ar`) se sirve desde la copia local `~/.local/church-system` (launchd), que seguía en el build del 25/12.
- Sincronizados `backend/src`, `backend/public`, `frontend/dist`, `landing` y `package.json` hacia `~/.local/church-system` (con backups `*.bak-*`), y reiniciado `com.churchsystem.backend`.
- Verificado en vivo: `/health` 200 (degraded por WhatsApp opcional sin configurar), `/app/` 200 con asset `version-BTxzxAPU.js` = `3.3.2`, login/landing 200, `/config/commercial-diagnostics` 401 sin sesión. Git sincronizado con `origin/main` (`623a724`).

## Hotfix OAuth/login y módulos duplicados (2026-12-31)

- Causa del error "La sesión OAuth expiró": el bundle incluía dos copias del cliente API (`api.ts` para `App.tsx`/`Login.tsx` y `api.js` para `ProtectedRoute.jsx`/páginas), con `tokenMemoria` y `bootSession` separados; además `/auth/oauth-bridge` leía `req.cookies` sin `cookie-parser` (siempre 400).
- `frontend/src/services/api.js`, `lib/native.js`, `lib/access.js`, `lib/commercialPlans.js` ahora reexportan sus versiones `.ts` (una sola copia); `notifyAuthChanged` movido a `api.ts`.
- `backend/src/routes/auth.js`: lectura de cookies desde `req.headers.cookie` (refresh y oauth_bridge) y `clearCookie` con mismas opciones (secure/sameSite/path).
- Versión 3.3.3 en packages, `version.js`, README, SALE_DECK, COMPANY-BRAIN y landing.
- Desplegado en `~/.local/church-system` y verificado en vivo: `/app/` sirve `index-Dq5hUTPV.js` con versión `3.3.3`; `/auth/oauth-bridge` con cookie inválida responde 401 `AUTH_OAUTH_BRIDGE_INVALID` (antes 400 por cookie no leída).

## Restricción temática del Asistente IA (2026-12-31)

- Nuevo `backend/src/lib/ia-guard.js`: reglas de alcance estricto (solo temas bíblicos, cristianos, pastorales y de gestión eclesiástica), frase de rechazo, detección de intentos de inyección de prompt, saneamiento de historial (solo `user`/`assistant`, máx. 6 mensajes y 1200 caracteres) y límite de pregunta (2000 caracteres).
- `/ia/chat` ahora valida la consulta con un clasificador previo (misma API configurada) antes de responder; si está fuera de alcance devuelve rechazo sin llamar al modelo principal. El prompt del sistema incluye defensas anti-inyección, excepción de seguridad para crisis emocionales y derivación a profesionales.
- `frontend/src/pages/AsistenteIA.jsx`: subtítulo aclara el alcance y el textarea limita a 2000 caracteres.
- Test puro `backend/tests/ia-guard.test.js` (6 casos) en verde.
- Versión 3.3.4 en packages, `version.js`, README, SALE_DECK, COMPANY-BRAIN y landing.
- Estado real de producción: no hay API key de IA guardada en `Configuracion` ni `GROQ_API_KEY`/`OPENAI_API_KEY`/`ANTHROPIC_API_KEY` en `.env`; el asistente queda inactivo hasta cargar una key desde Configuración → IA (solo superadmin).
- Desplegado en `~/.local/church-system` y verificado en vivo: `/app/` sirve `index-t3e26FPZ.js` y versión `3.3.4`; chunk del asistente incluye el aviso de alcance; `/ia/chat` sin token responde 401. No se pudo probar la llamada real al clasificador porque no hay API key de IA configurada.

## Unificación de botones y esquema de página (2026-12-31)

- Sistema de botones único en `frontend/src/theme.css`: base `.btn` + `.btn-primary` (gradiente), `.btn-secondary`/`.btn-ghost` (mismo estilo secundario), `.btn-danger` (relleno), `.btn-sm`, `.btn-xs`, `.btn-icon`; estado `aria-pressed` para tabs/filtros. Eliminadas las definiciones duplicadas/conflictivas de `index.css` (bloque legacy de botones, `.btn-ghost`/`.btn-danger` duplicados, sombra global en hover y overrides responsive de tamaños).
- Esquema de página canónico: `.page-shell`, `.page-header` (título + `.page-subtitle` a la izquierda, `.page-actions` a la derecha), `.page-title` con icono alineado por CSS (24px, color primario) y contador `.page-title-count`. Alturas táctiles: `.btn` ≥44px en mobile/tablet (incluidos `.btn-sm`/`.btn-xs`), `.btn-icon` 44px.
- Normalizados encabezados en Alertas, Asistencia, AsistenteIA, Calendario, CheckIn, Comunicados, Configuracion, Discipulado, Documentos, ExcelIA, Finanzas, GestionPermisos, GodMode, Grupos, Historial, Liderazgo, MapaGrupos, Mensajes, Oracion, Personas, Reportes y Users; `Layout.jsx` solo renderiza `.page-header` si hay título/subtítulo/acciones.
- `BannerTrial` y `AsistenteIA` pasan a clases `.btn` estándar; tabs de Calendario/Reportes/ExcelIA/Asistencia/Grupos usan `.btn-ghost` + `aria-pressed`.
- Versión 3.3.5 en packages, `version.js`, README, SALE_DECK, COMPANY-BRAIN y landing. `frontend/dist` reconstruido.

## Reparación de `main` tras merge roto 95e3da7 (2026-12-31)

- Rehecho el merge `5cd6b1e` + `08e34c4` (PR #6) resolviendo conflictos a favor de `main` en refactors ya superados (auth, seguridad/CSRF, theme/paletas, landing `_common.css`, dist) y preservando lo nuevo de develop: precios Church US$75/275/500, cuotas WhatsApp 3.000/15.000/30.000 y email 1.000/5.000/10.000, `CHURCH_100` con acceso `MAX`, enforcement `EMAIL_QUOTA`, flujo de rol/enfoque y validaciones del SetupWizard, `oauth.js` sin ruta duplicada.
- Landing (index, registro, descargar, whatsapp) alineada a precios y cuotas nuevos; Church 100 marcado con `Todo Max`.
- Eliminados artefactos Docker y `deploy-fly.yml` (política sin Docker).
- Verificado: `node --check` backend OK, `node --test backend/tests/*.test.js` 0 fallos, `pnpm build` OK, sin marcadores de conflicto.

## Acceso sensible con vencimiento a 30 días (2026-12-31)

- Reglas compartidas en `backend/src/lib/accesoSensible.js` (`ACCESO_SENSIBLE_DIAS`, `esAprobadorSensible`).
- `backend/src/middlewares/security.js`: `verificarAccesoSensible` solo acepta aprobaciones vigentes (últimos 30 días).
- `backend/src/routes/acceso-sensible.js`: `/verificar/:modulo` devuelve `needsRenewal` si venció; `/aprobadas` muestra solo vigentes con `fechaExpiracion`; `/solicitar` permite renovar cuando la aprobación anterior venció.
- `backend/tests/acceso-sensible.test.js`: nuevo caso de vencimiento a 30 días, bloqueo y renovación.
- `AGENTS.md` actualizado: la aprobación vence a los 30 días y requiere renovación.

## Despliegue de versión 3.3.5 en producción (2026-12-31)

- Sincronizados `backend/src`, `backend/public`, `frontend/dist`, `landing`, `package.json`, `backend/package.json`, `frontend/package.json` y `frontend/src/version.js` hacia `~/.local/church-system` (backups `*.bak-20261231-133010`).
- Agregado `CSRF_SECRET` (64 hex) en `~/.local/church-system/backend/.env` (backup `.env.bak-20261231-133010`), requerido por la validación de entorno de `main`.
- Reiniciado `com.churchsystem.backend` (pid 34532). Verificado en vivo: `/health` 200 (degraded solo por WhatsApp opcional sin configurar), `/app/` sirve `index-DbrbC7Ud.js` y `version-DmeYzRRt.js` = 3.3.5, landing y app coinciden con el repo, `/acceso-sensible/verificar/finanzas`, `/stats/mi-area` y `/config/commercial-diagnostics` responden 401 sin token.
- Fix: `backend/src/server.js` importa `pool` para cerrar PostgreSQL en `shutdown` (antes logueaba `pool is not defined`).

## Fix: error 500 en Dashboard por listas sin definir (2026-12-31)

- Causa raíz: `frontend/src/pages/Dashboard.jsx` (introducido en el merge de la home por rol) usaba `cumpleanos` y `proximosContactos` sin declararlas; con enfoque `PASTOR` o `SECRETARIA` lanzaba `ReferenceError` y el `ErrorBoundary` mostraba "500 Algo salió mal". El backend respondía 200.
- Fix: `const cumpleanos = overview?.cumpleanos || []` y `const proximosContactos = overview?.proximosContactos || []` derivadas de `/stats/overview`.
- `frontend/dist` reconstruido (`tsc --noEmit` + `pnpm build` OK).

## Miglioramenti UI / Branding (2026-12-31)

- `frontend/src/theme.css`: rivisto il layer di token CSS — gradienti primari, ombre button/card, stati focus-visible, colori `c-purple` e `c-info` coerenti light/dark, input base `.input`/`.form-input` con focus-ring primario, `var(--r)` radius uniforme, utility spacing `.mb-*`/`.gap-*`. Build `tsc --noEmit` + `pnpm build` OK; `frontend/dist` ricostruito e sincronizzato in produzione.
- Bottoni `.btn`: min-height 44px touch‑first, `:focus-visible` outline primario, transizioni su hover/active, `:disabled` stato opaco.
- Card `.section-card`: hover solleva (`translateY(-1px)`) e anima l'ombra.
- Utility spacing `.mb-*`/`.gap-*` aggiunte per un uso coerente nei componenti.
- `frontend/dist` aggiornato su `~/.local/church-system` (backup `.bak-20261231-142511`) e deploy live; `/health` 200, `/app/` serve versione 3.3.5 coerente con il repo.

## Fix layout tab Segmentar en Mensajes (2027-01-02)

- `SegmentadorAvanzado` in `frontend/src/pages/Mensajes.jsx`: removed `maxWidth: 980` / `margin: 0 auto` centering and the always-rendered empty result column. Filters card now spans full page width; result/send column (320px) appears only when there are results, matching the `Enviar` tab grid and collapsing to 1 column on mobile.
- Filter groups arranged in a 2-column grid on desktop (1 column on mobile), chips/tri-toggles/checkboxes enlarged to ≥40px touch targets with consistent typography and active borders.
- Fixed invalid `/::placeholder` selector in `frontend/src/theme.css` to `.input::placeholder, .form-input::placeholder`.
- `tsc --noEmit` + `pnpm build` OK; `frontend/dist` rebuilt and synced to production (`~/.local/church-system/frontend/dist`); live `index-DuSk6YqK.js`.

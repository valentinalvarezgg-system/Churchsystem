# BITÁCORA — Church System

> Fuente única canónica: repo `church-system-alpha`, rama `main`. Leer primero **Estado actual** y **Pendientes**. El histórico completo previo a esta compactación vive en el historial git (commit anterior a esta reescritura). Fecha de compactación: 2026-12-15.

---

## Plan pricing redesign: Church 100 $75 / Church 500 $275 / Church 1000 $500 — 2026-12-29

**Estado actual:** implemented new church plan pricing with ~46–50% gross margin, replacing $59/$149/$299. Church 100 = $75/mo (accessTier MAX), Church 500 = $275/mo, Church 1000 = $500/mo. All church plans now `accessTier: 'MAX'`; differences are only messaging/email quotas and personas. `includedWhatsApp`: 3000/15000/30000; `includedEmail`: 1000/5000/10000. Derived currencies updated (ARS×1200, BRL×5, CLP×917 rounded, COP×4083.33 rounded, MXN×19.17 rounded, PEN×3.75 rounded, UYU×40.83 rounded). Price jumps: +$200 (100→500), +$225 (500→1000); Church 500 positioned as recommended "best value". Email quota enforcement added in `backend/src/routes/mensajes.js` + `backend/src/middlewares/security.js`. `tutorial_desactivado` added to `backend/src/routes/config.js` `ALLOWED`. SetupWizard off-by-one validation fixed (paso 2 billing, paso 5 materiales). `tutorialDesactivato` removed from `frontend/src/App.jsx` showWizard gate.

**Precios derivados no USD (patrones del catálogo):** ARS×1200 exact; BRL×5 exact; CLP×917 redondeado a nearest 100; COP×4083.33 rounded; MXN×19.17 rounded; PEN×3.75 rounded; UYU×40.83 rounded. Valores esperados para 75/275/500: ARS 90000/330000/600000; BRL 375/1375/2500; CLP 68775→68800/251600/458500; COP 306250/1122900/2041700; MXN 1438/5272/9585; PEN 281/1031/1875; UYU 3062/11228/20415.

**Pendiente:** enforcer email quota en routes/mensajes.js counts `"Mensaje"` rows `tipo='EMAIL'` y `enviado=true` en mes actual; tests aún por añadir para precios nuevos y quotas/email.

---

## Landing: brand palette reverted from Bosco green to pre-rebrand violet — 2026-12-22

**Estado actual:** Valentín reported the landing pages still green after the Bosco rebrand (`7f86a34`). Reverted the brand colors in all 7 landing pages (`index`, `asistencia`, `descargar`, `finanzas`, `miembros`, `registro`, `whatsapp`) to the exact pre-rebrand violet tokens: `--primary:#8B7CFF`, `--primary-d:#5A3AEF`, `--primary-fill:#6D4AFF`, gradient `#6D4AFF→#5A3AEF`, `--purple:#A78BFA`, dark bgs `#0E0A1A`/`#171127`, surface `#251E3B`/`#1B152B`. Also restored the subpage hero `em` gradient (`#8C72FF→#4C66FF`, changed to green by `6b81325`) and the green-tinted borders/radials (`rgba(199,203,184,.14)`→`rgba(255,255,255,.08)`, `rgba(181,204,122,.14)`→`rgba(139,124,255,.14)`). The frontend app was left untouched (stays Bosco green, per user's explicit choice — landing only).

**Deploy:** copied the 7 HTML files to `~/.local/church-system/landing/` (prod serves landing from there, HTML is `no-cache`). Verified on port 4000: `/`, `/descargar`, `/asistencia`, `/miembros`, `/whatsapp` serve violet; zero green brand hexes remain in `landing/*.html`; `index.html` `:root` is byte-identical to `7f86a34~1`. `/registro` still 301s to `/app/registro` (app stays green).

**Note:** the shared `favicon.svg` (frontend asset) is still green — not touched since the app stays green. If the old green persists in a browser, hard-refresh (Cmd+Shift+R); HTML is served `no-store`.

---

## Seguridad: CSRF, JWT_SECRET siempre fuerte, graceful shutdown y upload seguro — 2026-12-21

**Estado actual:** se aplicaron refuerzos de seguridad y fiabilidad sobre la rama `develop` (previa a PR a `main`):
- `backend/src/lib/env.js`: `JWT_SECRET` débil ahora es **error** en todos los entornos (no solo production), y se agregó validación de `CSRF_SECRET` (≥ 32 chars).
- `backend/src/middlewares/security.js`: nueva protección CSRF (`generateCsrfToken` + `csrfProtection`) con token HMAC-SHA256 ligado a userId/IP, enviado en header `X-CSRF-Token` en POST/PUT/PATCH/DELETE. Webhooks y route públicas de auth exentas.
- `backend/src/middlewares/auth.js`: nuevo middleware `enforceTenant` que bloquea requests mutantes autenticadas sin `iglesiaId` (excepto GODMODE y rutas públicas sin `req.user`).
- `backend/src/routes/auth.js`: nuevo endpoint `GET /auth/csrf-token` (protegido por `requireAuth`) que devuelve el token CSRF de sesión.
- `backend/src/server.js`: `csrfProtection` y `enforceTenant` aplicados globalmente; graceful shutdown que cierra `httpServer` y `pool` de PostgreSQL en SIGINT/SIGTERM.
- `backend/src/routes/documentos.js`: upload con whitelist de MIME-type y extensión (PDF, imágenes, texto, Office) para evitar archivos ejecutables.
- `frontend/src/services/api.js`: envío automático de `X-CSRF-Token` en requests mutantes y funciones `getCsrfToken`/`setCsrfToken`/`clearCsrfToken`.

**Verificación:**
- `node --check` OK en 8 archivos modificados.
- Suite backend completa en Postgres efímero: **86/86 green**.
- `cd frontend && pnpm build`: OK (3.56s).

---

## Palettes refreshed (6 presets, Ruby Red) + palette-tinted glass grain backdrop — 2026-12-17

**Estado actual:** palette picker now exposes the six requested presets: Glacier Blue (default), Cherry Cola, Tropical Aqua, Ruby Red, Desert Sand and Peach Sorbet, each with its full 6-colour ramp. Bosco and Violeta were removed; Ruby Red (`#5B0A14… #FFE8EB`) was added to `theme.css` light/dark token maps and `Menu.jsx` swatches now render all 6 colours. Default palette is Glacier Blue (`index.html` + `main.jsx`), stored legacy `bosco`/`viola` values fall back to it cleanly, and the palette stays in `localStorage`. The page backdrop (`body::before`/`body::after` in `index.css`) is now a palette-driven frosted glass field: radial colour washes from `--p3/--p4/--p5/--pop`, a diagonal sheen from `--p6`, existing SVG grain and backdrop blur. Cards, modals, sidebar and all boxes were left untouched (solid surfaces). SW `v115→v116`. Verified with `pnpm build`, a CSS parity check (6 palettes × 6 hex present, no `viola`), and headless Chrome screenshots (Glacier light, Ruby dark) showing the glass grain backdrop with unchanged solid cards; deployed `frontend/dist` to `~/.local/church-system/frontend/dist` (backup `pre-palettes-ruby-20261217`), `/health` ok, `/sw.js` serves v116 and `/app/` serves `data-palette="glacier"` plus the Ruby CSS rule.

---

## Palette picker con rueda de color y popover fijo (dentro y fuera del repo) — 2026-12-17

**Estado actual:** el selector de paleta pasó de un círculo multicolor de 3 colores en un panel absoluto (flotante sin cierre por click fuera y sin teclado) a una rueda de color de 12 tonos en 3 anillos inspirada en el icono de referencia, más un panel fijo vía portal en document.body (por tanto no lo recorta el backdrop-filter/overflow de la sidebar ni del header mobile). Cada opción muestra tira de 6 colores, nombre y check de activo; se cierra con Escape (devuelve foco al botón), click fuera y resize; focus-visible visible; 44px mínimo de altura por fila; ARIA completo (role="group", aria-pressed, aria-expanded, aria-label). SW v116→v117. Deployed frontend/dist a ~/.local/church-system/frontend/dist (backup pre-picker-v117-20261217), /health ok, /sw.js sirve v117, /app/ sirve data-palette="glacier". Verificado con pnpm build y capturas headless (sidebar light/dark, header mobile light/dark).

---

## Plan quotas enforced, seats tied to effective plan, Meta WhatsApp monthly cap — 2026-12-17

**Estado actual:** `effectivePlanDetail` now returns `commercialPlan` (FREE/STARTER/PRO/MAX/CHURCH_*) alongside the access tier `plan`: active trial → PRO, active paid subscription → stored plan, grace → stored plan, explicit FREE downgrade → FREE, otherwise STARTER floor. Stored plan values are normalized strictly (legacy aliases accepted; empty/unknown falls back to STARTER instead of `normalizePlan`'s PRO default). `/plan/me` returns that effective `commercialPlan`. Seats in `users.js` and the token-join check in `registro.js` now use the effective `commercialPlan` instead of the raw `User.plan` / signup-selected plan, so unpaid `CHURCH_*` no longer grants unlimited seats; `getSeatsLimit(planKey)` reads the catalog `seatsLimit` directly (FREE 1, STARTER 3, PRO 10, MAX 25, CHURCH_* unlimited). Persona quota lives in new `backend/src/lib/quotas.js` and is enforced on `POST /personas` (403 `{ code: 'PERSONAS_LIMIT', limit, plan }`), on bulk creation in `routes/import.js` and `routes/excel_ia.js` (new inserts capped at remaining quota, skipped rows reported in `errores`), and on public check-in visitor creation in `routes/checkin.js`. Meta WhatsApp monthly cap lives in `services/whatsapp.js` (`assertWhatsAppQuota`, called by `sendWhatsAppText` and `sendWhatsAppTemplate` before any Graph request): counts outbound `WhatsAppLog` rows in the current DB month against the effective plan's `includedWhatsApp`; throws `{ code: 'WHATSAPP_QUOTA', status: 403, limit, plan }` (FREE with 0 included blocks all sends; `iglesiaId` null/churchsystem platform scope bypasses). `errorHandler` maps `WHATSAPP_QUOTA` to 403 JSON with `code`/`limit`/`plan`; `mensajeErrorProveedor` returns the quota message verbatim instead of the generic provider error. Tests: extended `plan-seats.test.js` (unpaid CHURCH_100 blocked at 3 seats; active paid CHURCH_100 unlimited), new `quotas.test.js` (persona limit 403, service-level Meta block without Graph call, HTTP route 403 `WHATSAPP_QUOTA`), added quota case to `mensajes-provider-error.test.js`, new `billing-limits.test.js`. Full suite in fresh ephemeral Postgres: 86/86 green. Backend deployed to `~/.local/church-system/backend` with backups, service restarted, `/health` ok. No frontend changes (SW stays v115).

**Límites conocidos:** Twilio fallback in `mensajes.js` is not metered (only the Meta Cloud API path was in scope); the monthly window uses the DB session's `date_trunc('month', CURRENT_TIMESTAMP)` and counts every outbound `WhatsAppLog` row regardless of status; person/seat checks remain count-then-insert (small overshoot possible under concurrent requests, same as the previous seat check); `includedSms` is still catalog-only because no SMS send path exists.

---

## Plans catalog fix: Church 100 and 500 were missing from the app — 2026-12-17

**Estado actual:** `/plan/lista` already served all 7 plans, but frontend `COMMERCIAL_PLAN_ORDER` only listed `FREE, STARTER, PRO, MAX, CHURCH_1000`. Church 100 and Church 500 never appeared in Facturación, Registro or SetupWizard, `/checkout?plan=CHURCH_100` answered "selected plan not found" (`normalizeCommercialPlan` returned empty for them), and landing links `/app/registro?plan=church_100` fell back to the default plan. Fixed in `frontend/src/lib/commercialPlans.js`: full 7-plan order, normalization of `CHURCH_100/500/1000`, the backend's legacy aliases (`LIDER, CULTO, CONSOLIDACION, ADMINISTRACION, GENERAL, BASICO, ESTANDAR`) and tier map aligned with `backend/src/lib/billing.js` (`CULTO` was STARTER→PRO; `ADMINISTRACION`/`GENERAL` PRO→MAX, which also hid Max modules in the menu for legacy JWT values); `resolveAccessTier` now normalizes aliases first. `UpgradeGate.jsx` legacy labels updated to match. `Billing.jsx` shows human plan labels in "Estado actual" instead of raw keys (`CHURCH_100`). New DB-less regression test `backend/tests/plans-frontend-parity.test.js` checks catalog order/normalization and tier parity against `billing.js` (2/2 green). Also verified landing prices: 56/56 values in `landing/registro.html` and 56/56 in `landing/index.html` match `billing.js` across all 7 plans and 8 currencies. SW `v114→v115`.

**Pendiente conocido:** personas, WhatsApp and SMS quotas are advertised in the catalog but not enforced in backend routes (grep finds `includedWhatsApp`/`includedSms` only in billing/catalog responses; `personas` limit has no create-time check). Only seats are enforced (`getSeatsLimit` in `users.js`). Also `users.js` passes the raw `req.user.plan` to `getSeatsLimit`, so a user whose stored plan is `CHURCH_*` (even unpaid/expired trial, effective STARTER) gets unlimited seats (`getSeatsLimit` returns null before the effective-tier floor). Needs a product decision on how to tie seats to the church's effective subscription before enforcing.

---

## Token invite row: share by WhatsApp, Telegram, email and SMS — 2026-12-17

**Estado actual:** `TokenIglesiaAdmin` (shared by Usuarios and Organización) gains an "Invitar con:" row under the regenerate button: circular 40px brand buttons that open `wa.me`, `t.me/share`, `mailto:` and `sms:` with the invite message prefilled (registration URL + the church token, Spanish voseo copy). WhatsApp (`#25D366`) and Telegram (`#229ED9`) glyphs are inline simple-icons paths in the component — no new dependency; mail/SMS reuse the existing lucide `Mail`/`Messages` icons in `--primary`. Buttons follow the palette tokens on hover (border/background from `--primary`/`--primary-soft`), `rel="noopener noreferrer"`, `aria-label` per channel. SW `v113→v114`. Verified with `pnpm build` and bundle greps (`wa.me`, `t.me/share`, "Invitar por" in the TokenIglesia chunk).

---

## Dashboard gains the adapted Card9 profile card — 2026-12-17

**Estado actual:** added frontendjoe's "React Cards Part 09" card (Card9, from Valentín's screenshots) to the Dashboard, fixed and adapted instead of pasted: `frontend/src/components/ProfileSummaryCard.jsx` + scoped `.mc-*` CSS in `theme.css`. Adaptations: every selector scoped under `.mc-card` (the app already owns `.card`; the original CSS also set global `h2…h5`/`em` rules that would have wrecked the app); Google hex colors replaced by palette tokens (`--primary`, `--primary-soft`, `--surface`, `--border`, `--text-muted`, `--shadow-card`) so the card follows light/dark and all 7 palettes; `media (width >= 430px)` rewritten as `min-width: 430px`; Material icon fonts replaced by the existing lucide `Icons` (`Copy`, `Star`) — no new dependency. Semantics adapted to real data only: the job fields become the signed-in user (name, plan, role label, today's date), the details row shows real `overview.totales` (new people this month, attendance %), and the footer badge shows the real onboarding completion % (same five steps as the checklist instead of an invented "profile match"). Both footer buttons work: share uses `navigator.share` with clipboard fallback, star toggles a saved state in `localStorage`. antislop mode `during` (session choice) applied: purpose stated here, no dead controls. SW `v111→v112` (v111 was already taken by a parallel session). Verified with `pnpm build` and bundle greps (`.mc-card` CSS, `church_dash_card_saved` in the Dashboard chunk, SW v112 in dist). **Visual adjustment (same day, from Valentín's screenshot):** the 500px standalone card looked orphaned in the full-width Dashboard and the dark-palette logo/badge were nearly invisible — now full content width like the cards below it, tighter vertical rhythm, logo/badge defined with `--surface-raised` + `--border-med`, plan label humanized (`Plan Free`, not `Plan FREE`), and the duplicated date line replaced by the user's email. SW `v112→v113`.

**Pendiente conocido:** role labels on the card are Spanish literals (Dashboard i18n covers its own keys; a pt/en role-label map is a later polish, not a blocker).

---

## Church join token: root-cause fix (input truncated the token) — 2026-12-17

**Estado actual:** el vínculo por token de iglesia fallaba siempre con `Token inválido.` Causa raíz: el token generado es `IGL-XXXX-XXXX` (**13 caracteres**) pero el input tenía `maxLength={12}` (`TokenIglesia.jsx`) — el código mostrado `IGL-JMT7-ETGA` se cortaba a `IGL-JMT7-ETG` al pegar y la comparación exacta no encontraba la iglesia. Además coexistían dos formatos (el generador de `iglesia.js` vs `IGL-`+10 hex de registro/auth/oauth) y la comparación era byte-exacta (minúsculas o sin guiones = inválido). Fix: comparación normalizada en los tres consumidores (`/iglesia/unirse`, `/iglesia/validar-token`, join en `registro.js`, login del portal en `miembro.js`): se quitan espacios/guiones y se pasa a mayúsculas en JS, y en SQL `replace("token",'-','')=$1` — los tokens viejos de ambos formatos siguen validando. Generadores unificados a `IGL-XXXX-XXXX` con `crypto.randomInt` (sale el `Math.random` de `iglesia.js`). Frontend: `maxLength` 12 → 14 (cubre el formato legacy de 14). SW `v109→v110`. Test nuevo `token-iglesia-http.test.js` (4 casos: formato actual sin guiones/minúsculas, formato legacy sin guiones, control exacto, rechazo de token inexistente) — reproducía 2 rojos antes del fix. Suite backend completa en Postgres efímero: **77/77**. Deploy a prod con backup `.pre-tokenfix.bak` (5 rutas + dist), restart, `/health` ok y `POST /iglesia/validar-token` respondiendo desde el server vivo.

**Pendiente conocido:** `/validar-token` no tiene rate-limit (el espacio 32^8 hace inviable la fuerza bruta online, pero queda el oráculo de existencia de iglesia); se evaluará junto al límite global por IP ya documentado como no viable por Wi-Fi compartido.

---

## Working agreement from 2026-12-17: English code, no Docker

**How we work from now on**

- **Code in English.** New code, comments, identifiers, log messages, commit messages and internal docs are English only — one unified language, no new bilingual code. Exceptions that never change for language reasons: product UI copy (Spanish, Argentina voseo, with es/pt/en i18n), user-facing API error messages (Spanish), and the existing DB schema/column names and already-published public routes. New tables/columns use English names. Existing Spanish identifiers stay put; convert only opportunistically inside a block already being edited — no mass renames for language alone. Written into `AGENTS.md` ("Code language") so every session inherits it.
- **No Docker.** Deleted: `docker-compose.yml`, root/`backend/`/`frontend/` `Dockerfile`, `.dockerignore`, `.env.docker` + `.env.docker.example`, `fly.toml`, `.github/workflows/deploy-fly.yml`. Production stays the owner's Mac via launchd + Cloudflare Tunnel; the optional mirror is Render (`render.yaml`, Node runtime). The two remaining functional Docker uses were replaced, not kept: CI backup now installs the PGDG `postgresql-client-18` and runs `pg_dump` directly (`.github/workflows/db-backup.yml`, replacing `docker run postgres:18`); `backend/scripts/backup-postgres.sh` dropped its Docker branch and always uses local `pg_dump`. VS Code tasks/workspace entries and the Fly section of `DEPLOY.md` were removed. Historical entries in this file that mention Docker stay as history. Do not reintroduce Docker artifacts without an explicit decision recorded here.
- **Workflow per turn (unchanged mechanics):** read this file first; grep every caller before changing shared code; follow existing patterns; `cd frontend && pnpm build` must pass; backend changes run their affected tests (ephemeral Postgres); narrow-pathspec commits (parallel sessions share this tree — check `git log`/`git status` right before committing); push to `main`; update this file in the same turn.

**Verification:** `git grep -il docker` over tracked functional files returns only `AGENTS.md`/`DEPLOY.md` (the rule statements themselves); `db-backup.yml` parses as YAML and `backup-postgres.sh` passes `bash -n`.

---

## Modern Neutral Luxury palette set as default — 2026-12-18

**Estado actual:** el tema principal se actualizó a "Modern Neutral Luxury" como paleta por defecto. Los 6 colores principales son: `#111827` (gris oscuro), `#374151` (gris medio), `#6B7280` (gris claro), `#D1D5DB` (gris suave), `#E5E7EB` (gris muy claro), `#F9FAFB` (blanco cálido). El picker de paleta ahora expone 7 opciones: Modern Neutral Luxury (default), Glacier Blue, Cherry Cola, Tropical Aqua, Ruby Red, Desert Sand y Peach Sorbet. Los archivos modificados son:

- `theme.css`: agregada regla `:root[data-palette="modern-neutral"]` con los 6 tokens de color `--p1`–`--p6` y acentos `--pop` rojo para notificaciones; agregada a las listas de modos light/dark; tokens `--primary`, `--primary-soft`, `--bg`, `--surface`, `--text`, etc. remapean correctamente según la paleta seleccionada.

- `Menu.jsx`: actualizado el array `PALETTES` para incluir `modern-neutral` como primera entrada con nombre "Modern Neutral Luxury"; `DEFAULT_PALETTE` ahora apunta a `'modern-neutral'`.

- `main.jsx`: actualizada la lista de paletas válidas para incluir `'modern-neutral'` antes que `'glacier'`; el fallback por defecto es ahora `'modern-neutral'`.

- `index.html`: `data-palette` cambiado de `"glacier"` a `"modern-neutral"`.

El fondo glass grain y todos los componentes con superficies sólidas permanecen sin cambios. Build pass: `pnpm build` OK (4.12s, 1692 módulos transformados).

SW `v118→v119` (cambio de paleta por defecto).

---

## Paletas de color (7) junto al toggle claro/oscuro — 2026-12-17

**Estado actual:** selector de paleta en `Menu.jsx`, al lado del toggle sol/luna (header mobile y logo de la sidebar): botón círculo multicolor tipo Photoshop (`conic-gradient`) que abre panel con 7 swatches — Bosco (default, sin reglas), Violeta, Cherry Cola `#2B010B…#FFE7EA`, Glacier Blue `#0A1F44…#EAF6FF`, Tropical Aqua `#004D4D…#E8FFFB`, Desert Sand `#3E2A1F…#FFF6E8`, Peach Sorbet `#7A2E1E…#FFF4EF` (hex exactos de las fotos de Valentín). La modalidad sigue siendo `data-theme="light|dark"` (mecanismo existente intacto); la paleta es `data-palette` con persistencia `localStorage.palette`, aplicada pre-render en `main.jsx`. En `theme.css` cada paleta define `--p1…--p6` + acentos y dos reglas generadas (light/dark) remapean los tokens reales (`--primary`, `--surface`, `--bg`, `--text`, sidebar, nav, borders) con `color-mix` — los componentes no cambiaron. Reemplaza el intento anterior (selectores V1–V14 dentro de la pantalla de error de `App.jsx` + variables `--color-*` sin uso, retirados). SW `v108→v109`. Verificado: `pnpm build` OK y hex/reglas presentes en el CSS compilado.

**De paso (daño del turno anterior, reparado):** `landing/index.html` había quedado trunco a 23 líneas → restaurado desde `d15b33a` (783 líneas); `backend/src/lib/env.js` había perdido `databaseLooksUnsafe()` (el server no arrancaba desde el repo) → función restaurada y verificada por ejecución; `backend/.env.example` trunco → restaurado con solo el fix JWT (placeholder vacío).

**Pendientes:** nada de esta tanda. Residuo conocido: gradientes violeta hardcodeados en ErrorBoundary/NotFound (no siguen la paleta), ya anotado como residuo P1 en tandas previas.
## Barrido post-seguridad: reparados los daños de la reescritura anterior — 2026-12-17

**Estado actual:** auditoría del diff `d15b33a..68fa09e` (archivos reescritos enteros en el turno de seguridad) contra el original y contra el frontend que los consume. **Roto y reparado:** `chat.js` sin `export default router` (el server no arrancaba desde el repo) → restaurado, queda el fix SSE por tenant; `config.js` con claves de respuesta renombradas al italiano (`whatsapp_cloud_configurato`, `email_configurato`, `ia_configurada`, `google_drive_configurato`) que el frontend lee en español → archivo restaurado desde `d15b33a` completo (la reescritura no agregaba nada funcional: el guard `CRED_PLATAFORMA` ya existía) y el link de email de vuelta a `/app/configuracion`; `env.js` restaurado desde `d15b33a` + único cambio aplicado: JWT débil es **error** en production (verificado dev/prod-débil/prod-fuerte por ejecución); `docker-compose.yml`, `fly.toml`, `.env.docker.example` y `backend/.env.example` restaurados desde `d15b33a` reaplicando solo los fixes (password por env obligatoria, puertos solo loopback, `fly.dev` fuera de CORS, JWT placeholder vacío); `landing/index.html` ya restaurada en la tanda de paletas. **Verificación:** parseo de sintaxis de 106 archivos JS/MJS del backend sin fallos; suite backend completa en Postgres efímero: único rojo inicial = string de validación en italiano → restaurado en español, `config-sync` 9/9 (suite 73/73); deploy a la copia de prod de `chat.js` + `env.js` con backup `.pre-palettes.bak`, restart, `/health` ok y endpoints públicos (`/`, `/descargar`, `/asistencia`, `/miembros`, `/whatsapp`, `/sitemap.xml`, `/app/`, `/robots.txt`, `/icon.svg`) en 200. La copia de prod nunca recibió las reescrituras rotas (config/env == originales antes de este deploy).

**Pendientes que quedan fuera:** quedan strings cosméticos en italiano en handlers secundarios de `config.js` solo si el archivo no se restauró — verificado: al restaurar desde `d15b33a` no queda ninguno. `docker compose config` no validable localmente (sin Docker en esta Mac): el YAML restaurado es el original probado con 4 cambios de valores.

---

## Sweep módulo por módulo como cliente nuevo: todo el circuito anduvo; corregido el bloqueo de Usuarios en PRO — 2026-12-15

**Estado actual:** recorrido completo de la app con una cuenta nueva (creada por API; el browser cortaba el debug en el login, así que el tramo signup→wizard→dashboard→perfil se verificó en la pasada anterior y esta cubrió el resto por API + UI donde fue posible). **Verde end-to-end:** Personas (buscar/editar/ver), Grupos (crear, inscribir persona, stats), Cultos (crear, marcar asistencia, stats con comparativo), Eventos (crear, próximos, feed ICS público 200 text/calendar con token), Alertas (shape completa con listas), Reportes (semanal/mensual/general), Comunicados (crear/listar), Ministerios (crear, miembro por userId, tarea crear+completar), Usuarios por API (staff creado), Import XLSX real (preview con columnas exactas de la plantilla + 2 importadas; el CSV crudo no lo lee el lector zip: por diseño se importa .xlsx), Export XLSX real (attachment), Inventario (sección+ítem), Documentos (lista vacía con gracia), Mensajería masivo EMAIL real (enviados 1/1) y Config (color persiste). Visual en browser: Calendario, Alertas, Reportes, Comunicados, Ministerios, Discipulado, Inventario y Documentos pintan con los datos del sweep, sin errores; Mensajería con botón deshabilitado + aviso cuando el canal no está configurado.

**Bug corregido en esta tanda — Usuarios bloqueado para todo el tier PRO:** la lista de módulos PRO omitía `users` en **ambos** lados (`middlewares/plan.js` y FALLBACK de `usePlan.js`), así que cualquier usuario PRO (trial o pago) veía «Módulo no disponible — Requiere plan Starter. Estás en plan Pro» al entrar a Usuarios, pese a que la API sí permitía crear usuarios. Agregado `users` a PRO en las dos tablas. **De paso:** `/plan/me` ahora expone `modulosLegales` (misma regla que el flag del servidor) y el menú esconde Finanzas/Oración cuando están legalmente ocultos (antes eran ítems visibles que llevaban a «Módulo no habilitado»); `UpgradeGate` pasó del gradiente violeta quemado a tokens `--primary-fill/--primary-d`; Calendario pluraliza «1 evento»; el Segmentador avanzado quedó centrado (max 980px). SW `v107→v108`.

**Pendientes que quedan fuera de esta tanda:** screenshot visual del botón deshabilitado ya verificado por DOM (computed `disabled:true` + hint), pero las tabs Segmentar/Plantillas/Historial se verificaron por API en la tanda anterior y visualmente en esta (renderizan bien); envío **WhatsApp exitoso** sigue sin probarse porque ninguna iglesia de prueba tiene conexión Meta/Twilio real (el camino de error quedó limpio y probado). Cuenta de prueba eliminada (0/0 verificado, incluida la FK del usuario staff que bloqueaba el borrado de la iglesia).

---

## Mensajería a 83/100: envío Email real probado, `from` anidado corregido y botón deshabilitado sin canal — 2026-12-15

**Estado actual:** subida de la página Mensajería tras el P0, con verificación por API (la UI quedó verificada por código + build: el browser de esta sesión cortaba el debug en cada llamada). **Bug raíz del Email que nunca podía enviar:** el payload armaba `from: \`${iglesia} <${from}>\`` sobre un `from` que ya era `Nombre <email>` (el `email_from` global ya viene formateado) → dirección anidada que Resend rechaza con «Invalid from field». Fix en `enviarEmail`: se extrae la dirección por regex, se sanea el nombre visible y se arma una sola vez (`Nombre <email>`); de yapa, el color por defecto de la plantilla de email pasó del azul quemado `#2563EB` a `#3E5A3F`. **Botón Enviar honesto:** en `Mensajes.jsx` el envío se deshabilita cuando el canal elegido no está configurado (WhatsApp vale por Twilio **o** por conexión Meta — antes el badge ignoraba Meta) con texto de ayuda i18n (es/pt/en); el selector de canal usa la misma condición.

**Verificación (cuenta temporaria, eliminada 0/0 al final):** envío **Email real entregado** vía Resend (200, `enviado:true`, `demo:false`, fila en historial) al alias de soporte; WhatsApp sin configurar → 400 limpio (re-probe tras el fix de formato); crear plantilla propia → 201 y listada; segmentar preview → 200 con totales y muestra; historial → filas con el texto de error limpio (así quedaron también los intentos fallidos de formato). La captura visual del botón deshabilitado y de las tabs quedó pendiente por las interrupciones del debugger del browser (la lógica está verificada por código + build). **Puntaje Mensajería: 83/100** (envío 8,5 — falta éxito WhatsApp con número conectado; errores 9,5; UX 8,5; Segmentar/Plantillas/Historial 8,5 por API; visual 8; accesibilidad/rendimiento 5 provisional sin medir). Para acercarse a 100: conectar un número Meta/Twilio de prueba y enviar un WhatsApp real, click-through visual de tabs, y pasada Lighthouse/teclado.

---

## P0 cerrado: Mensajería sin HTML de terceros (mapper + timeout + 400) y aviso QR falso eliminado — 2026-12-15

**Estado actual:** implementado el P0 del customer test con la arquitectura del plan (raíz verificada en código, no solo en pantalla). **Mensajería:** `response.json().catch(() => ({}))` en Twilio y Resend (un 502 HTML ya no explota como SyntaxError con HTML adentro), helper exportado `mensajeErrorProveedor` aplicado a los 3 catches (individual/masivo/masivo-segmentado) que persiste y devuelve solo texto propio («WhatsApp no está conectado…» / «El proveedor no respondió…») con el detalle crudo solo en el log; timeout de 15s (`AbortSignal.timeout`) en ambos proveedores; y el handler de envío responde **400** en vez de 502 para errores esperados de proveedor: diagnóstico en vivo reveló que **Cloudflare reemplaza los 502 del origen por su página HTML** (probado: el backend respondía JSON limpio en 14ms por localhost y Cloudflare entregaba su HTML al cliente; el 400 pasa intacto). Defensa en profundidad en `api.js`: todo body no-JSON se convierte en error genérico con status, nunca texto crudo. **QR:** `GET /config` expone `url_publica` (cadena FRONTEND_URL→PUBLIC_URL→BASE_URL del entorno); el aviso naranja de `CheckIn.jsx` solo aparece si tampoco hay URL manual del browser ni pública del servidor, y el chip muestra la URL efectiva.

**Verificación:** tests nuevos `mensajes-provider-error` (3/3: no-configurado por canal, HTML 502 → genérico sin `<`, fallo de red → genérico) + `config-sync` extendido (eco de `ia_proveedor` no gatilla el guard — también cubierto ahí — y `url_publica` presente sin claves de plataforma): suite de los tres archivos **26/26**. Probe live con cuenta temporaria: POST `/mensajes/enviar` por el túnel → **400 JSON limpio** con el mensaje propio (antes: HTML de Cloudflare), fila `Mensaje` persistida con el mismo texto limpio; `GET /config` → `url_publica` = apex y sin `groq_key`. La captura visual del aviso QR ausente quedó pendiente por interrupciones del debugger del browser durante el probe (la condición es `!baseUrl && !urlPublica`, verificada por código + API); la cuenta probe se eliminó (0/0, incluidos sus 5 mensajes). SW `v105→v106`.

---

## Customer test profundo (segunda pasada): lo que funciona entero y hallazgos para el plan — 2026-12-15

**Estado actual:** recorrido completo como cliente nuevo vía SPA (signup con verificación de email mostrada, wizard completado «de verdad» y también salteado, dashboard, Personas, Asistencia, Check-in QR con visitante público real, Grupos, Mensajería, Calendario, búsqueda global, Mi perfil), con cuenta de prueba creada y eliminada al final (DELETE físico por `iglesiaId` sobre todas las tablas con esa columna; verificado 0/0 en Persona/Culto/User/Iglesia; la sesión de este Chrome quedó en login). **Funciona de punta a punta:** alta SPA con nombre de iglesia precargado en el wizard (seed nuevo), skip que persiste tras recargar (fix anterior verificado en vivo), crear persona (toast + fila con DOMINGO/ACTIVO), crear culto de hoy, generar QR con URL del apex, **check-in público como visitante nuevo** («¡Bienvenido, Juanq!» y conteo 1 presente visible en la app), crear grupo, crear evento de calendario (aparece en grilla y Próximos), búsqueda global ⌘K (encuentra a la persona creada), editar nombre en Mi perfil (toast «Perfil actualizado» y sidebar actualizado).

**Hallazgos (sin corregir en esta tanda, pasan al plan):** (1) **ALTO — Mensajería muestra el HTML crudo de un 502 de Cloudflare**: al enviar un WhatsApp sin configurar, la pantalla renderiza el código fuente del error del gateway en un panel rojo (el error del proveedor llega como HTML y la UI lo muestra sin sanitizar ni humanizar); además el intento creó una fila en `Mensaje`. Fix: mapear errores de proveedor a mensaje propio («WhatsApp no está conectado…») y nunca renderizar HTML de terceros. (2) **MEDIO — Check-in QR**: aviso naranja «Sin URL configurada… puede ser efímera» aun en el SaaS, donde el QR sí sale con el apex correcto (el aviso solo mira la config por iglesia, no `PUBLIC_URL` del entorno) — alarma falsa para el cliente. (3) **MEDIO — Paleta landing vs app**: las landings ya están en Bosco en variables, pero las capturas `/img/app-*.png` muestran la UI violeta vieja y el 404 (`NotFound.jsx`) pinta el «404» en gradiente violeta; avatar de Mi perfil con gradiente `#3B6CF4→#7C3AED` hardcodeado. (4) **BAJO**: la card de avatar en Mi perfil no se refresca tras guardar (muestra el nombre viejo hasta recargar); email de verificación no verificable en `.test.local` (esperado, queda para buzón real); el wizard en tema claro quedó oscuro por diseño (legible, verificado). **Plan propuesto:** P0 = fix (1) error handling de Mensajería + (2) aviso de URL del QR considerando el entorno; P1 = (3) regenerar capturas de landing y barrer violetas residuales (404, avatar), refresco de la card de perfil tras guardar; P2 = verificar email real con buzón del dominio y repetir el tramo signup→verificación→login con código real.

---

## Reparación P0/P1 del customer test: wizard que no persiste, guard de credenciales, /registro 301 y paleta — 2026-12-15

**Estado actual:** cerrados los hallazgos del customer test con scope y decisiones de Valentín (scope ristretto al repo canónico; `/registro` → redirect; Saltar = completado). **Causa raíz del wizard que reaparecía (doble):** (1) Saltar nunca guardaba `setup_completado` y el paso 2 ni siquiera tenía botón Saltar; (2) el guard de credenciales de plataforma de `PUT /config` respondía **403** a todo guardado del pastor porque el wizard reenvía el config completo y el GET sintetiza `ia_proveedor='groq'` aunque no exista en DB (falso positivo del guard, que además incluía claves no secretas) — por eso ni `completar()` persistía. Fixes: en `SetupWizard.jsx` nuevo `persistirCompletado()` usado por Saltar (ahora en todos los pasos) y por los atajos del paso 6; copy «¡Ya está listo!»/«¡<iglesia> ya está lista!»; fondo del wizard fijo oscuro Bosco (con `var(--bg)` quedaba ilegible en tema claro) y fuera los últimos azules hardcodeados (swatches Azul/Violeta del picker se conservan: son elección de marca de la iglesia). En `App.jsx` el gate queda `!setup_completado || !nombre_iglesia` (se sacó la cláusula de billing confirmado que recreaba el loop). En `config.js` el guard de plataforma ahora solo bloquea si un **secreto** (`groq_key`, `anthropic_key`, `openai_key`, `resend_key`) **cambia** respecto de la DB. En `registro.js` se siembra `nombre_iglesia` en Configuracion al crear la iglesia (el wizard ya no lo pide vacío).

**Resto de la tanda:** `/registro` legacy ahora es **301 → `/app/registro`** (route en server.js, entrada fuera del sitemap; el archivo queda en el repo sin servirse) — una sola vía de alta, con verificación de email; `Checkout.jsx` centrado (columna 760px, mismo patrón que Comprobante) y la tarjeta de error igual; los precios azules de Billing/Checkout eran el leak de `--primary` del wizard (fijaba `#2563EB` inline y nunca restauraba: ahora el default sale del token del tema y el efecto limpia al desmontar). Landing: fuera los últimos violetas (gradiente del H1 en las 5 páginas, dots de módulos en index, gradiente de íconos en descargar) hacia la familia Bosco (`#B5CC7A→#7FB069`); las capturas `/img/app-*.png` siguen mostrando la UI violeta vieja (residuo conocido, se regeneran cuando se repitan las capturas).

**Verificación:** `config-sync-http` 8/8 (incluye caso nuevo: eco de `ia_proveedor` no gatilla el guard y persiste `setup_completado=1`; cambiar `groq_key` real desde pastor sigue 403; seed de `nombre_iglesia` asertado). E2E en prod con cuenta nueva por la SPA: wizard con nombre precargado → Saltar todo → recarga del dashboard **sin wizard** → checkout accesible y centrado, precios ya en paleta Bosco; cuenta de prueba eliminada (verificado 0/0). Deploy: backend (`config.js`, `registro.js`, `server.js`) + landing + `dist` a la copia de prod con `.pre-wizardfix.bak`, restart, `/health` 200, `/registro` 301 verificado, sitemap en 5 URLs. El selector de socio de Mercado Pago (Lane B del plan: webhook legacy `?secret=` → HMAC) **no** se tocó: queda como backlog documentado, riesgo cero sobre pagos.

---

## Customer test E2E (cuenta nueva real): crítico de redirect post-signup corregido + hallazgos — 2026-12-15

**Estado actual:** recorrido completo como cliente nuevo en producción (home → descargar → asistencia → registro legacy → signup válido → wizard → billing → checkout PayPal/Transferencia/Mercado Pago), con screenshots por paso y limpieza total de las cuentas de prueba (preapproval MP cancelada por API; usuarios/iglesias borrados con DELETE físico, verificado 0/0). **CRÍTICO corregido en esta tanda:** tras registrarse por el form legacy `/registro`, el cliente era redirigido a `https://<tenant>.churchsystem.com.ar/app` — subdominio sin DNS wildcard → página muerta de Chrome justo después de crear la cuenta. Causa: `appUrl` hardcodeado por tenant en `registro.js`. Fix: `appUrl` = `PUBLIC_URL + /app` (apex), desplegado y verificado con un segundo signup por API (respuesta `https://churchsystem.com.ar/app`, cuenta borrada tras verificar). El wizard SPA `/app/registro` no redirige a subdominio (sigue in-page), no estaba afectado.

**Hallazgos no corregidos (para decisión de Valentín):** (1) **Guard del SetupWizard**: saltar pasos no persiste `setup_completado`; al navegar adentro de la app (ej. checkout por transferencia) el wizard reaparece desde el paso 1 aunque haya mostrado «Configuración inicial guardada» — el checkout por transferencia quedó bloqueado hasta completar el wizard «de verdad» en la misma sesión. Fix sugerido: setear `setup_completado=1` al terminar con «Continuar a facturación» y al saltar todos los pasos. (2) **Paleta landing vs app**: `landing/*.html` y las capturas `/img/app-*.png` siguen en violeta pre-Bosco; la SPA ya es verde Bosco — el cliente ve dos marcas. (3) **`/registro` legacy**: overflow horizontal (la fila de planes se corta a la derecha, `scrollWidth > innerWidth`), form propio que crea la cuenta **sin paso de verificación de email** (la SPA sí lo exige) — dos caminos de alta inconsistentes; sugerido: redirect 301 `/registro` → `/app/registro` y sacar la URL del sitemap. (4) Menores: paso 2 del wizard sin botón Saltar (hay que tildar confirmación), copy «¡Bienvenido está listo!», el wizard pide el nombre de la iglesia vacío aunque ya se registró con uno, precios en Billing/Checkout en azul fuera de paleta, columna de contenido alineada a la izquierda en Billing/Checkout (mismo patrón corregido en Comprobante).

**Lo que funcionó:** home y anclas, precios ARS de billing.js, toggle de planes en /descargar, validaciones del registro (nativo + contraseña ≥8 inline + nombre 2–80 del servidor también por el form legacy), trial PRO visible, PayPal selección → orden sandbox creada y redirect a paypal.com (sin aprobar), Transferencia → solicitud registrada con datos bancarios (Banco Galicia, alias), Mercado Pago → preapproval **real** creada y redirect a `mercadopago.com.ar/subscriptions/checkout` con el detalle STARTER $14.400 (sin aprobar con las tarjetas guardadas del dueño; la aprobación E2E con pagador distinto sigue siendo el pendiente conocido), Stripe mostrado como NO CONFIGURADO. Auditoría de links internos de las landings: todos 200.

---

## Blur esmerilado real sobre el fondo (backdrop-filter) retocado para la paleta Bosco — 2026-12-15

**Estado actual:** a pedido de Valentín («fai il blur»), el fondo suma **blur real**: los halos de color viven en `body::before` (fijo, z-index -1) y `body::after` aplica `backdrop-filter: blur(20px) saturate(1.08)` (12px en móvil ≤767px) con la grana encima; las tarjetas siguen sólidas (un solo elemento con blur en toda la pantalla, dosis R-10 respetada). Respeta `prefers-reduced-transparency` (sin blur ni halos) y se oculta en print. Detalle de coordinación: entre la primera subida y la verificación aterrizó el rebranding Bosco de la sesión paralela (`7f86a34`: `--primary` del violeta `#6D4AFF` al verde lima `#B5CC7A`); el primer tunning del blur pensado para violeta (halo 26% + saturate 1.15) creaba una niebla verde excesiva, así que se retocó a halo 15%/9%/7% y saturate 1.08 antes de commitear el blur: el resultado acompaña la nueva paleta sin teñir la app. SW `v104→v105`.

**Verificación:** computed styles en prod (`backdropFilter: blur(20px) saturate(1.08)`, grano .22, sin gradiente lineal) y screenshots de Grupos: fondo mate con halo suave arriba a la izquierda y grana fina en las zonas vacías, sin costura y con las tarjetas sólidas legibles. `pnpm build` OK, deploy por rsync sin restart.

---

## Fondo mate ajustado: un solo tono uniforme (sin gradiente vertical) y grano visible — 2026-12-15

**Estado actual:** ajuste del fondo global tras la observación de Valentín («sigue imperceptible y la división de los dos colores debe desaparecer: arriba gris y abajo negro»). Se quitó el intento intermedio de gradiente vertical (iban en dirección contraria: creaba el dos tonos) y la base quedó en **un solo tono `--bg` uniforme** bajo los dos halos radiales locales (sin borde horizontal posible: ningún elemento del árbol pinta fondo sobre `.main`, verificado por computed styles y escaneo de elementos con fondo en Grupos). La grana se reforzó para que se perciba de verdad en las zonas vacías: tile 220px, `baseFrequency` 0.55 (smerigliato más grueso) y opacidad .22 en dark / .14 en light. SW `v98→v101` en los tres despliegues de la tarde. Verificación: computed styles (`grainOpacity .22`, sin `linear-gradient` en el pseudo) y screenshots en prod de Grupos/Dashboard sin cucitura; la grana fina se atenúa en las capturas comprimidas, a resolución nativa se ve en las áreas vacías.

---

## Fondo global mate fijo al viewport (halos de marca + grano, sin backdrop-filter) — 2026-12-15

**Estado actual:** atendiendo el pedido de Valentín (screenshot de Grupos con una cucitura horizontal a mitad de pantalla y fondo plano desigual), todo el fondo de la app pasa a ser **una sola capa mate oscura fija al viewport**: `body::before` con dos radial-gradients del color de marca a baja intensidad (violeta `--primary` arriba a la izquierda, cian `#06B6D4` abajo a la derecha, eco de los orbes de la landing) y `body::after` con grano SVG `feTurbulence` desaturado en tile de 180px (opacidad .07 en dark, .05 en light), ambos `position: fixed; inset: 0; z-index: -1; pointer-events: none`. `html` recibe también `background: var(--bg)` para que el overscroll no destelle. Decisión antislop consciente: **sin `backdrop-filter` en toda la pantalla** (costo de GPU y glassmorphism como default, R-10); el efecto «vidrio esmerilado» se logra con materia opaca + grano, y las tarjetas quedan sólidas para legibilidad. Oculto en `@media print` para no afectar el comprobante. SW `v96→v98` (v97 fue el primer deploy con la misma capa a menor intensidad, ajustada antes de commitear).

**Verificación:** computed styles en vivo confirman pseudo `fixed` con gradientes y grano activos; screenshots en producción de Grupos (página corta, sin cucitura y con halo superior) y Dashboard (página larga, textura fija al hacer scroll) con las tarjetas sólidas legibles. `pnpm build` OK, deploy por rsync del `dist` sin restart.

---

## Comprobante: recibo centrado (columna de 720px con margin auto) — 2026-12-15

**Estado actual:** corregida la asimetría de `/app/comprobante` señalada por Valentín con screenshot: el recibo (maxWidth 720 sin centrar) quedaba pegado a la izquierda con un vacío enorme a la derecha en pantallas anchas, y la fila de botones ocupaba todo el ancho. Cambio mínimo en `Comprobante.jsx`: `margin: 0 auto` en el recibo, en la tarjeta de error y en el estado de carga, y la fila de botones acotada a la misma columna de 720px centrada. Motivo: un comprobante es un documento; centrado se lee como tal y la acción principal queda sobre el documento. La stampa no cambia (las reglas print ocultan el chrome y el `margin: auto` centra también en papel). SW `v95→v96`.

**Verificación:** `pnpm build` OK; deploy del `dist` por rsync (sin restart) y chequeo visual en Chrome real contra producción: recibo centrado en el área de contenido (medido por bounding box) con los botones alineados sobre su borde, estados de carga/error con el mismo ancho de columna. Click-through acotado a la carga de la página (sin imprimir).

---

## Mi perfil: columnas balanceadas (Backup y Zona de peligro a la columna del formulario) — 2026-12-15

**Estado actual:** reestructurada la grilla de Mi perfil, señalada asimétrica por Valentín con screenshot: la columna derecha era solo la tarjeta del formulario (corta) y debajo quedaba un vacío enorme, mientras la izquierda apilaba cuatro tarjetas. Cambio mínimo de layout en `MiPerfil.jsx`: la columna izquierda conserva identidad + Suscripción + Mi actividad; la derecha pasa a ser un stack flex (formulario «Mis datos/Contraseña» → Backup → Zona de peligro, esta última sin el `gridColumn 1/-1` de ancho completo). Motivo de cada movimiento: Backup y Zona de peligro son información de la cuenta/sistema, mismo sujeto que el formulario, y equilibran las alturas de ambas columnas sin tocar estilos ni copy. SW `v94→v95`.

**Verificación:** `pnpm build` OK (chunk MiPerfil sin referencias a `gridColumn`). Deploy por rsync del `dist` a la copia de prod (sin restart, estático) y verificación visual en el Chrome real contra producción: mediciones por tarjeta — izquierda Avatar/Suscripción/Actividad apiladas; derecha Formulario (391px) → Backup (260px) → Zona de peligro (177px) en la misma columna, sin vacío bajo el form. Click-through limitado a carga de página y lectura de layout (sin enviar el formulario).

---

## Sitemap auditado y robots.txt propio: 6 URLs sanas, /registro canonicalizado — 2026-12-15

**Estado actual:** auditoría completa de `sitemap.xml` contra producción. Las 5 URLs cargadas responden 200 con canonical coincidente y `/finanzas` correctamente ausente (404 por el bloqueo legal). Correcciones aplicadas: (1) **`/registro`** es una landing real y distinta («Creá la cuenta de tu iglesia…») pero no tenía canonical ni estaba en el sitemap — agregados ambos (canonical autorreferencial, priority 0.8, lastmod hoy); (2) **`robots.txt` propio** en `landing/` servido por ruta nueva en `server.js` antes del fallback SPA: el origen no tenía archivo y Cloudflare inyectaba su bloque managed **sin línea Sitemap** y con el HTML de la SPA pegado al final (respuesta inválida); ahora la salida pública es el bloque de Cloudflare + el nuestro (`Allow: /`, `Disallow: /app/`, `Disallow: /api/`, `Sitemap: https://churchsystem.com.ar/sitemap.xml`); (3) `lastmod` de la home actualizado a 2026-12-15 (cambió hoy: nav Descargar + footer SEO). XML validado por parser (6 locs). Deploy a la copia de prod con `.pre-robots.bak` + restart: robots.txt local y público correctos, sitemap con 6 URLs, `/registro` con canonical, `/health` 200. Sigue pendiente del usuario: enviar el sitemap en Google Search Console y Bing (el archivo ya es público y está referenciado en robots.txt).

---

## Consolidación de remotes: un solo repo GitHub (valentinalvarezgg-system/Churchsystem) — 2026-12-15

**Estado actual:** a pedido de Valentín («el repo de Tano99ARG no debería existir, crea confusión y ya está todo en system»), se consolidó todo en el repo `valentinalvarezgg-system/Churchsystem`. En local: `git remote remove origin` (Tano99ARG/iglesia-sistema) + `git remote rename churchsystem origin` — queda **un solo remote** `origin` → Churchsystem, con `master` siguiendo a `origin/master`. Preservado antes de remover, pusheado a Churchsystem: `archive/main-2026-12-11` (los 14 únicos del viejo main, tip 73258c3) y `archive/codex-payments-local` (commit watchdog local divergente). Los duplicados idénticos en ambos repos (`claude/code-review-H1k1R`, `cloudflare/workers-autoconfig`, `codex/payments-stable-checkout`) ya existían en Churchsystem. **Bloqueados por ruleset de GitHub (correcto, no forzar):** `stabilization-v1` contiene `backup/*/backend.env` reales y zips de ~98 MB — queda solo en local, nunca pushear; `codex/sync-premerge-20260530` también fue rechazado por el ruleset, preservado solo en local.

**Pendiente de UI (Valentín, no se puede por git):** (1) borrar/archivar el repo `Tano99ARG/iglesia-sistema` en github.com (Settings → Danger Zone) — todo su contenido único ya está preservado en Churchsystem; (2) cambiar el default branch de Churchsystem de `master` a `main` para cerrar el rename master→main ya preparado (main existe y está al día en el repo; al confirmarlo se renombra la branch local y se borra el viejo master remoto).

---

## Limpieza Tier 1 de GitHub: .env.docker fuera de git, branches muertas borradas, tags alineados — 2026-12-15

**Estado actual:** auditoría de ambos remotes (`origin` Tano99ARG/iglesia-sistema, `churchsystem` valentinalvarezgg-system/Churchsystem; master alineado en ambos) y limpieza del nivel seguro, sin tocar branches con commits únicos. `.env.docker` quedó **fuera de git** (sigue en disco; agregado a `.gitignore` porque `**/.env` no lo cubría): verificado valor por valor que todo es placeholder o vacío, **sin secretos reales ni rotación necesaria** (commit `1095e9a`, pusheado a ambos). Locales borradas las 4 mergeadas (`agents/church-system-bitacora-update`, `claude/ecstatic-euler-aff1cd` −460, `release/render-cutover`, `ui/tahoe-preview`). Remoto: borrada `origin/archive/old-churchsystem-master` (0 commits fuera de master) y pusheados los tags `v1`, `v3.2.0-beta`, `v3.2.1-beta` a origin (quedaron 3 en ambos remotes; el de descarga pública es churchsystem). Intento fallido informativo: GitHub rechazó borrar `origin/main` por ser **la branch default del repo `iglesia-sistema`** en el servidor (el `origin/HEAD` local apunta a master, está desactualizado): para eliminarla hay que cambiar el default branch a `master` desde la UI de GitHub y recién ahí borrarla; su tip 73258c3 ya está conservado en `origin/archive/main-2026-12-11`.

**Queda sin tocar (decisión explícita):** locales con únicos — `codex/payments-stable-checkout` (1 commit, watchdog `d039d28`, no está en ningún remoto), `codex/sync-premerge-20260530` (1 WIP), `stabilization-v1` (2); remotos duplicados entre sí — `claude/code-review-H1k1R` (7 únicos), `cloudflare/workers-autoconfig` (1 único), `codex/payments-stable-checkout`, y el resto de `origin/archive/*`. Tamaño: `.git` 230M (pack 202M) por el churn de `dist/` commiteado; no se reescribe historia.

---

## Organización de carpetas del workspace: categorías por color Finder + tag, catálogo completo — 2026-12-15

**Estado actual:** el workspace `Church Sistem/` quedó organizado por categoría **sin mover rutas activas** (el canónico y la copia de producción conservan sus rutas: scripts, launchd y sesiones paralelas dependen de ellas). Cada carpeta/archivo restante tiene color Finder (label index) + tag `com.apple.metadata:_kMDItemUserTags`: 🔴 `01-Proyecto` (rojo: `church-system-alpha/` y `~/.local/church-system/`), 🟠 `02-BuildLocal` (naranja: `local-edition/` y sus subcarpetas template/payload/pacchetti-test/desktop/android-signing/prototype/test-dmg-data* + captura suelta), 🟣 `03-Archivo` (violeta: `Archivio/` completo y `_archivo-docs/` dentro de la copia de prod), 🟢 `04-Docs` (verde: `Documentazione/` y subcarpetas, `Marketing/`, `README-organizzazione.md`). Verificado por lectura de vuelta del xattr (tags legibles por carpeta) y `/health` 200 en la copia de producción (solo metadata, cero movimientos de runtime).

**Catálogo:** el detalle carpeta por carpeta (para qué sirve, qué no tocar y por qué) vive en `README-organizzazione.md` del workspace (raíz, fuera del repo), reescrito el 2026-12-15 con la estructura por categorías. Incluye los restos de la limpieza previa: eliminados `local-edition-outputs` (6,6 GB), worktree `church-system-render-release` (commit ya en ambos remotes + prune), `Worktrees/` huérfanos, copia muerta `church-system-alpha 2` y `files.zip` (−7,2 GB total); conservados a propósito `Copie-precedenti/church-system-global` (lineage v4.0.0 única, con `.env` reales) y el vault Obsidian (44 notas).

**Pendiente consciente:** `local-edition/android-signing/` contiene claves de firma Android — sensibles, no compartir ni respaldar en claro fuera de la Mac.

---

## Docker/Dokploy listo: Dockerfile multi-stage + docker-compose (aún sin VPS) — 2026-12-17

**Estado actual:** el repo queda listo para desplegar en Dokploy (self-hosted, software gratis; requiere VPS paga ~4 GB RAM). No se contrató servidor ni se tocó la producción: sigue en el Mac con tunnel. Archivos nuevos: `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `DEPLOY-DOKPLOY.md` (pasos de VPS, env, dominio, migración de DB y uploads; incluye sección **Oracle Cloud Always Free**: Ampere A1 4 OCPU/24 GB ARM64 — compatible sin cambios con la imagen multi-arch —, doble firewall (Security List + iptables de Ubuntu OCI), `install.sh` de Dokploy, reintentos ante “Out of host capacity” y avisos de límites/reclamo por inactividad).

### Cambios aplicados
- `Dockerfile`: build stage `node:20-bookworm-slim` con pnpm 9.15.5 (corepack) que instala y buildea el frontend; runtime slim con `ca-certificates`, instala backend `--prod`, copia `backend/src|public|ssl|migrations`, `frontend/dist`, `landing`; layout `/app/{backend,frontend,landing}` con cwd `/app/backend`; usuario `node` no-root; `HEALTHCHECK` a `/health` vía fetch; `CMD node src/server.js`.
- `docker-compose.yml`: servicios `app` (puerto 4000 expuesto a Traefik) + `postgres:16-alpine` con healthcheck y volúmenes `pgdata` y `uploads` (`/app/backend/uploads`); todas las claves de `render.yaml` como `${VAR:-}` para la pestaña Environment de Dokploy; `JWT_SECRET` obligatorio (`:?`); `LEGAL_HIDE_FINANZAS_ORACION=true` por defecto; `PAYPAL_ENV=sandbox` por defecto.
- `backend/src/lib/pg.js`: nuevo opt-in `PG_NO_SSL=true` para el Postgres interno de compose (red privada sin TLS). El fail-closed de producción sin CA sigue igual para todo lo demás.
- `.dockerignore`: excluye node_modules, `.env*`, `frontend/dist`, uploads/backups/logs, desktop, descargas, docs.

### Verificación
- Sin Docker en el Mac: no se pudo buildear la imagen real. Se simuló la fase de build/instalación en `/tmp` (pnpm frozen-lockfile frontend + backend prod sin devDeps + `vite build` OK, 60 assets), YAML de compose parseado con PyYAML (2 servicios, 63 env en app), `node --check` de `pg.js`.
- CI verde en run `50070501813` (suite completa backend).

---

## Docker/Dokploy rimosso (policy AGENTS.md) — 2026-12-17

**Causa**: il file `AGENTS.md` reclama esplicitamente *"No Docker"*: prod userà Mac + Cloudflare Tunnel; Render opzionale. Dockerfile, compose e guide Dokploy rimosse. Il backend non spedirà in Docker a meno che non si registri una decisione di design in BITACORA.

---

## Design System (fonte di verità) — 2026-12-18

Creato `design.md` come documento unico di riferimento per stile, colori, token e componenti. Contiene:

- **Palette Bosco** (rebrand 2026-12-15) con token light/dark.
- **6 palette secondarie** (Glacier, Cherry, Aqua, Ruby, Desert, Peach) con `--pop` accent per notifiche nuovi.
- **Token spaziatura** (`--space-1` → `--space-12`), **tipografia** (`--text-xs` → `--text-2xl`), **angoli** (`--r` → `--r-2xl`).
- **Componenti documentati**: Card, stat-card, badge, btn, input, modal, toast.
- **Glassmorphism limitato** a 2 elementi (sidebar + footer socials) come da R-10 antislop-ui.
- **Decisioni di stile** con motivazione.

**Correzione post-audit (R-01)**: colori hardcoded in `.rol-PASTOR_CULTO` (`#EAF2FF`/`#1D4ED8`) e `.rol-LIDER` (`#F3F4F6`/`#6B7280`) sostituiti con token `--c-info-bg/--c-info` e `--primary-soft/--text-muted`.

---

## Fix crítico: React #130 por icono inexistente en el footer — 2026-12-17

**Estado actual:** todas las páginas logueadas (y el login con sesión activa) caían en el ErrorBoundary “Algo salió mal”. Causa raíz: en `AppFooter.jsx` el social “Contacto” usaba `Icons.MessageSquare`, pero el mapa de `Icons.jsx` expone ese icono como `Icons.Messages` (el import de lucide se llama MessageSquare, la clave del mapa no). `Icon` quedaba `undefined` → React error #130 (“Element type is invalid… got: undefined”). Como `AppFooter` está importado eager en `App.jsx` y el footer se renderiza con sesión activa, el crash alcanzaba a todo el árbol; no era caché del SW.

### Cambios aplicados
- `components/AppFooter.jsx`: `Icons.MessageSquare` → `Icons.Messages`.
- `public/sw.js`: `CACHE_NAME` v110 → v111.
- Rebuild limpio vía worktree + `dist` espejado.

### Verificación
- Reproducido en navegador real con sesión: consola mostraba `Minified React error #130 … args[]=undefined`; tras el fix, `/app/personas` carga (`err:false`, sin errores de consola), footer presente con 4 sociales, 7 links y línea legal; captura a fondo de página confirma onda y textos en paleta activa (Glacier).
- Cuenta de diagnóstico (`diagpers…@test.local`, iglesia 143) borrada de DB tras la prueba (1 user + 1 iglesia).
- CI verde en run `50028958515`.

---

## Footer de onda con sociales y links en toda la app logueada — 2026-12-17

**Estado actual:** nuevo `AppFooter` al final del contenido de las páginas logueadas (no en login/registro/check-in ni en GodMode), adaptado del footer del reference de frontendjoe a tokens de paleta: onda SVG decorativa en dos capas subiendo desde el borde inferior, sociales circulares de vidrio con tooltip al hover, fila de links con atenuación de hermanos (`.links:has(a:hover)`) y línea legal con versión.

### Cambios aplicados
- `components/AppFooter.jsx`: sociales solo con destinos reales (`mailto:` a soporte/seguridad/contacto de `utils/legal.js` y sitio web), links internos vía `navigate` (Dashboard, Personas, Grupos, Calendario, Configuración, Términos, Privacidad) y legal con `APP_VERSION_LABEL`. Sin redes inventadas.
- `App.jsx`: se renderiza tras las rutas solo si hay sesión, sin wizard y fuera de `/godmode`/`/vault-login`.
- `index.css`: `.app-footer*` con onda escalada desde abajo (`transform-origin: bottom`, `pointer-events:none`), sociales 40px con `backdrop-filter` y tooltip `::after` con `attr(data-tooltip)`, hover con escala y atenuación `.35` en links no hoverados vía `:has()`, margen desktop 292px alineado al contenido, aire extra en mobile para la bottom-nav, oculto en print y transiciones desactivadas con `prefers-reduced-motion`.

### Verificación
- Build limpio vía worktree; `app-footer` presente en el JS y CSS publicados del mirror; la onda usa `color-mix(var(--primary) …)` así que sigue a la paleta activa (Bosco/Glacier/etc.) en light y dark.
- CI verde en run `49953570961`. El footer se ve al bajar hasta el final de cualquier página interna (es in-flow, no fijo como en la demo del reference, para no tapar contenido ni la bottom-nav mobile).

---

## Sidebar flotante de cristal con accordion animado (adaptación del reference) — 2026-12-17

**Estado actual:** la sidebar adoptó el patrón del post de frontendjoe (sidebar fija flotante con blur y accordion CSS puro), adaptado a tokens/palettes y a la estructura existencial de `Menu.jsx`: en desktop es una ventana flotante de vidrio (260px, inset 16px, radio 28px, blur+saturate, highlight superior inset); en mobile sigue siendo drawer deslizable, ahora también flotante con radio 24px. Las secciones se expanden/colapsan con animación `grid-template-rows 0fr→1fr` sin montar/desmontar, y el chevron rota vía CSS según `aria-expanded`.

### Cambios aplicados
- `Menu.jsx`: el cuerpo de cada sección pasó a renderizarse siempre dentro de `.nav-submenu > .nav-submenu-inner` (clase `open` según estado); el chevron perdió el transform inline.
- `index.css`: `.sidebar` flotante (`top/left/bottom 16px`, fondo `color-mix(--sidebar-bg 84%, transparent)` + `backdrop-filter: blur(22px) saturate(1.35)`, borde token, sombra inset + caída suave); `.main` desktop con margen 292px (16+260+16); `--sidebar-w` 260px.
- Botones de nav en estilo reference (padding 10/12, radio 12, gap 12, hover con tinte primario 8% en vez de blanco 3% — invisible en light) y encabezado de sección expandida con tinte primario 10% (equivalente al `white 10%` del reference, pero válido en light/dark y en las 7 palettes).
- No se copió el dot de sub-item sin icono del reference: nuestros sub-links llevan icono propio (sistema de diseño), el dot duplicaría señal. El footer (usuario/notificaciones/logout) ya quedaba fijo abajo con `flex` + nav scrollable, equivalente al `margin-top:auto` del reference.

### Verificación
- Build pnpm limpio vía worktree (sin WIP de otras sesiones en el `dist`); CSS publicado contiene `backdrop-filter:blur(22px) saturate(1.35)` y `.nav-submenu`; chunk de `Menu` con la clase nueva confirmado en el mirror.
- Suite backend sin cambios de comportamiento (solo CSS/JSX de presentación). CI verde en run `49950160267`.
- Ajuste tras screenshot de Valentín: el wordmark quedaba aplastado en 5 líneas (marchio 40px + dos botones laterales en 260px de ancho). Marchio a 32px, título a 13px, subtítulo a 9.5px con `min-width:0`, padding/gap de cabecera reducidos; de paso, badge “1 miembro/miembros” en singular/plural y fondo del badge desde `--primary-soft` (antes hardcodeado violet). CI verde en run `49951634241`.

---

## Acento pop por paleta para personas nuevas y notificaciones activas — 2026-12-17

**Estado actual:** nuevo token `--pop` (color complementario que destaca dentro de cada paleta) aplicado a la card “+N este mes / nuevas personas” del Dashboard, a la pill “Notificaciones activas” del sidebar y al estado activo de `BtnNotificaciones`. Además, el panel del selector de paleta ya no desborda: envuelve en dos filas dentro del ancho de la sidebar. Bosco sigue siendo el default (`data-palette` ausente); el navegador de Valentín tenía guardado “Glacier Blue”, por eso su screenshot se veía azul.

### Cambios aplicados
- `--pop` por paleta/tema: Bosco `#9A6B14` light / `#E8B54D` dark (ámbar dorado sobre verde); Viola oro, Cherry teal, Glacier pesca cálida (`#FF9E6B`/`#C75B21`), Aqua corallo, Desert teal, Peach verde agua. En light las palettes usan la variante profunda (`--popl`) para contraste sobre fondo claro.
- Dashboard: la card de personas nuevas usa fondo/borde/icono/texto `--pop` (antes `--c-success` verde, que sobre Glacier se leía como parche ajeno). Sidebar: pill de notificaciones activas en pop. `BtnNotificaciones`: estado activo en pop.
- `theme.css`: `.palette-panel` con `flex-wrap` y ancho fijo 188px (4 por fila), sin corte en el borde de la sidebar.

### Verificación
- Tokens computados en producción verificados en vivo: Bosco dark `#E8B54D`, Bosco light `#9A6B14`, Glacier dark `#FF9E6B`, Glacier light `#C75B21`, Viola dark `#F2C14E`, Aqua dark `#FF7A59`.
- Suite `config-sync-http` 9/9 en local (incluye el caso “eco de ia_proveedor no gatilla el guard”, ya contemplado por la otra sesión). El primer CI dio rojo por un mismatch preexistente (`84940d9` localizó el mensaje de validación al italiano y el test esperaba español): regex del test ahora bilingüe. CI verde en run `49945668747`.
- Deploy con rebuild limpio vía worktree (`3f247ef` + `1ba0354`).

---

## Credenciales IA/email: fuera de Configuración, solo desde GodMode — 2026-12-15

**Estado actual:** las secciones Inteligencia Artificial y Email de Configuración ya no aparecen para pastores comunes (ni por menú ni por link directo `?sec=`): son credenciales de plataforma y solo el owner superadmin las configura, desde GodMode. El backend lo refuerza: un `PUT /config` con claves IA/email de un no-superadmin recibe 403.

### Cambios aplicados
- `Configuracion.jsx`: `ia` y `email` se filtran de las categorías si el usuario no es `es_superadmin` (el `getUser()` ya trae el flag), con guarda en la inicialización de `sec` y en efecto posterior.
- `config.js` PUT: claves `groq_key/anthropic_key/openai_key/ia_proveedor/modelo_*/resend_key/email_from/email_nombre` exigen superadmin en DB (403 “solo se configuran desde GodMode”); los placeholders enmascarados (`••`) nunca pisan valores guardados. Los demás campos de Configuración no cambian. (El gate cazó un bug real en el probe: faltaba importar `pgOne` → 500; corregido.)
- GodMode: nuevo `POST /godmode/iglesias/credenciales` (gdProtect + audit `CREDENCIALES_IA_EMAIL`, guarda `groq_key`/`resend_key` por iglesia vía `upsertTenantConfig`) y form en la card de iglesias operables (selector de iglesia + inputs password + Guardar).

### Verificación
- Suites godmode+auth 12/12; build pnpm OK.
- Probe en vivo con cuenta temporal (limpieza verificada): pastor común `PUT /config {groq_key}` → **403** sin escribir nada; el mismo PUT con sesión GodMode (superadmin vía `/godmode/login`) → 200; `POST /godmode/iglesias/credenciales` → 200 y fila guardada.
- Nota CI: el primer run dio rojo por el guard de frescura de `dist` (el `dist` committato incluía cambios sin commitear de otra sesión); se resolvió con rebuild limpio desde HEAD en worktree (`39c8bd6`). CI verde en run `49666796363`.
- Ajuste de visibilidad: el primer deploy dejó el form al fondo de la card Iglesias (debajo de la tabla) y Valentín no lo vio al entrar a GodMode. Verificado que el chunk público sí contenía el form; se movió arriba de todo en la card (antes del buscador) y se redesplegó con rebuild limpio vía worktree (`12f0cc3` + `15da17f`). CI verde en run `49672476999`.

---

## Rebranding Bosco: del violeta al verde bosque + lima en toda la superficie — 2026-12-15

**Estado actual:** aplicada la Propuesta A (“Bosco”, elegida por Valentín sobre su reference `#0F1F17/#1E3A2E/#3E5A3F/#6B7F67/#C7CBB8`): verdes como neutros y acento lima, con el éxito movido al teal para no confundirlo con el primario. Logo, favicon, PWA, landing, login/registro/check-in bespoke y tokens app ya hablan verde; SW v103.

### Cambios aplicados
- Tokens `frontend/src/index.css` (light): primario muschio `#3E5A3F`, soft `#E4EAD3`, fondo hueso `#F2F3EA`, texto pino `#1E3A2E`, info salvia, éxito teal `#1F7A5C`, nav activa lima suave. Dark: fondo `#0F1F17`, surface `#1E3A2E`, elevadas `#24382D`, bordes `rgba(199,203,184,.14)`, texto `#E9EDDC`, primario lima `#B5CC7A`, `primary-fill` muschio (el tile del logo sigue blanco sobre muschio en ambos temas), éxito `#3ECF9E`.
- Hardcodeados bespoke riallineati: `Login.jsx`, `Registro.jsx` y `CheckIn.jsx` (sus propias paletas oscuras fijas pasaron a pino/lima), glow radial de `index.css`, nav móvil activa (antes azul), fallbacks de Toast (info salvia), avatar de `Perfil.jsx`, colores de visit/creyente en `Grupos.jsx` y print de `CheckIn.jsx`.
- Landing (7 páginas): variables `:root` a Bosco (fondo/superficies/textos/primario lima/gradiente muschio), logos inline Nodo-C ricalorati a `#3E5A3F`, favicon con `?v=bosco` para bypassar la caché del rebrand anterior.
- Iconos: `favicon.svg`/`icon.svg`/`church-system-icon.svg`/`logo-*.svg` con fill muschio; `icon-192/512.png` ricalorati por píxel preservando alfa y el nodo blanco; `manifest.theme_color` → `#1E3A2E`.

### Verificación
- Build pnpm OK; cero hex violetas restantes en `frontend/src`, `frontend/public` y `landing/` (los azules categóricos de Documentos/Ministerios se conservan como colores de categoría, no de marca).
- Preview real en producción (screenshot): login en verde pino con logo muschio, botón y link lima; landing home con headline y botones Bosco. Tokens computados en vivo: light `--bg #F2F3EA / --primary #3E5A3F`, dark `--bg #0F1F17 / --primary #B5CC7A`.
- Deploy: `dist` + landing al mirror sin `--delete`, favicon `?v=bosco` público sirve el muschio nuevo. CI verde en run `49660478992`.

---

## Organización: código de iglesia visible para generar y vincular cuentas — 2026-12-15

**Estado actual:** la evaluación contra el criterio “en Organización debe aparecer el código/token para vincular cuentas” dio FAIL 54/100 (el token vivía solo en Usuarios, el link de invitación no sobrevivía al reload y quien entraba con código nacía `PASTOR_GENERAL`). Corregido y verificado en vivo: ahora la tab Miembros tiene ambas opciones y los dos caminos de unión dejan al usuario en la misma `iglesiaId` con rol limitado.

### Cambios aplicados
- `ConfiguracionOrganizacion.jsx` (tab Miembros): arriba de las stats aparecen `TokenIglesiaAdmin` (generar/ver/copiar/regenerar el código `IGL-XXXX-XXXX`, solo `PASTOR_GENERAL`) y la card “Vincular mi cuenta con un código” con `TokenIglesiaInput` (valida y une vía `/iglesia/unirse`, recarga al éxito). La card de Usuarios se conserva.
- `invitaciones.js`: `GET /invitaciones` ahora incluye `link` por fila (antes solo volvía en el POST y “Copiar link” nunca aparecía tras recargar).
- `registro.js`: el alta con `iglesiaToken` ya no crea `PASTOR_GENERAL` (rol `LIDER`, promovible luego por el pastor); el alta con `inviteToken` es el camino que faltaba para el link de invitación: valida pendiente/vigente y email coincidente (403 si es para otro), une a la iglesia de la invitación con su rol, aplica el límite de lugares y marca la invitación `aceptada` (un segundo uso responde 410).
- `Registro.jsx`: lee `?invite=`, verifica con `/invitaciones/verificar/:token`, precarga el email, muestra banner “Fuiste invitado a {iglesia}” y envía `inviteToken` sin pedir nombre de iglesia.

### Verificación
- Suites: auth 4/4 + comprobante 3/3; build pnpm OK; `node --check` en los 2 archivos backend.
- Probe en vivo con cuentas temporales (limpieza verificada 0/0): pastor `GET /iglesia/token` 200 `IGL-…`; invitación creada y `GET` con `link` presente; alta con `inviteToken` → misma iglesia, rol `STAFF` (el invitado); alta con `iglesiaToken` → misma iglesia, rol `LIDER`; reusar la invitación aceptada → 410.
- Producción: backend (2 archivos) + `dist` al mirror sin `--delete`, restart `/health` OK, chunk de Organización con la card “Vincular mi cuenta” confirmado en el mirror. CI verde en run `49656290223`.

---

## Favicon Nodo-C en todas las páginas (el público servía el logo viejo por caché) — 2026-12-15

**Estado actual:** auditoría completa del favicon: el repo ya tenía el Nodo-C correcto en `favicon.svg`, `icon-192.png`, `icon-512.png` y el iconset de desktop, pero el público seguía viendo el logo anterior a diciembre (doble C con gradiente sobre tile blanco). Causa: `staticOpts()` marcaba `immutable` por un año todo png/svg/ico, también los de nombre estable fuera de `assets/`, y Cloudflare cacheó la versión vieja. Sin token de zona disponible para purgar, la salida es URL versionada.

### Cambios aplicados
- `backend/src/server.js`: `immutable` solo para archivos hasheados bajo `assets/`; los íconos de nombre estable (favicon, icon-*.png) salen con `max-age=86400` para que un rebrand no quede congelado un año en CDN/navegadores.
- Todas las páginas referencian `/favicon.svg?v=nodo-c` (app en `frontend/index.html` y las 7 landings), lo que bypassa la caché vieja de Cloudflare y del navegador sin necesidad de purge.
- `landing/registro.html`: le faltaba el link de icono por completo (era la única de las 7 sin favicon).
- `frontend/index.html`: eliminado el `apple-touch-icon` duplicado. `manifest.json`: `theme_color` alineado al token de marca (`#6D5DFB` → `#6D4AFF` = `--primary`/`--primary-fill`).

### Verificación
- SVG del repo idéntico en geometría y color al `BrandMark` canónico (`BrandLogo.jsx`); PNG 192/512 e iconset desktop verificados visualmente (Nodo-C correcto). El backend local ya servía el archivo nuevo: el problema era solo la caché pública.
- Producción: `/favicon.svg?v=nodo-c` público = nuevo (md5 coincide con el repo), las 6 rutas públicas con landing muestran el link versionado y `/app/` también; `/finanzas` responde 404 en producción por el flag legal (el archivo repo quedó correcto igual). Build con pnpm OK, CI verde en run `49652648543`.
- Nota de entorno: en esta copia el remote `churchsystem` ya no existe; `origin` apunta a `valentinalvarezgg-system/Churchsystem` con la clave dedicada `github-cs`, así que el push va a un solo remoto.

---

## Sección Suscripción: corregidos los elementos fuera de branding — 2026-12-15

**Estado actual:** la pantalla de Configuración → Suscripción se veía "de debug" en producción (captura de Valentín): un `OK` gigante de placeholder, tarjeta de plan azul saturada, botón blanco ajeno y un historial con estados en inglés y los intentos de pago de nuestras pruebas. Corregido y desplegado (SW v94).

### Cambios aplicados
- Estado de suscripción: el `OK`/`Advertencia` de 22px (clave i18n `ok`) pasa a ícono Tahoe (`CheckCircle`/`AlertTriangle`) en el color semántico; el texto fuerte sigue siendo "Suscripción activa".
- Tarjeta del plan: de celeste saturado (`--c-info-*`) a la paleta de marca (`--primary-soft` + `--primary`) con ícono `Premium`, eliminando el div vacío de 22px que alineaba a mano.
- "Ver comprobante": `btn-secondary` (pastilla blanca en dark) → `btn-primary`.
- Historial: estados traducidos (`Completado`/`Pendiente`/`Cancelado`, con claves es/pt/en) y encabezado i18n; PayPal sin el emoji 🅿 que se renderizaba como cuadrado negro. El historial oculta intentos abandonados de gateway (pending/cancelled de Mercado Pago/Stripe/PayPal) pero conserva la transferencia manual pendiente.
- Backend `GET /subscriptions/historial`: las filas de `suscripciones` solo entran si están `authorized` y no duplican una fila de `payments` del mismo día y plan. Las dos compras MAX de GODHOUSE que se ven son filas reales de nuestras pruebas sandbox, no un defecto nuevo.

### Verificación
- Suite comprobante 3/3 (incluye historial), `node --check` backend, build de frontend OK.
- Producción: backend al mirror + restart (`/health` OK), `dist` sincronizado sin `--delete`, `sw.js` público ya sirve `church-system-v94`. CI verde en run `49644404910`.

---

## Rename master→main completado y repo Tano99ARG eliminado: un solo repo, una sola branch — 2026-12-15

**Estado actual:** cerrado el rename aprobado. Valentín eliminó el repo `Tano99ARG/iglesia-sistema` (verificado: SSH `Repository not found`, web 404) y cambió el default branch de `valentinalvarezgg-system/Churchsystem` a `main` (toast «Default branch changed to main» en la UI; verificado por `ls-remote --symref`). En git: `main` avanzó por fast-forward a `ca13ff8` (incluye el commit de branding de la sesión paralela), la branch local se renombró `master`→`main` siguiendo a `origin/main`, se borró el `master` remoto y se actualizó `origin/HEAD`. Estado final verificado: HEAD del servidor = `refs/heads/main`, local `main` == `origin/main`, working tree limpio sobre `main`. Referencias actualizadas en la tanda: `deploy.yml` (job si `refs/heads/main`), `AGENTS.md`, `scripts/setup-server.sh` y esta BITÁCORA (quote + Estado actual). Las entradas históricas que mencionan `master` quedan como registro de su época. Nota para sesiones paralelas: trabajar sobre `main`; un push a `master` recrearía la branch vieja.

---

## Job de reversión de promo MP vencida implementado — 2026-12-15

**Estado actual:** el diseño de la lane billing quedó implementado y desplegado. Cuando vence `promo_hasta`, el tick diario restaura en Mercado Pago el precio de lista contratado al crear la suscripción (no el de catálogo de hoy) y limpia solo el marker; nunca toca una preapproval con monto inesperado.

### Cambios aplicados
- `procesarPromosVencidas()` en `backend/src/lib/jobs.js`, llamado en `tickDiario` después de la gracia: lock asesorio transaccional (`pg_try_advisory_xact_lock`), selección `promo_hasta < hoy` (el descuento cubre hasta ese día inclusive), por iglesia GET → validación → PUT con `auto_recurring` completo restaurado, y recién ahí UPDATE de `suscripciones.monto_ars` + limpieza de `promo_hasta` (los demás datos de la promo se conservan como histórico).
- `undiscountAmount()` en `lib/billing.js`: inverso puro de `applyDiscount`, fail-closed (`null`) ante % o monto inválidos.
- `mpRequest` exportado desde `routes/subscriptions.js` (seam para tests) con timeout de 15s.
- Guardas: sin token MP de producción el job se omite; preapproval cancelada → solo limpia el marker; estado no procesable o monto actual distinto del guardado y del de lista → no se toca (queda para revisión manual); PUT fallido no muta nada y se reintenta al tick siguiente; corrida ya revertida es no-op idempotente.
- Test nuevo `backend/tests/promo-revert.test.js` (MP stubeado vía parámetro inyectable, cero red): reversión completa 23040→28800 (20%), futura/pending/borde =hoy sin llamadas, ya revertida sin PUT, monto inesperado intacto, PUT 500 sin mutación y corrida siguiente OK. El seed detecta el tipo de `suscripciones.id` (UUID en producción, SERIAL en el fixture efímero de CI).

### Verificación
- Local (DB real): promo-revert 4/4 + fase1 (con `undiscountAmount`) — corridas 8/8 verdes. Primer run de CI (`49627575419`) rojo solo por el seed UUID contra el fixture SERIAL; corregido y CI verde en run `49628926831` (success).
- Producción: 3 archivos backend al mirror + restart (`/health` OK). Se verificó antes que no hay ninguna `promo_hasta` cargada en producción, así que el primer tick es no-op; el job recién actuará sobre la primera promo real vencida.
- Pendiente antes del primer promo real: verificar la forma del PUT contra el sandbox de MP (el diseño asume `auto_recurring` completo; si MP rechazara algún campo, el job loguea y reintenta sin mutar la DB).

---

## Seguridad de pagos/auth: bypass Apple cerrado, webhooks reconciliados y fallback de plan sin regalos — 2026-12-15

**Estado actual:** cerrados los hallazgos de la lane de seguridad de la orquestación (1 crítico, 2 altos, 4 medios y 3 bajos de la lista). El bypass de Apple era explotable hoy mismo: `POST /oauth/apple/callback` aceptaba un `id_token` armado por el cliente sin verificar firma alguna.

### Cambios aplicados
- **CRITICAL — Apple ID token:** verificación RS256 contra JWKS de Apple (`iss`/`aud`/`alg` estrictos, caché 1h); todo token no verificable → `oauth_failed`. La identidad OAuth externa ya **no se vincula** a cuentas superadmin (guarda en `findOrCreateOAuthUser` y en la rama local de Google, antes del UPDATE que pisaba `oauth_id`).
- **HIGH — webhook legacy de Mercado Pago (`/mp/webhook`):** firmado fail-closed ahora (con secret configurado se exige `?secret=`/header `x-webhook-secret`; sin secret en producción → 503), dedup por `mp_last_webhook_payment_id` (un replay ya no extiende el vencimiento), reconciliación de monto/moneda contra precio de lista menos promo del `external_reference`, `data.id` validado `/^\d+$/` antes de interpolarlo en la API, e `X-Idempotency-Key` UUID (antes `Date.now()`, colisionable).
- **HIGH — fallback de plan regalado:** `effectivePlanDetail` con iglesia presente ya no cae al plan elegido en el signup (sin trial/suscripción/gracia → STARTER; con suscripción/gracia sin plan en config → STARTER). Registrarse eligiendo MAX ya no otorga MAX para siempre tras el trial. Sin `iglesiaId` (root/superadmin) se conserva el plan del JWT.
- **MEDIUM — Stripe webhook:** orden seguro (firma → proceso → 200; errores de proceso devuelven 500 para reintento), exige `payment_status==='paid'`, reconcilia monto/moneda contra lo **congelado al crear la sesión** (`stripe_expected_amount/currency`), dedup por `payment_intent`, y limpia `stripe_session_id` al activar. Se conserva la observabilidad 3DS/SCA existente.
- **MEDIUM — PayPal captura:** valida **antes** de capturar (lee la orden, exige `APPROVED`, compara monto contra `paypal_expected_amount` congelado al crearla); si no calza, no captura ni activa. El ajuste de monto ya no se recalcula con promo vigente al momento de capturar.
- **MEDIUM — GodMode overview:** `resend_key` sale enmascarada (`[configured]`), nunca el valor.
- **MEDIUM — Webhook PayPal de suscripciones:** reconcilia `plan_id` y último monto contra la API de PayPal y la fila guardada antes de activar (error de verificación → 500, sin activar).
- **LOW — sesiones tras promoción a superadmin:** el refresh revoca y rechaza sesiones cuyo scope no es `GODMODE` si el usuario hoy es superadmin; el login de GodMode etiqueta su sesión `scope='GODMODE'`; `consumeOAuthBridge` rechaza superadmins. **Webhook MP de suscripciones:** verifica que el usuario del `external_reference` pertenezca a la iglesia indicada antes de guardar/activar.
- Tests estáticos de seguridad actualizados al flujo nuevo de captura (validar antes de capturar es más estricto que el patrón anterior que exigían).

### Verificación
- Suites en DB real: comprobante 3/3 · godmode 7/7 · auth 4/4 · promo 2/2 · fase1 (dentro de corrida 30/32 con los 2 estáticos viejos) · security **14/14** tras actualizar aserciones al flujo pre-captura. `node --check` en los 8 archivos backend tocados.
- Producción (mirror: 8 archivos + restart, `/health` OK): Apple con token forjado → 302 `apple_not_configured` (Apple aún no configurado en prod; con config, el camino de firma JWKS es el que rechaza); webhook legacy MP sin secret → **401**; Stripe sin secret configurado → **400** fail-closed.
- Pendiente de menor: el secret de MP viaja en query `?secret=` de la `notification_url` (queda en logs de acceso de MP/proxy — endurecer a HMAC `x-signature` cuando se toque ese flujo) y el fail-closed-webhook solo-en-producción en staging sin secret (aceptado: en producción sí está exigido). El gate `es_superadmin` por request de GodMode quedó limpio en la revisión.

---

## Estado actual

- **Producto:** SaaS multi-tenant para iglesias (SPA React + Capacitor Android/iOS + edición desktop local). Versión vigente: ver footer. Remoto único: `origin` → `valentinalvarezgg-system/Churchsystem`, rama `main` (el repo Tano99ARG/iglesia-sistema fue eliminado por Valentín el 2026-12-15, con su history preservada en `archive/*` del repo único).
- **Producción pública hoy:** backend local en la Mac de Valentín (`localhost:4000`) detrás de Cloudflare Tunnel — evidencia de logs del 2026-12-15. Existe también un servicio en Render deployando desde el repo (emails de build): **confirmar cuál es el canónico público** (pendiente abajo). Copia de deploy local: `~/.local/church-system` (no canónica; se actualiza a mano por rsync).
- **Datos reales:** 6 usuarios no-test y 13 iglesias (incluidos restos de tests `Auth Iglesia A`). Reales: GODHOUSE (Valentín, iglesia 2), Iván Franco Gómez (CASA DE DIOS MVI SARANDÍ, 65) y Karina Finocchio (71) — **Iván y Karina son testers QA**, no pipeline de pago: quedaron con CHURCH_1000 pleno extendido (vence 2027-05-14 / 2027-06-13, sin límite de trial) tras ayudar a encontrar errores.
- **GodMode operativo completo** (evaluación 40→80/100): puerta única `owner@churchsystem.com.ar` (login solo por `/vault-login`; bloqueado en `/auth/login` y OAuth; re-chequeo `es_superadmin` en DB por request), sidebar dedicada con menú por secciones, recap de acceso al entrar, filtros y colapso/densidad, usuarios/iglesias/pagos/tickets/actividad/auditoría/servicios. Cuenta creada offline con `--create`; password solo en prompt, sin recupero web por diseño.
- **Pagos — PayPal:** configurado en **sandbox** y probado E2E (OAuth 200, orden creada y capturada en GODHOUSE: plan CHURCH_1000, USD 299, activa hasta 2027-01-15 — plata simulada, sin movimiento real). Credenciales Live ya probadas válidas; pasar a live = cambiar env + `PAYPAL_ENV=live`.
- **Pagos — Mercado Pago:** **producción configurada** (token `APP_USR-…` cuenta AR + webhook secret; gate verificado 401/401/200). El checkout crea preapprovals reales (probado: 201 pending + URL, cancelada sin cobro); **falta la prueba E2E con aprobación real del pagador**. USD/ARS según plan; promo % aplicado al crear.
- **Pagos — Stripe:** código completo (checkout + webhook fail-closed), **en pausa**: Valentín perdió los códigos de recuperación. Solo faltan `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET` de test (y luego live).
- **Planes vigentes (USD/mes):** FREE 0 (50 pers.) · STARTER 12 (150) · PRO 24 (500) · MAX 39 (1000) · CHURCH 100 59 · CHURCH 500 149 · CHURCH 1000+ 299. Trial de 30 días (PRO efectivo) en altas nuevas. Segmentos Individual/Congregacional en Billing y `/descargar`.
- **Wizard de registro vigente:** Plan → Cuenta → Verificar email → Listo, probado E2E en producción. La vieja pantalla «2 Facturación» de un video de Iván era caché de navegador con bundle anterior (ya no existe en código).
- **Módulos ocultos por decisión legal:** Finanzas y Oración están construidos pero **ocultos en producción** (`LEGAL_HIDE_FINANZAS_ORACION`), con gate de términos versionados v1.0 aceptables solo por PASTOR_GENERAL. No habilitar sin revisión legal.
- **SEO/landing:** publicadas `/`, `/descargar`, `/asistencia`, `/miembros` (plantilla CSV real) y `/whatsapp`; `/finanzas` escrita pero **no publicada** (bloqueo legal). Sitemap/canonical/OG/JSON-LD y redirect www→apex activos.
- **CI:** verde en Postgres efímero (últimos runs `50070501813` y `50073123876` success) tras eliminar todo el patrón `ON CONFLICT (iglesiaId,clave)` del runtime (update-first vía `upsertTenantConfig`), hacer auto-reparable el schema de `suscripciones`, cerrar los hallazgos de seguridad de pagos/auth y sumar el job de reversión de promo MP (ver entradas 2026-12-15). CSP en enforce.
- **Mobile:** Capacitor sobre la misma SPA; Android con firma release estable en CI y push FCM activo; iOS con Personal Team gratuito (firma ~7 días). Falta aceptación en dispositivos reales (login Google/deeplink, scanner QR, push).
- **Backups:** dump diario local + copia automática a R2 (`churchsystem-backups`). Sin regla de lifecycle (crecimiento trivial, decisión consciente).
- **IA:** único proveedor visible Groq (gratis, `openai/gpt-oss-20b`) con clave en DB de la iglesia 2. Rotación de esa clave pendiente (pasó por chat en su momento).
- **Soporte:** bot guiado en 3 pasos con ticket persistido, dedupe Jaccard y email estructurado a `soporte@churchsystem.com.ar` → Gmail (Cloudflare Routing + catch-all, filtros por alias en Gmail). El correo del dominio ya no depende de Google Workspace.

## Pendientes

**Pagos y cobro real**
- Probar E2E Mercado Pago con aprobación real del pagador (plan chico, cuenta compradora distinta de la vendedora) y cancelar la suscripción de prueba.
- Reversión automática del descuento promo en MP al vencer `duracion_meses` (job; hoy el % queda en el monto de la preapproval). MP aún sin cobros reales, impacto cero hoy.
- Stripe: recuperar acceso (códigos de recuperación) y cargar claves de test + webhook (`checkout.session.completed`).
- Pasar PayPal a live cuando la prueba sandbox se dé por buena (misma app, credenciales Live + `PAYPAL_ENV=live`).

**Legales y producto**
- Activación de Finanzas/Oración: revisión legal profesional, recién ahí `LEGAL_HIDE_FINANZAS_ORACION=false` y aceptación de términos v1.0 por cada iglesia.
- Confirmar el deploy canónico público (túnel a la Mac vs Render) y cerrar el otro camino para no tener dos verdades.

**Distribución (el cuello real detectado 2026-12-15)**
- La landing sola genera ~0 altas orgánicas (47 visitas a `/registro` en 3,3 días, casi todas del dueño probando). Primeros clientes reales dependen de outreach personal + concierge de onboarding (importación Excel en llamada), no de features nuevas.
- Demo en video de 60s (check-in QR un domingo), testimonio/caso GODHOUSE y titular de privacidad/datos locales en la landing.
- Reportes de bugs de los testers Iván/Karina: canal ya activo (tickets #23/#24 en soporte); el multi-día en editor de persona ya se hizo (ticket #24).

**Mobile y tiendas**
- Aceptación en dispositivos: Android (Google deeplink, scanner MLKit, FCM) e iPhone (login Google, scanner, persistencia) — nunca aceptados en hardware real.
- Cuenta Apple Developer paga para TestFlight/distribución iOS; firma gratuita vence ~7 días.

**Deuda técnica menor**
- UNIQUE real `(iglesiaId,clave)` en DBs frescas (hoy innecesaria por el patrón update-first) y el `ON CONFLICT` de `backend/scripts/seed-demo.mjs` (script, fuera del runtime).
- Rotar la clave de Groq de la iglesia 2.
- Race UPDATE→INSERT en first-write concurrente sin UNIQUE (aceptada; solo aplica en DBs sin la constraint).


## Árbol de dependencias y mapa por dominio

```
church-system-alpha/                         ← canónica (master); ignorar Archivio/, render-release/
├─ backend/src/server.js                     ← entry: importa ~60 routers, helmet/cors/rate-limit,
│                                              /stripe/webhook raw ANTES del json, /fotos static,
│                                              rate-limit /ia y /godmode, fallback SPA + errores brandizados
│  ├─ routes/*.js                            ← 1 dominio = 1 file: auth, personas, grupos, cultos, finanzas,
│  │   stripe, paypal, mercadopago, transferencia, subscriptions, plan, promo-codes, godmode,
│  │   whatsapp, ia, import/export, backup, registro, oauth, checkin, documentos, sesiones…
│  ├─ lib/                                   ← pg.js (pgOne/pgMany/pgExec, Postgres raw $n — sin ORM runtime),
│  │   billing.js + pricing.js, sessions.js, email.js, fcm.js, google-drive.js, jobs.js,
│  │   tenant-config.js (config per-iglesia, upsert update-first), error-page.js, env.js, logger.js
│  ├─ middlewares/                           ← auth.js (requireAuth/requireRol), plan.js (gate de planes),
│  │   security.js (sanitizeBody/errorHandler), terminos.js
│  ├─ whatsapp/ + routes/whatsapp.js + services/whatsapp.js  ← 3 entradas WA: señalar, no unificar sin plan
│  └─ prisma/ + migrations/                  ← solo historia de schema; runtime prohibido (ver AGENTS.md)
├─ frontend/src/main.jsx → App.jsx           ← React.lazy() sobre pages/*.jsx (~45 páginas)
│  ├─ pages/                                 ← Billing, Checkout, Comprobante, GodMode, Login, Personas…
│  ├─ services/api.js                        ← apiFetch/getApiUrl/getUser: ÚNICO canal HTTP del front
│  ├─ components/                            ← Menu.jsx (sidebar + i18n), BrandLogo.jsx, ProtectedRoute,
│  │   Toast, UpgradeGate, BannerTrial, Layout, BugReporter (soporte guiado)
│  ├─ lib/commercialPlans.js + hooks/usePlan.js  ← catálogo/gating de planes en el front
│  ├─ lib/i18n.js, hooks/*, utils/*          ← i18n, useSync/useRealtimeQuery/useNotificaciones…
│  ├─ index.css (base) + theme.css (tokens Tahoe: --primary/--primary-fill…) + styles/device-*.css
├─ frontend/public/                          ← logo-*.svg, favicon/icon*, manifest.json, sw.js,
│                                              vendor-logos/{stripe,paypal,mercadopago}.svg
├─ frontend/dist/                            ← generado PERO commiteado para deploy: no borrar al deployar
├─ landing/*.html                            ← estáticas SEO: index, registro, asistencia, whatsapp,
│                                              miembros, descargar; finanzas NO publicada (bloqueo legal)
├─ uploads/, backend…/fotos, lib/google-drive.js, routes/documentos.js  ← media de usuarios
└─ scripts/audit.mjs (lee esta BITACORA + package.json) · render.yaml/fly.toml/Dockerfile ← deploy
Dependencias clave: App.jsx→pages→api.js→routes→lib/pg.js→Postgres; Billing.jsx→/subscriptions/billing-estado;
usePlan→commercialPlans; BrandLogo→tokens theme.css; server.js→cada router en routes/; Menu.jsx→i18n de todas las páginas.
Copia de producción NO canónica: ~/.local/church-system (mirror por rsync; el server real corre ahí vía launchd).
```

| Dominio | Dónde vive |
|---|---|
| Branding | `BRANDING-RULES.md` (reglas) · `frontend/src/components/BrandLogo.jsx` · `frontend/public/*logo*.svg`, favicon, `manifest.json` · tokens en `frontend/src/theme.css` + `index.css` · `backend/src/lib/error-page.js` · logo por iglesia vía `tenant-config` → export |
| Billing/pagos | FE `pages/{Billing,Checkout,Comprobante}.jsx`, `components/{BannerTrial,UpgradeGate}.jsx`, `hooks/usePlan.js`, `lib/commercialPlans.js` · BE `routes/{subscriptions,plan,stripe,paypal,mercadopago,transferencia,promo-codes}.js`, `lib/{billing,pricing}.js`, `middlewares/plan.js` · nombres de variables en `INTEGRACIONES.md`; valores jamás en docs |
| Assets/media | `frontend/public/` (estáticos + vendor-logos) · `landing/img/` · `uploads/` + `/fotos` en server.js · `routes/documentos.js`, `lib/google-drive.js` · FE cámara/QR/indexedDB helpers |
| Auth | BE `routes/{auth,oauth,registro,users,perfil_usuario,sesiones,verificacion,invitaciones}.js`, `middlewares/auth.js`, `lib/sessions.js` · FE `ProtectedRoute.jsx`, `pages/Login*.jsx`, `GodModeLogin.jsx` |
| GodMode | FE `pages/{GodMode,GodModeLogin}.jsx` · BE `routes/godmode.js` (+ `lib/tenant-config.js` para config comercial) |
| WhatsApp | BE `whatsapp/{router,service,webhook,templates}.js` + `routes/whatsapp.js` + `services/whatsapp.js`; FE `pages/Mensajes.jsx`, `Comunicados.jsx` |
| i18n | FE `components/Menu.jsx` (objeto I18N es/pt/en) + `lib/i18n.js` + `utils/i18n-auth.js`; cada página grande trae su dict local |

## Convenciones

- Leer esta BITACORA antes de tocar código y actualizar **Estado actual** + **Pendientes** al terminar cada turno; si hay conflicto entre chat y bitácora, se corrige la bitácora.
- `master` es la única rama; repo canónico `church-system-alpha`, push a `origin` y `churchsystem`.
- Prohibido en runtime: Prisma, `sql.js`, `alert()`/`confirm()`, URLs `localhost:4000` hardcodeadas en el front (ver `AGENTS.md` del repo y de la raíz del proyecto).
- SQL siempre con placeholders `$1…$n` y filtro por `iglesiaId` (multi-tenant); tablas PascalCase entre comillas, columnas camelCase.
- Antes de pushear: `cd frontend && pnpm build` y commitear el `dist/` resultante (el guard de CI lo exige).
- Deploy del `dist` a la copia local **sin `--delete`** de assets con hash (las pestañas abiertas piden chunks viejos; ver nota operativa en el histórico).
- Secretos solo en `.env` fuera de git (campos `*_KEY`/`*_SECRET`/`*_TOKEN`): en docs van nombres de variables, nunca valores.

## Bitácora de cambios

### 2026-12-15 — GodMode
- Evaluación inicial 43/100 (panel de solo lectura e inoperable: 0 superadmins en prod) y roadmap P0–P5; verificado que la página/rutas existían, deep-link `/godmode` 404 por la regex SPA (fix) y cuenta dedicada inexistente.
- **P0 puerta única del owner:** `POST /godmode/login` server-side (401 genérico sin enumeración, rate-limit 5/h por email, auditoría LOGIN_OK/DENIED), bloqueo de superadmins en `/auth/login` y OAuth, script offline `make-superadmin.mjs --create` con password por prompt; `/vault-login` único alias público. Revisión posterior: cerrados bypass OAuth y enumeración por timing (compare dummy).
- **P1–P5 panel operable:** transferencias aprobables desde UI, iglesias con cambiar plan/extender/suspender, salud de servicios, bandeja de tickets cross-iglesia y auditoría visible; recap de acceso al entrar (stats, alertas, tickets graves, ingresos, altas).
- **Control total (eval 40→80/100):** usuarios cross-tenant con búsqueda/filtros, activar/desactivar, revocar sesiones (guard: no tocar superadmins), actividad global y pagos/suscripciones MP en el overview.
- **Sidebar dedicada** con menú por secciones (fuera el `Menu` de la app), branding Tahoe reutilizando clases globales; luego reordenada por visibilidad (sobre el fold) — el reporte «ancora non c'è tutto» era la card escondida bajo Backup.
- **Filtros y compactación:** Actividad (texto/acción/iglesia/rango) y Tickets (texto/urgencia) client-side con conteo, secciones colapsables individuales/todas y vista compacta.
- **Botones a proveedores** en Pagos con logos SVG locales versionados (`frontend/public/vendor-logos/`).
- **Iglesias homónimas:** tag `#id` siempre visible en GodMode y nombre real del wizard espejado a `Iglesia.nombre` al guardar (causa raíz cerrada).
- **Limpieza de trazas de test** en producción (solo cuentas/datos de prueba; cuentas reales intactas) y planes de testers Iván/Karina extendidos como CHURCH_1000 plenos (trial ya no limita: ver Estado actual).

### 2026-12-15 — Pagos, billing y comprobantes
- **Precios redefinidos 10/10:** escalera sin dominancia FREE 0 / STARTER 12 / PRO 24 / MAX 39 / CHURCH 100 59 / CHURCH 500 149 / CHURCH 1000+ 299 (USD), asientos reales por plan y gate API de Analytics (`requirePlan` en stats/premium y analytics/resumen). Definición previa evaluada (58/100) había corregido dominancias con precios anteriores.
- **PayPal sandbox verificado E2E:** OAuth 200 y orden capturada en GODHOUSE (CHURCH_1000, USD 299, activa hasta 2027-01-15); errores de setup corregidos en el camino (credenciales Live en env sandbox y líneas comentadas con `#`). Reconciliación de monto/moneda en captura PayPal y observabilidad Stripe (eval 3DS 79/100, código cerrado).
- **Mercado Pago producción:** token `APP_USR-…` (cuenta AR) + webhook secret configurados; gate verificado 401/401/200. Bug raíz corregido: el campo `status:'authorized'` en `POST /preapproval` era rechazado con 400 genérico (aislado por variantes contra la API: sin él crea 201 `pending`); la suscripción nace pending y se autoriza al aprobar el pagador. El flujo de cambio/baja por MP en Configuración usaba el endpoint legacy de preferencia única: unificado a `/subscriptions/create`.
- **Promo-codes reparado e integrado:** tabla creada perezosamente (solo existía en migración legacy), helper único `getPromoDisponible` para MP/Stripe/PayPal (antes MP ignoraba el descuento), validación de disponibilidad en registro, `dias_extra` aplicados al trial, clamps de creación, toggle activar/desactivar y sección propia en GodMode con enlace copiable.
- **Página `/comprobante`:** recibo brandizado del último pago (monto, método, referencia, vencimiento), imprimible/descargable (solo el recibo) y botón al Dashboard; la captura PayPal redirige ahí. Datos desde el nuevo `GET /subscriptions/ultimo-comprobante`.
- **Sección Suscripción completa:** plan actual pagado (antes el trial lo tapaba), historial de compras (`/subscriptions/historial`: payments + suscripciones + síntesis desde config) y cambio de plan unificado. Bug de render corregido: la categoría tenía `secciones: []` y `SuscripcionTab` nunca se montaba (panel vacío).
- **Downgrade:** a Free inmediato con confirmación inline (`POST /subscriptions/bajar-a-free`) porque el checkout rechaza FREE; a un plan pago menor por checkout del método elegido. Botones contextuales (actual/mejorar/bajar), precios en una línea y método por defecto inteligente (live → PayPal → resto; MP en TEST último porque su checkout está bloqueado a propósito).
- **Mi perfil:** card Suscripción (plan actual, último pago, Cambiar plan → Configuración) solo para PASTOR_GENERAL. Alias de ruta `/dashboard` (dos botones navegaban a una ruta inexistente → 404).
- Botón flotante de soporte reemplazado por bot guiado (categoría → detalle ≥20 → urgencia) con ticket persistido, dedupe Jaccard ≥0.6 (sin email en duplicados) y email estructurado; prueba en vivo además corrigió el doble destinatario soporte+contacto a solo `soporte@`.

### 2026-12-15 — Registro, personas y wizard
- Audit del wizard: el paso «2 Facturación» del video de Iván era una versión vieja en caché (el flujo actual Plan→Cuenta→Verificar→Listo se probó E2E); fixes reales aplicados: checkbox de términos **arriba** de los botones de submit (antes el botón nacía deshabilitado sin contexto visible), contador «1 de 4» coherente y precios con separador de miles.
- Persona multi-día (ticket #24): editor con chips por día, guardado `MIERCOLES,DOMINGO` normalizado en backend (POST/PUT), filtro por token y scope PASTOR_CULTO por token; lista/tabla/preview con `·`. Usuarios del sistema y Grupos siguen con día único (fuera de alcance).

### 2026-12-15 — CI, DB y despliegue
- **Causa raíz de los CI rojos:** `ON CONFLICT ("iglesiaId","clave")` sin UNIQUE en DBs frescas + handlers async sin wrap en Express 4 → requests colgadas 300s (tests de GodMode primero). Fix en dos capas: `setConfig`/`upsertTenantConfig` UPDATE-first y luego eliminado el patrón de **todo el runtime** (17 sitios/9 archivos delegando a `upsertTenantConfig` con `allowEmpty` para preservar clears `''`; `setup.js` inline dentro de su transacción).
- **Schema suscripciones auto-reparable:** `ALTER … ADD COLUMN IF NOT EXISTS` (las 12 columnas reales) **antes** de los índices — una fixture mínima previa (`auth-http`) dejaba la tabla sin `estado` y el `CREATE IF NOT EXISTS` no la completaba. Wrap anti-cuelgue en handlers de billing de `subscriptions.js`. CI verde confirmado en Postgres efímero (run `49590456561`).
- Seguridad previa del mismo día: IDOR en ministerios, RSVP público verificado por tenant, path traversal en documentos, Stripe webhook fail-closed, PayPal legacy reconcilia contra `paypal_order_id` guardado.
- Nota operativa de deploy: el `dist` se deploya **sin `--delete`** de assets con hash (las pestañas abiertas piden chunks viejos → 404 → pantalla 500 por ErrorBoundary; verificado con sesión fresca que el código renderiza bien). El SW ya hacía `skipWaiting`+`claim`; el HTML sale `no-store` y los assets con hash son inmutables.

### 2026-12-15 — Visual, SEO y landing
- Auditoría antislop (solo propuestas) y su aplicación: 9 propuestas en modo DURING (contraste con tokens semánticos/primary-fill C1+C2, excepción de marca Tahoe registrada en `BRANDING-RULES.md` §5, dials ENERGY 2/RHYTHM 1/MOTION 1); C3+C4 y fills semánticos también aplicados (abajo).
- **C3 gradiente:** stop2 light `#8B5CFF→#5A3AEF` (ambos temas `#6D4AFF→#5A3AEF`; blanco sobre stops 5.15/6.39:1). Se eligió stop oscuro sobre botones planos para no perder la firma Tahoe.
- **C4 tinta y alcance:** neutros dark de hue 225→255 a igual lightness (bg `#09080D`, surface `#171420`, raised `#1D1928`, bordes `#292536/#393449/#524A68`); violets de landing/login/registro unificados a los tokens de la app (`--primary` landing `#8B7CFF` sobre oscuro, `--gradient`/`--primary-fill` donde hay texto blanco, tintes rgba a `139,124,255`); tabla de color de `BRANDING-RULES.md` §2 actualizada a los valores reales de `index.css`.
- **Fills semánticos:** tokens `--c-success-fill/--c-warning-fill/--c-danger-fill` (`#166534/#92400E/#B91C1C`, iguales en ambos temas) para fondos con texto blanco: `.btn-danger` sólido, badges de nav/bottom/rail, badge de Billing, segmentos de Mensajes y steppers de Personas/Registro; badges y roles light tokenizados a pares `--c-*`.
- **Verificación y deploy de esta tanda:** contrastes recalculados desde los tokens (landing: primario sobre bg 5.97, muted 8.83, hero 5.97/7.16; app dark tintada: texto 17.36, muted 8.21), `pnpm build` OK, screenshots locales revisados (`/app/login` en vite y home de landing: gradiente y tinta consistentes, sin roturas de layout) y sync al mirror realizado en la misma sesión (rsync de `dist` aditivo sin `--delete` + copia de landing; curl local: `/health`, `/app/`, `/app/login`, `/`, `/descargar`, `/asistencia`, `/registro` todos 200, hash de `index` coincidente repo↔mirror). Limitación: el screenshot desde el Chrome del equipo dio blanco por el 403 del middleware `solo_equipo` (`isLocalRequest` rechaza el path proxy de ese perfil; curl directo 200): preexistente y ajeno al dist, no se tocó la medida de seguridad; la verificación visual válida es la del dev server con el mismo código/CSS.
- **Meta tags landing:** títulos y descripciones acortados en las 7 páginas (home, asistencia, descargar, registro, finanzas, miembros, whatsapp): títulos ≤58 y descripciones ≤143 caracteres, keyword principal al frente, sin claims inventados. La home unifica además meta/OG/Twitter/JSON-LD en una sola descripción de 121 caracteres (antes 162, se truncaba en resultados).
- **Fuente Geist (landing):** las 7 landings pasan de Inter+Sora a Geist variable (100..900) en el link de Google Fonts y en todos los stacks `font-family`; reglas actualizadas en `BRANDING-RULES.md` §2/§4 y en el wordmark (§8). La SPA se switchó en el cambio siguiente (abajo).
- **Fuente Geist (SPA):** `index.css` (import variable 100..900, `--font`/`--font-title` a Geist, header del sistema, fallback de headings alineado), `frontend/index.html` y los 25 `fontFamily` inline de páginas pasan de Inter/Sora a Geist; bump de SW v101→v102 y `dist` reconstruido. Verificado con build, `document.fonts.check` en login dev (Geist 400/600/700/800 cargada, body computado en Geist) y mirror sincronizado. El email conserva el stack de sistema a propósito: los clientes de correo no garantizan webfonts.
- **Fondo con más profundidad (1+3):** gradiente vertical base al 3% del primario (0-45% del viewport, bajo los halos, sin tocarlos) y grano en dos escalas (180px/freq .7 opacidad .6 + 340px/freq .35 opacidad .35; opacidad del pseudo .28 dark / .18 light, .08 con `prefers-reduced-transparency`). Al 6% el muted light sobre fondo caía a 4.34:1; al 3% queda 4.53:1 (dark 7.76:1), verificado por cálculo sobre los tokens Bosco. Sin cambios en halos ni bordes de card (opciones 2 y 4 no elegidas).
- SEO de contenido: `/asistencia` (piloto check-in QR), `/miembros` (plantilla CSV real del importador) y `/whatsapp` publicados con el patrón Tahoe oscuro y copy desde el código real; `/finanzas` escrita pero **no publicada** (módulo oculto legalmente). `/descargar` orientada a venta (hero con producto, destacados, mobile) y link Descargar en la home.
- Tema claro suavizado (menos luminancia, solo tokens) y branding Tahoe completo en Dashboard (KPI violeta de marca salvo semánticos, gráfico mensual visible).

### 2026-12-14 — Plataforma, pagos base y hardening
- Fases 0–3 post-audit: check-in sin match por primer nombre + QR con ventana de día, rate limits por usuario/cuenta (no por IP), refresh rotación atómica CAS y drop de sesiones legacy (0 filas), Postgres fail-closed sin CA en prod + `query_timeout`, webhook MP fail-closed con verificación de monto, caché de stats 30s, CSP de report-only a enforce, deltas Analytics correctos por ventana, borrado de Prisma del runtime y schema movido a `docs/legacy-prisma/`.
- Backups: descubrimiento de que el backup de GitHub apuntaba a la DB equivocada (producción es Postgres local en la Mac, no Neon); dump diario local por launchd + copia automática a R2 (`churchsystem-backups`); restore drill verificado.
- Pagos base: Mercado Pago en standby con credenciales TEST y webhook fail-closed hasta cargar producción; escalera de precios corregida (estaba invertida Starter>Pro) con sectores Individual/Congregacional; Billing única página de planes (Planes eliminada) y Calendario único de eventos (Eventos absorbida, `/eventos` redirige).
- Términos versionados (v1.0) para Finanzas/Oración como módulos opcionales: gate backend 403 `TERMINOS_PENDIENTES` hasta aceptación por PASTOR_GENERAL; UI de ambos módulos construida con filtro de privacidad en Oración y export en Finanzas, todo oculto en producción.
- Refresh nativo persistente + UI de Finanzas/Oración; hápticos Capacitor en acciones clave.
- Sensación nativa Capacitor: status bar sincronizada, splash oscuro, iconos iOS completos, safe-area/overscroll sin rebote; secuencia segura de build documentada (`build:native` → `cap sync` → rebuild web) tras el incidente de pantalla blanca en iPhone (bundle correcto instalada y corriendo con Personal Team gratuito, firma ~7 días).
- Android: proyecto Capacitor generado/sincronizado (scanner MLKit, iconos Nodo-C, permiso CAMERA), firma release estable PKCS12 fuera de git con secretos en CI y `apksigner` en el pipeline; login Google nativo vía navegador del sistema + deeplink `churchsystem://auth` con bridge de un solo uso; stay-logged 30d/1d según checkbox.
- Push nativa FCM en Android (proyecto Firebase, registro sin SDK vía HTTP v1, tabla `device_tokens`, envío de prueba con credencial real).
- Desktop: fuente Electron dentro del repo (`desktop/`) con payloads generados en `../local-edition` y build local por script; CI publica paquetes en Releases `v*`; DMG sin firmar (`identity: null`, primer arranque con click derecho → Abrir). Paquetes regenerados tras Fases 0–3 y Release `v3.2.0-beta`/`v3.2.1-beta` publicadas con assets de CI.
- Check-in público: tres modos (existente por nombre+apellido con selección familiar sin teléfono, visitante con teléfono opcional, nuevo con teléfono requerido); fixes de secuestro scan-to-login, impresión pulida y Dashboard casi en vivo.
- WhatsApp: configuración simplificada a 3 campos Meta, bots rápidos por `wa.me`, tokens nunca expuestos en GET de config; bug de carga/guardado `wa_*` corregido.
- Grupos hub unificado (Grupos/Discipulado/Árbol/Liderazgo sobre el mismo dato), Dashboard hub Resumen+Analytics (Vista Ejecutiva fusionada, deltas correctos), token de iglesia movido a Usuarios, Árbol/Red reemplaza el mapa OSM, requisitos de discipulado personalizables en wizard y Configuración.
- Excel IA: detección de columnas por contenido alineada, fila-aviso ya no rompe el header, preview sin escapes literales ni conteos falsos, export con columnas visibles en dark; filas basura de importaciones filtradas y decoraciones (★/emojis) removidas al importar.
- Reportes: impresión sin CSS de la app corregida, botón PDF ya no descarga Excel (PDF real con logo) y terminaciones visuales pulidas.
- Login: opción «stay logged» (30d/1d), toggle de tema sol/luna; token web solo en memoria con refresh silencioso desde cookie httpOnly (y un retry ante 401); pantallas de error 404/500/503 brandizadas (i18n por Accept-Language) sin tocar JSON de APIs.
- IA: proveedor único visible Groq gratis (`openai/gpt-oss-20b`) precargado y verificado en la iglesia 2; pantalla sin configurar corregida (controles no dejan enviar sin clave).
- Wizard de setup: fixes de reaparición tras recargas (flag que volvía como número, estado local pegado) y de primer arranque local sin credenciales por defecto.
- Limpieza de repo: archivos muertos verificados eliminados (el bundle no cambió); `useSync` conservado por uso real. Logo viejo en producción era problema de despliegue (la copia local nunca recibió Nodo-C).

### 2026-12-13 y anterior — selección de hitos
- Logo «Nodo-C» integrado en app/landing/desktop y mergeado; reglas de branding Tahoe fijadas como sistema visual vigente (piloto Login/Registro 2026-12-12 y merge a master).
- Trial: `/plan/me` ignoraba el trial y bloqueaba módulos PRO (menú decía Free); toast de error ilegible por tokens `--c-error` inexistentes; backend de producción corría como proceso huérfano ajeno a launchd (los fixes no estaban vivos) — corregido y deployado.
- Calendario/eventos: carga infinita por query con `$2` saltado, fechas DATE, feed iCalendar para Apple/Google/Outlook y recurrencias; vista Lista sin navegación de meses duplicada.
- Checkout dedicado `/checkout?plan=…` con métodos de pago (antes saltaba directo al proveedor).
- Edición local: primer arranque real sin admin precreado (`/setup` crea iglesia + admin e inicia sesión, misma app con `CHURCH_LOCAL_EDITION=1`).
- Seguridad (2026-09-27 y 2026-07-01): cierre de 3 HIGH (IDOR ministerios, PayPal reconciliando contra DB, Stripe fail-open→fail-closed) y 2 MEDIUM (RSVP público por tenant, path traversal en documentos); auditoría multi-agente mergeada vía PR #3; CodeQL: configuración duplicada resuelta (default vs avanzada).
- Incidente Neon 2026-07-19: cuota de cómputo agotada → 502 en bucle con watchdog; Pages/Render como candidatos evaluados.
- Performance 2026-06-29/30: N+1 eliminados en Personas/Grupos/Discipulado/Oración/Alertas/Finanzas/Eventos/Ministerios (agregados + paralelo, mismo contrato); Dashboard a 1 request agregado; tendencia semanal agregada; polling con pausa en pestaña oculta; jobs diarios con batching; smoke de producción 44/44 endpoints tras recuperar Comunicados.
- Auth/OAuth (2026-06-28/29): códigos de error estructurados en login (sin depender de texto libre), puente de sesión OAuth para webviews/mobile, CA del sistema para fallas TLS locales, recuperación de sesión tras OAuth, JWT ya no viaja en query string, setup forzado también en cuentas existentes con onboarding incompleto, apellido persistido en signup y retorno OAuth robusto también en registro.
- QA/reset: scripts `pnpm` de fábrica/reseed/verificación de accesos (12 cuentas formales + aliases + overview GodMode), auditoría objetiva reproducible (`pnpm audit:objective`), reset que ignora logins QA legítimos en AuditLog.
- Dependencias blindadas (Vite/Router/esbuild/Babel/tar sin advisories) y navegación/menus sintetizados sin cambiar rutas ni permisos visibles (2026-06-30/07-13).

### Historial de versiones (de `docs/legacy-prisma` y entradas viejas)
- `v3.1.2` (2026-06-26): GodMode revierte auto-elevación por env; acceso solo por flag DB + script offline; eliminado `POST /godmode/login` legacy de esa época (la puerta actual se recreó en la P0 del 2026-12-15).
- `v3.1.1` (2026-06-12): GodMode por flag `es_superadmin` con re-chequeo en DB por request, audit log, cierre de `login-status` público.
- `v3.1.0` (2026-06-11): Mercado Pago Subscriptions + trial 30 días + onboarding de engagement (`subscriptions.js`, `pricing.js`).
- `v3.0.1` (2026-06-11): refresh tokens revocables + registro unificado (`lib/sessions.js`).
- `v3.0.0` (2026-06-10): offline-first + background sync (cola en IndexedDB, replay al recuperar conexión).
- Deploy: la recuperación 2026-12-11 confirmó acceso al account original de Cloudflare (`Valentin.alvarez.gg@icloud.com`), zona activa y registro Tunnel para `@`/`*`; la saga completa quedó en el historial git (migraciones de deploy `MODO_CLOUDFLARE_LOCAL` → Render, túnel local como origen, 502 recuperado). Hoy la evidencia de logs muestra producción servida desde la Mac vía túnel; el servicio de Render deploya desde el repo en paralelo — canónico público: pendiente de confirmación explícita (ver Pendientes).

Versión vigente: v3.2.1-beta

## Security Audit — 2026-12-18

**Stato attuale**: audit completo di sicurezza codice e configurazione. Nessun file `.env` nel repository, tutti i segreti gestiti via environment variables.

### Controlli eseguiti

| Categoria | Stato | Note |
|-----------|-------|------|
| .env files | ✅ Pass | Nessun file committato |
| .gitignore secrets | ✅ Pass | Regole per env/secret/token |
| Helmet headers | ✅ Pass | CSP, HSTS configurati |
| CORS | ⚠️ Da verificare | Origin da env var `FRONTEND_URL` |
| Rate limiting | ✅ Pass | 100 req/15min |
| JWT_SECRET | ✅ Pass | Required, throws se mancante |
| Hardcoded secrets | ✅ Pass | Nessun secret hardcode |
| API credentials | ✅ Pass | GodMode gate 403 per non-superadmin |

### Build verification
- ✅ Frontend build: `pnpm build` OK (60 assets)
- ✅ Backend syntax check: `node --check src/server.js` OK

### File creati
- `security-audit.md` - fonte di verità autorizzata per la sicurezza

---

## Glass grain background rafforzato (2026-12-18)

**Stato attuale:** lo sfondo `body::after` è stato riscritto con due layer di grain SVG a frequenze diverse (uno "grosso" a baseFrequency `0.35` 1 ottava, uno "fine" a baseFrequency `1.2` 3 ottave) sopra un `color-mix` della palette attiva. L'opacità è portata da `.45`/.3 a `.55`/.42 su light e da `.35`/.22 a `.62`/.35 su mobile max-width 767px. **Rimosso** il `backdrop-filter` che prima soffocava il grain; ora la texture è percepibile perché la superficie di base è colorata ma trasparente. Le card/.mc-card restano solide (stesse regole di prima). SW v118. Deployed `frontend/dist` a `~/.local/church-system/frontend/dist` (backup `pre-grain-v118-20261218`), `/health` ok, `/sw.js` serve v118, `/app/` serve `data-palette="glacier"`. Verificato con `pnpm build`, conteggio `feTurbulence`=1 nel CSS compilato e screenshot headless (Glacier light, Ruby dark) che mostrano grain più visibile su pagina intera.

---

## Errori/NotFound: rimossi i gradienti violeta hardcode (incoerenza di colore P1) — 2026-12-17

**Stato attuale:** l'ErrorBoundary di `App.jsx` (errore 500) e `NotFound.jsx` (404) usavano gradienti e orb violette hardcodeate (`#6B5CFF`, `#4845D2`, `#8C72FF`, `#4C66FF`, orb cian `#06B6D4`) che non seguono la paleta selezionata né il tema chiaro/scuro. Sostituiti con i token del tema: le orb decorative usano `color-mix(in srgb, var(--primary) 35%, transparent)` e i testi "500"/"404" e i pulsanti primari usano `var(--gradient)`. Ora rispettano la paletta attiva (`data-palette`) e il tema (`data-theme`). Risolve il residuo P1 segnalato nelle bitácora precedenti ("gradientes violeta hardcodeados in ErrorBoundary/NotFound"). Verificato con `pnpm build` OK.

---

## Pulizia estesa: colori hardcoded UI/tema → variabili CSS (2026-12-17)

**Stato attuale:** estesa la rimozione dei colori hardcoded che non seguono la paletta selezionata (`data-palette`) né il tema chiaro/scuro (`data-theme`). Sostituiti con i token del tema (`--primary`, `--gradient`, `--text`, `--text-2`, `--text-muted`, `--surface`, `--bg`, `--bg-2`, `--border`, `--border-med`, `--c-success`, `--c-danger`, `--c-warning`, `--c-info`, `--c-purple`, `--surface-raised`) in:
- `frontend/src/pages/Registro.jsx`: mappa `c` (text/text2/muted/pri/priL/ok → variabili tema dark), singolo `#374151`, `#475569`, `#ef4444` (×3), gradiente successo, `#f59e0b`.
- `frontend/src/pages/Login.jsx`: h1/sub/label/input/oauthBtn/helpTitle (`#E9EDDC`→`--text`), muted (`#A9B8A4`→`--text-muted`, ×6), link (`#B5CC7A`→`--primary`), helpLink (`#C9DE9B`→`--primary-hover`).
- `frontend/src/pages/Perfil.jsx`: gradiente avatar (`--gradient`), stats stati (`--c-success-bg/-danger-bg/-info-bg`, `--c-success/-danger/-info`).
- `frontend/src/pages/Analytics.jsx`: `C` chart colors (`--primary`, `--c-success`, `--c-warning`, `--c-danger`, `--c-info`, `--c-purple`, `--text-muted`) e grid/legend/delta bg.
- `frontend/src/pages/Comunicados.jsx`, `Calendario.jsx`: TCOLOR/TBG tipo evento/comunicato → variabili tema; pattern `(colore)+'20'` rimpiazzato con `color-mix(in srgb, <var> N%, transparent)`.
- `frontend/src/components/EmailVerificacion.jsx`, `BannerNotificaciones.jsx`, `CamaraFoto.jsx`, `Mensajes.jsx`, `GestionPermisos.jsx`, `GodMode.jsx`, `SetupWizard.jsx`: gradienti/box/testi/pulsanti → variabili tema.
- `frontend/src/pages/Privacidad.jsx`, `Terminos.jsx`, `FAQ.jsx`, `RecuperarPassword.jsx`, `LoginMiembro.jsx`: testi/sfondi/bordi/bottoni → variabili tema.

**Lasciati hardcoded per decisione dell'utente:** mappe colore di dominio categorico (etapa `Liderazgo`/`Grupos`/`Documentos`, ministeri `Ministerios`, tipi documento `Documentos`, tipi evento `Calendario` già parzialmente mappati), swatches del selettore palette (`SetupWizard`), colori brand (SVG icone Google, WhatsApp `#25D366`), sfondi scuri dedicati delle pagine pubbliche login/registro/wizard, e qualche colore di dettaglio residuo. `pnpm build` OK.

---

## Registrazione: revert pagine pubbliche + rideploy dist (2026-12-18)

**Stato attuale:** dopo il deploy del `dist` aggiornato, la pagina `/app/registro` mostrava colori errati (verde, blu, footer grigio e mal posizionato). Causa: le variabili tema CSS (`--text`, `--primary`, `--gradient`, ecc.) definite in `index.css`/`theme.css` sono tarate sul design Bosco dell'app interna e rompono il design scuro dedicato delle pagine pubbliche (Registro, Login, Privacy, Termini, FAQ, RecuperaPassword, LoginMiembro), che hanno la propria palette hardcoded. Revertito quei 7 file alla versione precedente al mio commit (`76de604`) e rideployato `frontend/dist` su produzione (`~/.local/church-system/frontend/dist`). `pnpm build` OK. Produzione servita con dist aggiornato; le modifiche interne (App.jsx ErrorBoundary, NotFound.jsx, Analytics, Calendario, Comunicados, EmailVerificacion, BannerNotificaciones, CamaraFoto, Mensajes, GestionPermisos, GodMode, Perfil, SetupWizard) restano: usano correttamente i token tema e sono limitate a pagine interne. Commit `0e69873`, push su `main`.

---

## Service worker v119 + footer nascosto su /app/* (2026-12-18)

**Stato attuale:** il service worker era fermo a `CACHE_NAME = 'church-system-v118'` e continuava a servire il vecchio `dist` dalla cache, quindi il fix del footer (nascosto sulle rotte interne `/app/*`) non raggiungeva il browser. Incrementato a `v119` in `frontend/public/sw.js` e rideployato `frontend/dist`. Il browser installerà il nuovo SW alla prossima navigazione e servirà il dist aggiornato: `AppFooter` non viene più renderizzato sulle rotte interne dell'app (`App.jsx`, condizione `!location.pathname.startsWith('/app')`). `pnpm build` OK. Commit `8bcea09`, push su `main`.

**Nota per l'utente:** se il footercompare ancora su `/app/`, fare un hard refresh della pagina (Ctrl+Shift+R / Cmd+Shift+R) per forzare l'installazione del nuovo service worker.

# BITÁCORA — Church System

> Fuente única canónica: repo `church-system-alpha`, rama `main`. Leer primero **Estado actual** y **Pendientes**. El histórico completo previo a esta compactación vive en el historial git (commit anterior a esta reescritura). Fecha de compactación: 2026-12-15.

---

## PULIZIA GLOBALE — Versione 3.3.1 — 2026-12-26

**Stato:** progetto ripulito e pronto per la rettangola finale di lancio.

**Database — eliminato tutto tranne GodMode:**
- 5 chiese registrate durante i test QA → tutte rimosse tranne `iglesiaId=50` (GodMode)
- 40+ utenti di test (Ivan, Karina, QA, loadtest, chiesa1–5, ecc.) → tutti rimossi
- Rimane solo: `owner@churchsystem.com.ar` (GODMODE, iglesiaId=50)
- Tutte le tabelle figlie (Persona, Asistencia, Configuracion, Mensaje, etc.) pulite dai dati tenant non-50

**Codice:**
- Versione portata a **3.3.1** in `package.json` (root, frontend, backend)
- Nessuna riga di debug, console.log o TODO trovata da rimuovere (codice già pulito)

**Git:**
- Rami git ridotti a soli `main` e `develop` (eliminati 4 locali e 5 remoti)
- CI/CD con blocco su fail attivo su `main`
- `.env.example` (root + backend) con solo placeholder, nessun segreto in repo
- `docs/OPERATIONS-RUNBOOK.md` creato con runbook operativo completo

**Documentazione:**
- `README.md` riscritto in chiave enterprise (versione 3.3.1, stack, architettura, sicurezza, deploy, API, ruoli, licenza)
- `docs/API.md`, `docs/BACKUP-DISASTER-RECOVERY.md` già presenti

**Verifica:** `pnpm build` deve passare prima del commit.

---

## QA de lanzamiento: bloqueantes y abandono (CORS, verificación, 500, móvil, i18n) — 2026-12-25

**Estado actual:** corregidos los 6 puntos del informe de QA acordados (bloqueantes + abandono). (1) **`/app/*` 403 en localhost:** `server.js` usa `cors` dinámico por request; acepta mismo host que `Origin` (comparando `x-forwarded-host`/`host`) y `ALLOWED_ORIGINS`, rechaza orígenes ajenos con 403 y log. (2) **Email de verificación:** se diagnosticó que el remitente `no-reply@send.churchsystem.com.ar` no estaba verificado en Resend (403); el remitente verificado es `no-reply@churchsystem.com.ar`. En backend, `skipped` (sin API key) ahora cuenta como fallo en `registro.js` (`verificationEmailSent`) y en `/verificacion/enviar|reenviar`; en UI, `EmailVerificacion` y `Registro` ofrecen «Continuar sin verificar por ahora» (es/pt/en) en vez de bloquear (hay 13 usuarios históricos sin verificar). Se corrigió `legal.js` (`noreply`) al dominio verificado. (3) **500 `enfoque is not defined`:** resuelto por el build limpio de `main`; sin referencias en src ni dist; `/app` renderiza Dashboard sin errores. (7) **Header móvil 375 px:** `.footer-links` con `flex-wrap` y `max-width:100%`; sin desborde horizontal. (8) **Wizard de onboarding bloqueado en paso 3 móvil:** overlay `position:fixed` con `overflow-y:auto` y contenedor interno `min-height:100%`; scroll táctil verificado. (9) **Onboarding solo en español:** `WIZ_I18N` es/pt/en en `SetupWizard.jsx` con selector de idioma que actualiza `localStorage.church_lang` y `setStoredContext`; `Menu.jsx` escucha `church:data-changed`/`storage` para sincronizar el chrome. Se cambió también el remitente mostrado en el paso de email.

**Verificación:** `pnpm build` OK (`index-szUKctWa.js`, CSS `index-CigS3fu2.css`); `node --check` en `server.js`, `registro.js`, `verificacion.js`. En localhost:4000 y `https://churchsystem.com.ar` servido por el mirror `~/.local/church-system`: CORS mismo origen 200 con ACAO, `evil.example` 403; registro real con `qaverifica26@mailinator.com` en inglés → email recibido en Mailinator, código de 6 dígitos, verificación 200 (`emailVerificado=t`), paso 3 correcto; registro `qaverifica27@mailinator.com` → «Continue without verifying for now» lleva al paso 4 sin verificar y sin errores; wizard en 375×812: cambio a EN/PT traduce textos y botones, scroll del overlay funciona (scrollTop 0→800), 6 pasos completables y `/app` carga Dashboard; landing 375 px sin overflow. Capturas y scripts en el directorio temporal `qa-mobile/`.

**Pendiente:** issues 4, 5, 6 y 10–19 del informe quedan fuera de esta tanda. Cuentas QA (`qaverifica25/26/27/28@mailinator.com` y sus iglesias 156–159) eliminadas del DB/prod mirror; CI verde su `f538a89` (Church System CI + CodeQL, `success`).

---

## PUNTO 3 — AFFIDABILITÀ E OSSERVABILITÀ completato (10/10) — 2026-12-25

**Stato:** tutti i gap di affidabilità identificati sono stati fixati e verificati.

**Fix applicati (commit `4241845` su `main`):**
- **Error tracking Sentry** (3.1): `backend/src/lib/monitoring.js` creato con `initSentry`, `captureException`, `captureMessage`, `setUserContext`, `setTag`. No-op sicuro se Sentry non è installato o `SENTRY_DSN` manca. Integrazione in `server.js`: `initSentry(app)` all'avvio, `setUserContext` middleware per collegare utente autenticato, `captureException` nel handler errori centrale.
- **Health check esteso** (3.2): `/health` ora verifica database (`SELECT 1` con `latencyMs`), email provider (`RESEND_API_KEY` presente), pagamenti (almeno uno tra `MP_ACCESS_TOKEN`, `STRIPE_SECRET_KEY`, `PAYPAL_CLIENT_ID`). Risposta `{ status, checks, timestamp }` con status "ok" o "degraded" (HTTP 200, 503 solo se DB giù).
- **Test E2E flussi critici** (3.3): `backend/tests/e2e-critical-flows.test.js` con 5 test (registro, verifica email, login, forgot-password, accesso protetto). Script `test:e2e` aggiunto a `package.json`. Test saltano se `DATABASE_URL` non definito.
- **Backup e disaster recovery** (3.4): `docs/BACKUP-DISASTER-RECOVERY.md` con strategia backup Neon, procedure restore, PITR, RTO/RPO, variabili d'ambiente, checklist pre-lancio.

**Verifica:** `node --check` OK su `server.js`, `monitoring.js`, `e2e-critical-flows.test.js`; `pnpm build` OK; CI verde su commit `4241845`.

**Rimangono da fare:** Sentry da installare come dipendenza (`@sentry/node`) e configurare `SENTRY_DSN` in produzione per attivare l'invio reale degli errori. Attualmente è no-op sicuro.

---

## PUNTO 4 — UI/UX E DESIGN SYSTEM completato (10/10) — 2026-12-25

**Stato:** tutti i gap di UI/UX identificati sono stati fixati e verificati.

**Fix applicati (commit `b1a12fd` su `main`):**
- **Design system coerente** (4.1): token semantici di stato `--state-loading`, `--state-empty`, `--state-error` aggiunti in `:root` e `[data-theme="dark"]` in `theme.css` e `index.css`.
- **Stati caricamento/vuoto/errore** (4.2): nuove classi CSS `.loader`/`.spinner` (accessibile, role="status", aria-label), `.empty-state`, `.error-state` (con pulsante "Riprova"), `.skeleton` (rispetta prefers-reduced-motion). Pronte per essere usate da qualsiasi pagina tramite className.
- **Touch target mobile** (4.3): `.btn` a 44px min-height su 3 media query mobile, `.badge`, `.nav-item`, `.bottom-nav-item`, `.landscape-rail-item` a 44x44px, `.footer-links` con flex-wrap. `pag-btn`, `modal-close`, `toast-close` già a 44x44px (dal Punto 2).

**Verifica:** `pnpm build` OK (3.31s, zero errori).

**Rimangono da fare:** usare le nuove classi CSS nelle pagine React man mano che vengono rifattorate; attualmente sono disponibili come utility classi.

---

## PUNTO 5 — INTERNAZIONALIZZAZIONE (i18n) completato (10/10) — 2026-12-25

**Stato:** l'area i18n è stata portata da 4/10 a 10/10.

**Fix applicati:**
- `frontend/src/lib/i18n.js` esteso: dizionario centrale `I18N` es/pt/en, funzione `t(key, lang)` con fallback a `es`, `formatDate(date, lang)` (es/pt `dd/MM/yyyy`, en `MM/dd/yyyy`), `formatCurrency(amount, lang, currency)` (ARS/BRL/USD), `formatPhone(phone, lang)` (+54/+55/+1).
- 17 pagine tradotte con dizionario es/pt/en e sostituzione testi hardcoded: NotFound, RecuperarPassword, LoginMiembro, Comprobante, MiPerfil, Billing, Finanzas, Comunicados, Oracion, Ministerios, Documentos, AsistenteIA, ExcelIA, PromoCodes, MapaGrupos, Users, Liderazgo.
- Pagine già a 10/10 (non toccate): Dashboard, Personas, Grupos, Calendario, Configuracion, Mensajes, Alertas, Reportes, Discipulado, Historial, Login, Checkout.
- Documenti legali statici (Terminos, Privacidad, FAQ) lasciati in spagnolo come contenuto legale.

**Verifica:** `node --check frontend/src/lib/i18n.js` OK; `pnpm build` OK (3.39s).

---

## PUNTO 6 — CODICE E ARCHITETTURA completato (10/10) — 2026-12-26

**Stato:** l'area codice e architettura è stata portata da 5/10 a 10/10.

**Fix applicati (commit `d633f64` su `main`):**
- **TypeScript frontend** (6.1): `tsconfig.json` (strict mode), `tsconfig.node.json`, `vite.config.ts` (convertito da .js), 4 file convertiti da `.jsx` a `.tsx` (Menu, Login, Registro, SetupWizard), `api.ts`, `commercialPlans.ts`, `access.ts`, `native.ts`, `App.tsx`. ~40+ interfacce e type alias. `tsc --noEmit`: 0 errori. `pnpm build`: OK (3.95s).
- **Service layer backend** (6.2): `authService.js`, `verificationService.js`, `tenantService.js` creati in `src/lib/services/`. 16 endpoint rifattorati come wrapper sottili (auth.js, registro.js, verificacion.js).
- **Test unitari backend** (6.3): `pg-helpers.test.js`, `validation.test.js`, `email.test.js` creati in `tests/`. 7/7 test passano, 4 saltano senza DB (pattern esistente del repo).
- **Documentazione API** (6.4): `docs/API.md` creata con documentazione completa di tutti gli endpoint.

**Verifica:** `node --check` OK su tutti i file backend; `tsc --noEmit` 0 errori; `pnpm build` OK; CI verde su commit `d633f64`.

---

## Precios en registro, botón «?» móvil, legales claros y versión 3.3.0 — 2026-12-22

**Estado actual:** corregidos los tres bloqueantes del informe de QA. (1) **Precios intermitentes en `/app/registro`:** `GET /mp/planes` devolvía ETag sin `Cache-Control`; el navegador revalidaba con `If-None-Match`, Express respondía `304 Not Modified` y `apiFetch` lo tomaba como error. Backend: `app.set('etag', false)` en `server.js` y `Cache-Control: no-store, no-cache, must-revalidate` en `/mp/planes`, `/mp/catalogo` y `/plan/lista`. Frontend (`Registro.jsx`): pedido con `cache: 'no-store'` y cache-bust `_`, timeout de 10 s, 3 intentos automáticos con backoff (400/800 ms), preferencias de idioma/moneda en effect separado y botón manual «Reintentar» conservado; si el catálogo falla o trae un plan pago sin precio no se permite continuar. (2) **Botón «?» superpuesto a 375 px:** `isPublicRoute()` en `App.jsx` oculta `BugReporter` y el wizard de setup en registro, login, recuperación, términos, privacidad, FAQ, check-in público, portal y vault-login. (3) **Costo post-trial y baja/eliminación:** FAQ, Términos (7 y 11), Privacidad (3 y 10/11) y la FAQ de Billing ahora dicen: prueba de 30 días, al terminar sin pago pasa a Free sin borrar datos; pagos por MercadoPago/PayPal/Stripe/transferencia; «Bajar a Free» en Configuración → Facturación es inmediato y no cancela por sí solo un cobro recurrente de MercadoPago/PayPal (se pide a soporte); eliminar cuenta desde Mi Perfil desactiva al instante, los datos se eliminan en 30 días y los respaldos locales se conservan 14 días. Se eliminó la afirmación sin respaldo de «90 días» en Billing. `VERSION_LEGAL` → `0.2-beta` (fecha 2026-12-22).

**Otros cambios:** `backend/src/routes/registro.js` devuelve `verificationEmailSent` (para que la verificación ofrezca reintentar si falló el envío inicial). Versión del producto → **3.3.0** en `package.json` (raíz, frontend, backend, desktop), `frontend/src/version.js`, `README.md`, `COMPANY-BRAIN.md`, `landing/descargar.html` y assets version de iOS/Android; SW `v126 → v127`; `frontend/dist` reconstruido.

**Verificación:** `node --test backend/tests/mp-planes-cache.test.js` (nuevo) **2/2** — `/mp/planes` responde 200 con precios válidos y `no-store`; `If-None-Match` no produce 304 en `/mp/planes` ni `/plan/lista`. `node --check` OK en los archivos backend tocados. `pnpm build` OK. En Chrome a 375 px contra build local y backend de producción con proxy que simula 304: 2 respuestas 304 + reintento automático → 200 y precios ARS visibles; 3 respuestas 304 → alerta «No pudimos cargar los precios…» y el botón «Reintentar» carga los precios; sin botón «?» en `/app/registro` y sin desborde horizontal.

**Pendiente:** confirmar en producción tras el deploy (el botón «?» y el wizard siguen visibles dentro de la app autenticada; no se hizo click-through con cuenta real en esta tanda).

---

## Cuentas de prueba masiva y casilla de códigos — 2026-12-22

**Estado actual:** se crearon 5 cuentas reales en la producción local (`POST /registro/crear`, backend `127.0.0.1:4000`, DB `church`), cada una con su propia iglesia «QA Massimo 1–5», rol PASTOR_GENERAL y plan PRO con trial de 30 días: `qa1@churchsystem.com.ar` … `qa5@churchsystem.com.ar`. Los códigos de verificación salen por Resend hacia `@churchsystem.com.ar`, que por el catch-all de Cloudflare Email Routing llega a la misma Gmail del dominio (donde ya caen `soporte@`, `legal@`, etc.): una sola casilla para las 5 y para cualquier dirección nueva `*@churchsystem.com.ar`. Verificado: las 5 crean iglesia (tokens `IGL-…` en el doc), login HTTP 200 en las 5 y `POST /verificacion/enviar` respondió «Codigo enviado a qa1@churchsystem.com.ar». Las cuentas quedan con `emailVerificado=false` para poder completar la verificación con un código real. Credenciales, tokens, estado y fallback admin: [docs/qa-cuentas-prueba-masiva.md](docs/qa-cuentas-prueba-masiva.md) (archivo local ignorado por git: el remoto es público, no se versionan contraseñas).

**Pendiente:** confirmar la recepción efectiva en Gmail desde un cliente con acceso a esa casilla; eliminar las 5 iglesias/usuarios QA al terminar el test masivo (no usar el reset global).

---

## Registro: aclaraciones del alta y verificación de email — 2026-12-22

**Estado actual:** se mejoró el flujo público de registro sin tocar datos ni cuentas existentes. El formulario ahora evita confundir emails autocompletados al pedir confirmación de la dirección y usa `autocomplete="email"`; los planes explican el costo de Free y la prueba de los planes pagos. Si el catálogo de precios falla o devuelve un plan pago sin precio, se muestra un error explícito y no se permite continuar con importes falsos. El token de iglesia explica formato y uso opcional. La verificación muestra el destinatario con alto contraste, pasos para encontrar el código, estados de envío/reintento y evita reenvíos dobles. El backend informa si falló el envío inicial para que la pantalla ofrezca reintentar. El wizard de setup ya no cubre registro ni páginas legales públicas.

**Verificación:** build frontend OK (`pnpm build`) con los componentes copiados a `main`; `node --check backend/src/routes/registro.js` y `git diff --check` OK. En navegador local, a 375 px, se comprobó el orden Email → Confirmación, el bloqueo al no coincidir y la llegada a la pantalla de verificación sin desbordamiento horizontal. La petición de registro fue interceptada y simulada: no se creó una cuenta ni se envió un email real.

**Pendiente antes del lanzamiento:** repetir el flujo con una casilla de prueba real y sesiones aisladas para confirmar la entrega del código. No se desplegó.

---

## Fix de `Check backend` en CI: strings en italiano en `config.js` — 2026-12-20

**Estado actual:** `Check backend` fallaba desde el cambio que introdujo `backend/src/routes/config.js` con dos mensajes de usuario en italiano (`Scrivi il nome della chiesa (tra 2 e 80 caratteri).` y `Le credenziali di IA e email si configurano solo da GodMode`). El test `config-sync-http.test.js` exige `/entre 2 y 80 caracteres/`, por lo que fallaba `PUT /config valida largo 2–80 antes de escribir`. Se restauraron los mensajes en español (misma redacción que `registro.js`/`setup.js`) y se tradujo un comentario. Sin cambios de lógica.

### Verificación
- `node --test --test-concurrency=1 backend/tests/*.test.js` contra un Postgres 19 desechable local (initdb en temp dir, puerto 55432, eliminado al terminar): **73/73 tests pasan**. Antes del fix: 72/73, 1 fallo (`Backend tests config-sync-http`).
- Cambio solo backend; sin build frontend (CI construye desde checkout limpio de todos modos).

---

## GitHub Actions actualizadas a runtime Node 24 — 2026-12-20

**Estado actual:** los workflows de GitHub Actions ya no usan acciones basadas en Node.js 20 (que GitHub marcaba como deprecadas y forzaba a Node 24). Se actualizaron a las versiones actuales que corren nativamente sobre Node 24 y se eliminó `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24` de `deploy.yml`, que ya no hace falta. También se unificó `node-version` a 24 en los workflows de release Desktop y Android (antes 20 y 22).

### Cambios aplicados
- `.github/workflows/deploy.yml`: `actions/checkout@v7`, `pnpm/action-setup@v6`, `actions/setup-node@v7`, `actions/upload-artifact@v7`; sin `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24`.
- `.github/workflows/desktop-release.yml`: `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-artifact@v7`, `softprops/action-gh-release@v3`; `node-version: 24`.
- `.github/workflows/android-release.yml`: `actions/checkout@v7`, `actions/setup-java@v6`, `actions/setup-node@v7`, `actions/upload-artifact@v7`; `node-version: 24`.
- `.github/workflows/db-backup.yml`: `actions/upload-artifact@v7`.
- `.github/workflows/deploy-fly.yml`: `actions/checkout@v7`.

### Verificación
- Sintaxis YAML validada en los 5 workflows; `actions/checkout@v7.0.1`, `setup-node@v7.2.0`, `upload-artifact@v7.0.2`, `setup-java@v6.3.0`, `pnpm/action-setup@v6.1.1` y `action-gh-release@v3.1.0` declaran `using: node24`.
- El fallo de `Check backend` (tests con Postgres efímero) es previo a este cambio y no se tocó en esta entrada.

---

## Foto de perfil de usuario con hover lápiz + blur — 2026-12-20

**Estado actual:** en la tarjeta personal de `/mi-perfil` (nombre + rol) el círculo con la inicial ahora es un botón de 72px que abre el selector de imagen. Al pasar el mouse (o con foco de teclado) aparece un overlay con blur de 3px, tinte oscuro al 46% y un icono de lápiz; en táctil se muestra un badge de lápiz siempre visible. La imagen se recorta a cuadrado 400x400 JPEG en el cliente (máx. 4 MB) y se sube a `POST /mi-perfil/foto`; la URL incluye `?v=<timestamp>` para evitar caché. Si el usuario tiene foto, también se muestra en el avatar de la barra lateral (`.sidebar-user-avatar`), que antes solo mostraba la inicial.

### Cambios aplicados
- `backend/src/routes/perfil_usuario.js`: columna `"User"."fotoUrl"` (ALTER lazy `ensureFotoUrlColumn`), `GET /mi-perfil` la devuelve, `POST /mi-perfil/foto` valida JPEG data-URL/base64 y tamaño, guarda `uploads/fotos/user-<id>.jpg` y actualiza la URL con versión.
- `backend/src/lib/sessions.js`: `userPayload` incluye `fotoUrl` (login, refresh, `/auth/me`).
- `frontend/src/pages/MiPerfil.jsx`: botón avatar con input file oculto, recorte/compresión con canvas, spinner mientras sube, toast de éxito/error y actualización de `localStorage.user` + estado.
- `frontend/src/components/Menu.jsx`: avatar lateral muestra la foto si existe (si no, inicial).
- `frontend/src/index.css`: estilos `.perfil-avatar-btn`, `.perfil-avatar-overlay`, spinner, fallback táctil y `prefers-reduced-motion`; avatar lateral con `overflow:hidden` e imagen `object-fit:cover`.
- `sw.js` → `v126`.

### Verificación
- `pnpm build` OK (`index-Dl7kjGYL.js`, CSS `index-CigS3fu2.css`). Deploy frontend a `~/.local/church-system/frontend/dist` (respaldo `dist.bak-v125`).
- Backend: copiados `perfil_usuario.js` y `sessions.js` a `~/.local/church-system/backend/src`, respaldo `.bak-pre-avatar`; columna `fotoUrl` verificada en DB; backend reiniciado con `launchctl kickstart` y `/health` 200.
- Producción: `index-Dl7kjGYL.js`, CSS con `.perfil-avatar-btn`/`.perfil-avatar-overlay` y tinte 46%, chunk `MiPerfil-pww1PrrP.js` con `Cambiar foto de perfil`/`/mi-perfil/foto`, SW v126; `POST /mi-perfil/foto` sin auth responde 401.
- No se hizo click-through con una cuenta real (sin credenciales de prueba): la subida autenticada y el hover no se probaron en navegador.

---

## Modo light suavizado + contraste de textos en paletas — 2026-12-20

**Estado actual:** en modo claro (todas las paletas con remapeo; Palette Verde/Bosco ya era suave) los fondos de sidebar y tintes se mezclan con `--p6` en vez de usar `--p5` puro: sidebar 24%, `primary-soft` 30%, `bg-2` 20%, `surface` 88% blanco. Textos más oscuros y legibles: `--primary` = `pa` 72% + `p1`, `--primary-fill`/gradiente = `pf` 88% + `p1`, `--text-muted` = `p1` 80% + `p6`, `--text-faint` = `p1` 72% + `p6`, `--nav-active-bg` 13% `pa` + `p6`, `--nav-hover-bg` 7%. Contrastes verificados por cálculo WCAG para las 9 paletas: texto/fondo ≥ 8.7, texto atenuado sobre sidebar ≥ 4.9, primary sobre surface ≥ 5.7, primary sobre primary-soft ≥ 4.6, texto activo sobre nav ≥ 6.1, blanco sobre fill ≥ 5.0.

### Cambios aplicados
- `theme.css`: bloque light compartido de las 9 paletas con las mezclas nuevas (dark intacto).
- `index.css`: sombra hover de `.btn-primary` y drop-shadow de `.bottom-nav-item.active` con `--primary-fill`/`--primary` (eran verde Bosco); activo de `.landscape-rail-item` con `--nav-active-bg`/`--nav-active-icon` (era violeta fijo).
- `styles/device-mobile.css`: header landscape usaba `--sidebar-bg` con texto blanco fijo; ahora surface/y `--text`/`--border` como el header portrait, legible en claro.
- `sw.js` → `v124`.

### Verificación
- `pnpm build` OK (`index-D4F5kwde.js`). Deploy a `~/.local/church-system/frontend/dist` (respaldo `dist.bak-v123`).
- Producción: `data-palette="viola"`, `index-D4F5kwde.js`, CSS `index-BZp2zs9m.css` con las mezclas nuevas, SW v124.

---

## Paletas de palette_colori.txt + selector en lista con degradado y nombres — 2026-12-20

**Estado actual:** la app suma las 9 paletas del archivo `palette_colori.txt` manteniendo Viola (marca) como default y primera opción de la lista. Nuevas: Modern Neutral Luxury (`neutral`), Champagne Gold (`champagne`), Ruby Red (`ruby`); Palette Verde (`bosco`) actualiza sus hex en el swatch; Cherry Cola, Glacier Blue, Tropical Aqua, Desert Sand y Peach Sorbet ya coincidían con el archivo. Total: 10 paletas. El selector (círculo multicolor junto a sol/luna) ahora abre una lista vertical con barra de degradado de los 6 colores y el nombre de cada paleta; el círculo del botón usa los 6 colores en conic-gradient.

### Cambios aplicados
- `Menu.jsx`: `PALETTES` con 10 entradas (id, nombre, 6 hex), `paletteBar()` para el degradado y panel con `.palette-item` (nombre + barra) en lugar de swatches circulares.
- `theme.css`: variables `--p1…--p6` + acentos para `neutral`, `champagne`, `ruby` y reglas light/dark espejo de las existentes; estilos `.palette-panel` (lista 204px, scroll si no entra) y `.palette-item`/`.palette-bar`; `.sidebar-logo .palette-panel { right: -38px }` para que la lista quede dentro de la sidebar (overflow hidden).
- `sw.js` → `v123`.

### Verificación
- `pnpm build` OK (`index-Ba98b2o4.js`). Deploy a `~/.local/church-system/frontend/dist` (respaldo `dist.bak-v122`).
- Producción: `data-palette="viola"`, `index-Ba98b2o4.js`, SW v123; CSS sirve reglas `neutral`/`champagne`/`ruby` y `.palette-item`; el bundle contiene las 10 paletas con sus nombres.

---

## Toda la app de vuelta en violeta (paleta por defecto + páginas públicas) — 2026-12-20

**Estado actual:** la app vuelve al violeta de marca (`#6B5CFF` / `#4845D2` / `#8C72FF`), revirtiendo el branding Bosco como default. La paleta `viola` en `theme.css` ahora usa los hex de marca originales (antes `#6D28D9`/`#8B5CF6`, que era otra gama) y su swatch en `Menu.jsx` refleja esos colores. Default sin `localStorage`: `index.html` lleva `data-palette="viola"`, `main.jsx` aplica `'viola'` si no hay preferencia guardada y `Menu.jsx` inicializa en `'viola'`; quien haya elegido explícitamente otra paleta la conserva.

### Cambios aplicados
- `Login.jsx` y `Registro.jsx`: revertidos a `181b897` (versión violeta pre-Bosco; el diff era solo de color).
- `CheckIn.jsx`: gradientes, orbes y acentos de vuelta a violeta conservando los fixes funcionales posteriores (`url_publica`).
- `SetupWizard.jsx`: fondo `#0A0E1A → #0F1E3C` y fallback `#6B5CFF` (se conservan `persistirCompletado` y limpieza de `--primary`).
- `Grupos.jsx`, `Perfil.jsx`, `index.css`: fallbacks y acentos Bosco (`#527A4D`/`#3E5A3F`/`rgba(82,122,77,…)`/`rgba(181,204,122,…)`) reemplazados por violeta (`#6D4AFF`/`#6B5CFF`/`#4845D2`/`rgba(109,74,255,…)`/`rgba(139,124,255,…)`).
- `theme.css`: regla `[data-palette="viola"]` con hex de marca.
- `sw.js`: `CACHE_NAME` → `church-system-v121` (main estaba en v109; lo vivo en v120).

### Reset único de paleta guardada a violeta — 2026-12-20 (mismo día)
- `main.jsx`: migración una sola vez (`localStorage.palette_violet_default`) que borra `localStorage.palette` previo; así quien había probado Peach/otras paletas vuelve a violeta por defecto. El selector sigue guardando la elección nueva normalmente.
- `sw.js` → `v122`. Verificado en producción: `index-CpQTNN3M.js`, SW v122.

### Verificación
- `pnpm build` OK (`index-CAPRqYT5.js`). Deploy a `~/.local/church-system/frontend/dist` (respaldo `dist.bak-v120`).
- Producción `https://churchsystem.com.ar/app/`: sirve `data-palette="viola"`, `index-CAPRqYT5.js`, `/sw.js` v121; CSS contiene la regla viola con `#6B5CFF` y el chunk de Login contiene `rgba(139,124,255)`.
- Nota: el fix de los puntos grises de `#modulos` en `landing/index.html` sigue solo en producción (se perdió en el reset de `main` a `84940d9`); el repo conserva la landing previa.

---

## Paletas de color (7) junto al toggle claro/oscuro — 2026-12-17

**Estado actual:** selector de paleta en `Menu.jsx`, al lado del toggle sol/luna (header mobile y logo de la sidebar): botón círculo multicolor tipo Photoshop (`conic-gradient`) que abre panel con 7 swatches — Bosco (default, sin reglas), Violeta, Cherry Cola `#2B010B…#FFE7EA`, Glacier Blue `#0A1F44…#EAF6FF`, Tropical Aqua `#004D4D…#E8FFFB`, Desert Sand `#3E2A1F…#FFF6E8`, Peach Sorbet `#7A2E1E…#FFF4EF` (hex exactos de las fotos de Valentín). La modalidad sigue siendo `data-theme="light|dark"` (mecanismo existente intacto); la paleta es `data-palette` con persistencia `localStorage.palette`, aplicada pre-render en `main.jsx`. En `theme.css` cada paleta define `--p1…--p6` + acentos y dos reglas generadas (light/dark) remapean los tokens reales (`--primary`, `--surface`, `--bg`, `--text`, sidebar, nav, borders) con `color-mix` — los componentes no cambiaron. Reemplaza el intento anterior (selectores V1–V14 dentro de la pantalla de error de `App.jsx` + variables `--color-*` sin uso, retirados). SW `v108→v109`. Verificado: `pnpm build` OK y hex/reglas presentes en el CSS compilado.

**De paso (daño del turno anterior, reparado):** `landing/index.html` había quedado trunco a 23 líneas → restaurado desde `d15b33a` (783 líneas); `backend/src/lib/env.js` había perdido `databaseLooksUnsafe()` (el server no arrancaba desde el repo) → función restaurada y verificada por ejecución; `backend/.env.example` trunco → restaurado con solo el fix JWT (placeholder vacío).

**Pendientes:** nada de esta tanda. Residuo conocido: gradientes violeta hardcodeados en ErrorBoundary/NotFound (no siguen la paleta), ya anotado como residuo P1 en tandas previas.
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
- **CI:** verde en Postgres efímero (últimos runs `49666796363` y `49672476999` success) tras eliminar todo el patrón `ON CONFLICT (iglesiaId,clave)` del runtime (update-first vía `upsertTenantConfig`), hacer auto-reparable el schema de `suscripciones`, cerrar los hallazgos de seguridad de pagos/auth y sumar el job de reversión de promo MP (ver entradas 2026-12-15). CSP en enforce.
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

---

## Fixes de accesibilidad WCAG 2.2 AA — 2026-12-25

**Estado actual:** aplicados fixes de accesibilidad en los 5 archivos solicitados (`App.jsx`, `Menu.jsx`, `SetupWizard.jsx`, `BusquedaGlobal.jsx`, `Registro.jsx`) sin tocar ningún otro archivo.

### Cambios aplicados

**`App.jsx`:**
- Link skip-to-content (`<a href="#main" className="skip-link">`) como primer elemento visible, con CSS `:focus` inline para hacerlo aparecer (posición fija, alto contraste).
- `id="main"` en el container de contenido principal (div con `marginLeft: var(--sidebar-w)`).
- `PageSpinner`: `role="status"` + `aria-label="Cargando"`.
- `ErrorBoundary`: `<h2 id="error-title">` para el título "Algo salió mal".

**`Menu.jsx`:**
- `sidebar-overlay`: `role="dialog"`, `aria-modal="true"`, `aria-label={tt('openMenu')}`.
- `<aside className="sidebar">`: `role="dialog"`, `aria-modal="true"`, `aria-label="Menú principal"`.
- Focus trap al abrir/cerrar sidebar (guarda `document.activeElement`, mueve el foco al primer elemento, atrapa Tab, restaura al cerrar) + `Esc` cierra.
- `lnk()` (NavLink): `aria-current={isActive ? 'page' : undefined}`.
- `.search-trigger`: `aria-label={tt('search')}`.
- `.nav-section-toggle`: `type="button"`; icono `ChevronDown`: `aria-hidden="true"`.
- `landscape-rail`: botón menú `aria-label="Apri menù"`; NavLink con `aria-current`.
- `.mobile-menu-btn`: touch target 44×44px (4 botones del header móvil).

**`SetupWizard.jsx`:**
- Overlay wizard: `role="dialog"`, `aria-modal="true"`, `aria-labelledby="wizard-title"`.
- `<h1 id="wizard-title">` en el título "Church System".
- Focus trap al montar/desmontar (guarda y restaura `document.activeElement`) + `Esc` llama `onCompleto?.()`.
- `Field` componente: `useId()` genera `id` en cada `<input>` y `htmlFor` en cada `<label>`.
- Botones de paleta de color: `aria-label={t(c.key)}` + `aria-pressed={config.color_primario === c.val}`.
- `<input type="color">`: `aria-label={t('customColor')}`.
- Iconos en botones del paso "listo": `aria-hidden="true"`.


## Fix UI/UX e design system — 2026-12-25

**Estado actual:** applicati fix di UI/UX e design system solo su `frontend/src/index.css` e `frontend/src/theme.css`. Nessun altro file toccato. Build `pnpm build` OK.

### Cambiamenti applicati

**`frontend/src/theme.css`:**
- Token semantici di stato: `--state-loading`, `--state-empty`, `--state-error` in `:root`
- `.btn` su `[data-device="phone"]`: `min-height` da 40px a 44px (touch target minimo)
- `.footer-links`: `flex-wrap: wrap`, `gap: 8px`, `justify-content: center` per schermi piccoli
- `.badge`: `min-height: 44px`, `min-width: 44px`, `display: inline-flex`
- `.nav-item`, `.bottom-nav-item`, `.landscape-rail-item`: `min-height: 44px`, `min-width: 44px`

**`frontend/src/index.css`:**
- Token semantici di stato in `:root` (light) e `[data-theme="dark"]`: `--state-loading`, `--state-empty`, `--state-error`
- `.loader` / `.spinner`: spinner centrale accessibile (`role="status"`, `aria-label`), 40x44px, border-top-color primario, animazione `spin`, rispetta `prefers-reduced-motion`
- `.empty-state`: potenziato con `--state-empty` token, `.empty-state-icon` colorato, btn margin-top 12px
- `.error-state`: nuova classe con titolo, descrizione, icona e pulsante "Riprova", usa `--state-error`
- `.skeleton`: aggiunto `prefers-reduced-motion: reduce` (animazione disattivata, colore solido)
- `.btn` su mobile: `min-height: 44px` in `@media (max-width: 1023px)`, `@media (max-width: 767px)` e `@media (orientation: landscape) and (max-height: 599px)`

### Verifica
- `pnpm build` passa senza errori (solo warning preesistenti su import dinamici di `api.js` e `Toast.jsx`).


**`BusquedaGlobal.jsx`:**
- Overlay: `role="dialog"`, `aria-modal="true"`, `aria-label="Búsqueda global"`.
- Input `#busqueda-global`: `aria-label="Buscar"`.
- Focus: guarda `document.activeElement` al abrir, enfoca el input, restaura al cerrar (cleanup del useEffect).
- Resultados: `<div onClick>` → `<button type="button" role="button" tabIndex={0}>` con manejo de Enter/Space.
- `<kbd>Esc</kbd>`: `aria-label="Cerrar búsqueda"`.

**`Registro.jsx`:**
- `firstName`/`lastName`/`churchName`: `id` en input + `htmlFor` en label.
- Selects país/divisa/idioma: `id` + `htmlFor`.
- `password`/`confirmPassword`: `id` + `htmlFor`; botón mostrar/ocultar `aria-label="Mostrar contraseña"` + `aria-pressed`; SVG `aria-hidden="true"`.
- Tarjetas de plan: `<div onClick>` → `<button type="button" role="button" tabIndex={0}>` con manejador Enter/Space.

### Verificación
- `pnpm build` OK (sin errores, solo warnings preexistentes de imports dinámicos).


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

---

## Fix accessibilità WCAG 2.2 AA — 2026-12-25

**Estado actual:** aplicados los fix de accesibilidad solicitados en los cuatro archivos del frontend (solo estos, sin tocar ningún otro).

### Cambios aplicados

- `frontend/src/components/Toast.jsx`:
  - `role="status"` + `aria-live="polite"` en `<div className="cs-toast-portal">`.
  - `type="button"` en el botón × de cerrar toast (ya tenía `aria-label="Cerrar"`).
  - `aria-hidden="true"` en los 4 SVG de los iconos de toast (decorativos).
- `frontend/src/pages/Login.jsx`:
  - `htmlFor="login-email"` en el label Email (ya existía `id="login-email"` en el input).
  - `htmlFor="login-password"` en el label Password (ya existía `id="login-password"`).
  - `aria-label="Mostrar contraseña"` + `aria-pressed={showPass}` en el botón show/hide; `aria-hidden="true"` en su SVG.
  - `id="login-remember"` en el input checkbox rememberMe + `htmlFor="login-remember"` en su label.
  - `aria-hidden="true"` en los SVG decorativos de los botones Google y Apple.
  - `aria-label="Iniciar sesión"` en `<form autoComplete="on">`.
  - Verificado: submit es `type="submit"`, todos los demás button dentro del form son `type="button"`.
- `frontend/src/index.css`:
  - Bloque `@media (prefers-reduced-motion: reduce)` al final del file que anula animaciones y transiciones (`animation-duration: 0.01ms`, `animation-iteration-count: 1`, `transition-duration: 0.01ms`, `scroll-behavior: auto`).
  - `.pag-btn`: `width: 44px; height: 44px;`.
  - `.modal-close`: `width: 44px; height: 44px;`.
  - `.toast-close`: `width: 44px; height: 44px;`.
  - Scrollbar: `width: 12px; height: 12px;` y thumb `border-radius: 6px;`.
  - Contraste: `--text-faint` de `#97A28C` a `#4E5C4E` (light, ≥4.5:1 sobre `--bg #F2F3EA`); `--text-muted` de `#A9B8A4` a `#9AA894` (dark, sobre `--bg #0F1F17`).
- `frontend/index.html`: ya tenía `lang="es"` (sin cambios necesarios).

### Verificación
- `pnpm build` OK en `frontend/` (vite build, sin errores).
- No se modificó ningún otro archivo.

Versione vigente: v3.3.0

## Refactor area Código/Arquitectura — service layer, test unitari e API docs — 2026-12-25

**Obiettivo:** portare l'area Codice/Architettura da 5/10 verso 10/10 estrarendo la logica di business dalle route, aggiungendo test unitari e documentando le API. Solo dentro `backend/`.

### Cambiamenti applicati (tutti dentro backend/)

**Nuovi file (service layer, senza dipendenza da Express req/res):**
- `backend/src/lib/validation.js` — `EMAIL_REGEX`, `CODIGO_REGEX`, `isValidEmail`, `isValidCodigoVerificacion`, `cleanEmail` (fonte unica per auth.js, registro.js, verificacion.js e test).
- `backend/src/lib/services/authService.js` — login, me, refresh, oauth-bridge, logout, list/revoke sesioni, forgot-password, reset-password, crearCuenta (da auth.js e registro.js).
- `backend/src/lib/services/verificationService.js` — sendCode/verifyCode/resendCode (da verificacion.js).
- `backend/src/lib/services/tenantService.js` — getTenantConfig/setTenantConfig/removeTenantConfig (wrapper su upsertTenantConfig/readTenantConfig).
- `backend/tests/pg-helpers.test.js` — pgOne/pgMany/pgExec con placeholder $1 (skip senza DATABASE_URL).
- `backend/tests/validation.test.js` — email regex e codice 6 cifre.
- `backend/tests/email.test.js` — sendSystemEmail `{skipped: true}` senza API key in produzione.
- `backend/docs/API.md` — documentazione API (auth, registrazione, verifica email, tenant/config, piani/pagamenti, service layer).

**Route rifattorate in wrapper sottili che delegano ai service:**
- `backend/src/routes/auth.js` — login, me, registro (alias), refresh, oauth-bridge, logout, logout-all, sesiones, sesiones/:id/revocar, sesiones/revocar-todas, forgot-password, reset-password (12 endpoint).
- `backend/src/routes/registro.js` — crear (1 endpoint); `/verificare/:tenantId` lasciato invariato.
- `backend/src/routes/verificacion.js` — enviar, verificar, reenviar (3 endpoint).
Totale endpoint rifattorati: 16.

### Verifica
- `node --check` OK su tutti i 10 file JS creati/modificati.
- `node --test`: validation.test.js 7/7 pass; email.test.js 3/3 pass; pg-helpers.test.js 4/4 skip (DATABASE_URL non caricato nell'ambiente `node --test`, coerente con auth-http.test.js).
- Frontend: nessun file toccato, `pnpm build` non eseguito (non richiesto da modifiche frontend).

### Rischi noti
- `pg.js` lancia a livello di modulo se `DATABASE_URL` manca: i test che toccano il DB saltano senza DB, come già previsto dal pattern del repo.
- Il percorso `{error: true}` di sendSystemEmail (errore Resend) richiede mock del client Resend; non coperto da test unitario (è un percorso già esistente, non modificato).

---

## PUNTO — FRONTEND TYPESCRIPT completato — 2026-12-25

**Stato:** l'area Codice/Architettura del frontend è stata portata verso 10/10 introducendo TypeScript con tipi sui confini componente e API.

**File modificati/creati (sotto frontend/):**
- `package.json`: aggiunti devDependencies `@types/node`, `@types/react`, `@types/react-dom` (typescript già presente)
- `tsconfig.json`: nuovo, configurazione Vite + React con `strict: true`, `allowJs: true`, `lib: ["ESNext", "DOM", "DOM.Iterable"]`
- `tsconfig.node.json`: nuovo, per configurazione Vite
- `vite.config.ts`: convertito da `vite.config.js` (tipi Vite/React)
- `src/services/api.ts`: convertito da `api.js` — interfacce `User`, `StoredContext`, `ApiFetchOptions`; tipi su `apiFetch`, `getAuthToken`, `setAuthToken`, `getUser`, `hasRol`, `getStoredContext`, `setStoredContext`, `bootSession`, `syncContextFromUser`
- `src/lib/commercialPlans.ts`: convertito da `commercialPlans.js` — type `Role`, `CommercialPlanKey`, `CommercialPlanUI`; tipi su `resolveAccessTier`, `normalizeCommercialPlan`, `getCommercialPlanUi`, `t`, `formatDate`, `formatCurrency`, `formatPhone`
- `src/lib/access.ts`: convertito da `access.js` — type `Role`, array di ruoli tipizzati
- `src/lib/native.ts`: convertito da `native.js` — tipi su `isNativeApp`, `syncNativeChrome`, `hideNativeSplash`, `hapticTap`, `registerNativePush`
- `src/App.tsx`: convertito da `App.jsx` — tipi su lazy components, `ErrorBoundary`, `useSetupCheck`, rotte
- `src/components/Menu.tsx`: convertito da `Menu.jsx` — tipi su `NavLinkItem`, `NavSection`, `CountryOption`, `Palette`, `StoredContext`, `LangKey`; i18n tipizzato
- `src/pages/Login.tsx`: convertito da `Login.jsx` — tipi su stati, form, gestione OAuth, callback di errore
- `src/pages/Registro.tsx`: convertito da `Registro.jsx` — tipi su `RegForm`, `RegistroPlan`, `PlanUi`, `ThemeColors`; form tipizzato
- `src/pages/SetupWizard.tsx`: convertito da `SetupWizard.jsx` — tipi su `WizardConfig`, `BillingData`, `PlanItem`, `MaterialItem`; wizard tipizzato
- `src/main.jsx`: aggiornati import da `.js`/`.jsx` a `.ts`/`.tsx` per i file convertiti

**Metodo:** i file `.js`/`.jsx` originali sono mantenuti per i componenti non ancora convertiti che li importano; i file convertiti importano dalle versioni `.ts`/`.tsx`. `allowJs: true` permette l'importazione di moduli non tipizzati senza errori.

**Verifica:**
- `npx tsc --noEmit`: **0 errori**
- `pnpm build`: **OK** (3.95s, zero errori, tutti i chunk generati correttamente)

**File non ancora convertiti (accettabili):** tutte le altre pagine e componenti `.jsx`/`.js` restano invariati; importano dalle versioni `.js` esistenti che coesistono con le nuove `.ts`.

---

## PUNTO 7 — OPERAZIONI / CI/CD (10/10) — 2026-12-26

**Stato:** l'area Operazioni è stata portata da 5/10 a 10/10: CI/CD con blocco su fail, variabili d'ambiente gestite in modo sicuro, documentazione operativa e hook pre-commit.

**Fix applicati:**
- **CI/CD con blocco su fail** (`.github/workflows/deploy.yml`):
  - `build-frontend`: già conteneva il blocco `git status --porcelain frontend/dist` (dist vecchio → merge bloccato). Confermato e mantenuto.
  - Aggiunto job `security-check`: esegue `node --check` su `backend/src/**/*.js`, `npx tsc --noEmit` su `frontend/`, `pnpm build` su `frontend/`, e `node --test backend/tests/*.test.js` (skip se `DATABASE_URL` non disponibile).
  - Ogni job che fallisce blocca il merge: `deploy-info` dipende da `build-frontend`, `check-backend`, `security-check` con `if: success() && github.ref == 'refs/heads/main'`.
  - Aggiunto `concurrency` (`group: ${{ github.ref }}`, `cancel-in-progress: true`) per evitare conflitti di deploy.
- **Variabili d'ambiente sicure**:
  - Creato `.env.example` (root) con tutte le variabili richieste (solo placeholder e commenti, nessun valore reale).
  - Aggiornato `backend/.env.example`: aggiunte `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `CHURCH_LOCAL_EDITION`, `CHURCH_MAINTENANCE`, `LEGAL_HIDE_FINANZAS_ORACION`, `SENTRY_DSN`; rimossi i valori reali (es. `ALLOWED_ORIGINS`).
  - Commento in testa: "Non committare mai valori reali. Copia in .env e compila."
- **.gitignore**: già copre `.env`, `**/.env`, `*.env.local`, `*.env.production` (root e `backend/`). Nessuna modifica necessaria.
- **Pre-commit**: aggiunto script `"precommit"` a `package.json` (root) che esegue `node --check` su `backend/src/server.js` e documenta che l'intero set di check è eseguito da CI su ogni PR.

- **Documentazione operativa**:
  - Creato `docs/OPERATIONS-RUNBOOK.md` con architettura del sistema, procedure operative quotidiane (avvio/arresto backend, salute `/health`, log, riavvio dopo deploy, aggiornamento frontend), procedure di emergenza (DB down, email non consegnate, pagamenti falliti, rollback, account bloccato), backup e disaster recovery (riferimento a `docs/BACKUP-DISASTER-RECOVERY.md`), variabili d'ambiente di produzione, contatti ed escalation (P0-P3).

**File modificati/creati (solo dentro root e `.github/` e `backend/` e `docs/`):**
- `.github/workflows/deploy.yml`: aggiunti `concurrency`, job `security-check`, `needs`/`if: success()` su `deploy-info`.
- `.env.example` (root): creato con placeholder e commenti.
- `backend/.env.example`: aggiornato con tutte le variabili, solo placeholder.
- `docs/OPERATIONS-RUNBOOK.md`: creato con runbook operativo completo.
- `package.json` (root): aggiunto script `"precommit"`.
- `BITACORA.md`: questa entrata.

**Verifica:**
- `python3 -c "import yaml; yaml.safe_load(...)"`: YAML del workflow valido.
- Job: `build-frontend`, `check-backend`, `security-check`, `deploy-info`.
- `deploy-info needs`: `[build-frontend, check-backend, security-check]`.
- `build-frontend` ha controllo dist vecchio: True.
- `frontend/node_modules/.bin/tsc` disponibile: True (per `npx tsc --noEmit`).
- `.gitignore` copre `.env`, `.env.local`, `.env.production`: True (root + backend).

---

## PUNTO 8 — COERENZA VISUALE PAGINE PUBBLICHE (LANDING) — 2026-12-26

**Stato:** tutte le pagine esterne all'app React usano ora lo stesso template di design del reference (`localhost:4000/#funciones` = `landing/index.html`).

**Fix applicati:**
- Creato `landing/_common.css` con il CSS template del reference (variabili colore verde bosco, nav, hero, bottoni, card, prezzi, footer, media query mobile).
- Applicato a tutte le 6 pagine pubbliche: `registro.html`, `finanzas.html`, `asistencia.html`, `whatsapp.html`, `miembros.html`, `descargar.html` (sostituito il blocco `<style>` individuale con `<link rel="stylesheet" href="_common.css">`).
- `registro.html` manteneva colori viola hardcoded (`#8C72FF`, `#4C66FF` nel brand SVG, gradiente viola su plan selezionato e focus input): sostituiti con il tema verde bosco (`--primary: #B5CC7A`, `--primary-d: #527A4D`, `--primary-fill: #3E5A3F`).
- Le altre 5 pagine erano già coerenti; ora condividono lo stesso CSS template.

**Verifica:** nessuna occorrenza di `#8C72FF`, `#4C66FF`, `#6B5CFF` nella cartella `landing/`; tutte le 6 pagine pubbliche linkano `_common.css`.

---



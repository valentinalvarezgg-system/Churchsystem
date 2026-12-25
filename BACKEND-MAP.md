# BACKEND-MAP.md — Church System (church-system-alpha/backend/src)

Generato da Code Explorer. Mappa completa del backend per implementare rate limiting, CSP e validazione input.

---

## 1. Entry Point e Middleware Globali

### Entry point
- File: backend/src/server.js
- Porte: process.env.PORT || 4000
- Trust proxy: app.set(trust proxy, 1) (linea 137) — necessario per IP reali dietro Cloudflare Tunnel e per rate-limit per IP.

### Middleware applicati a TUTTE le richieste (ordine in server.js)

| # | Middleware | File | Riga | Note |
|---|-----------|------|------|------|
| 1 | express.json() + express.urlencoded() | server.js | 197-203 | Body limit 10MB JSON, 1MB urlencoded. req.rawBody popolato per webhook Stripe. |
| 2 | sanitizeBody | middlewares/security.js | 24-32 | Rimuove null byte, <script>...</script>, javascript:, caratteri di controllo da req.body e req.query. Validazione input globale di base. |
| 3 | securityLogger | middlewares/security.js | 34-49 | Logga eventi 401/403/429 con IP. |
| 4 | httpLogger | lib/logger.js | — | Pino HTTP logger. |
| 5 | helmet con CSP | server.js | 153-171 | CSP Fase 2 (enforce, reportUri /csp-report). unsafe-inline su script/style. |
| 6 | cors (dinamico) | server.js | 181-194 | Origini da CORS_ORIGINS, ALLOWED_ORIGINS + hardcode. credentials: true. |
| 7 | Patch async errori Express 4 | server.js | 83-103 | _Layer.prototype.handle_request cattura promise reject e le passa a next(). |

### Rate limiting già esistente (globale)

| Path | Middleware | File | Riga | Limite | Chiave |
|------|-----------|------|------|--------|--------|
| /auth/login | express-rate-limit | server.js | 252-258 | 10 req / 60 min | req.body.email (lowercased) o IP |
| /ia | express-rate-limit | server.js | 259 | 20 req / 60 sec | hash Authorization o IP |
| /godmode | express-rate-limit | server.js | 260 | 30 req / 60 sec | hash Authorization o IP |
| /godmode/login | express-rate-limit | routes/godmode.js | 76-81 | 5 req / 60 min | email o IP |

Nota: non esiste rate limiting globale per IP. Le note in server.js (linea 245-251) spiegano che una chiesa intera condivide una IP Wi-Fi, quindi i limiti sono per utente (hash token) o per account tentato (login).
Nessun middleware di validazione input schema-based (es. Joi/Zod) è presente. La validazione è fatta a mano dentro ogni handler.

---

## 2. Elenco Tutte le Route

Per ogni route: Metodo, Path completo (incluse il mount prefix da server.js), Middleware, Controller/file.

### Mount /auth → routes/auth.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| POST | /auth/login | rate-limit (10/60min per email) | auth.js:110 |
| GET | /auth/me | — (verifica Bearer JWT a mano) | auth.js:178 |
| POST | /auth/registro (deprecato, alias) | — | auth.js:195 → registro.js:crearCuentaHandler |
| POST | /auth/refresh | — (legge cookie church_refresh) | auth.js:207 |
| POST | /auth/oauth-bridge | — (legge cookie church_oauth_bridge) | auth.js:236 |
| POST | /auth/logout | — (legge cookie church_refresh) | auth.js:261 |
| POST | /auth/logout-all | — (verifica Bearer JWT) | auth.js:269 |
| GET | /auth/sesiones | — (verifica Bearer JWT) | auth.js:283 |
| POST | /auth/sesiones/:id/revocar | — (verifica Bearer JWT) | auth.js:298 |
| POST | /auth/sesiones/revocar-tutte | — (verifica Bearer JWT) | auth.js:314 |
| POST | /auth/forgot-password | — | auth.js:328 |
| POST | /auth/reset-password | — | auth.js:371 |

### Mount /registro → routes/registro.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| POST | /registro/creare | — | registro.js:60 (crearCuentaHandler) |
| GET | /registro/verificare/:tenantId | — | registro.js:273 |

### Mount /sesiones → routes/sesiones.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| POST | /sesiones/touch | requireAuth | sesiones.js:59 |
| GET | /sesiones/ | requireAuth | sesiones.js:95 |
| DELETE | /sesiones/:id | requireAuth | sesiones.js:112 |
| DELETE | /sesiones/ | requireAuth | sesiones.js:132 |

### Mount /oauth → routes/oauth.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| GET | /oauth/google | — | oauth.js:267 |
| GET | /oauth/google/drive | — | oauth.js:293 |
| GET | /oauth/google/drive/callback | — | oauth.js:298 |
| GET | /oauth/google/callback | — | oauth.js:333 |
| POST | /oauth/app-exchange | — | oauth.js:431 (duplicato linea 447) |
| GET | /oauth/apple | — | oauth.js:476 |
| POST | /oauth/apple/callback | — | oauth.js:496 |

### Mount /users → routes/users.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| GET | /users/ | requireAuth, requireRol(PASTOR_GENERAL) | users.js:26 |
| POST | /users/ | requireAuth, requireRol(PASTOR_GENERAL) | users.js:35 |
| PUT | /users/:id | requireAuth, requireRol(PASTOR_GENERAL) | users.js:77 |
| DELETE | /users/:id | requireAuth, requireRol(PASTOR_GENERAL) | users.js:119 |

### Mount /config → routes/config.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| POST | /config/google-drive/connect-url | requireAuth, requireRol(PASTOR_GENERAL) | config.js:191 |
| GET | /config/ | requireAuth | config.js:206 |
| GET | /config/email-diagnostici | requireAuth, requireRol(PASTOR_GENERAL) | config.js:242 |
| GET | /config/commercial-diagnostici | requireAuth, requireRol(PASTOR_GENERAL) | config.js:247 |
| GET | /config/launch-readiness | requireAuth, requireRol(PASTOR_GENERAL) | config.js:252 |
| POST | /config/email-test | requireAuth, requireRol(PASTOR_GENERAL) | config.js:257 |
| POST | /config/contact-mail-smoke | requireAuth, requireRol(PASTOR_GENERAL) | config.js:278 |
| PUT | /config/ | requireAuth, requireRol(PASTOR_GENERAL) | config.js:293 |

### Mount /iglesia → routes/iglesia.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| GET | /iglesia/token | requireAuth | iglesia.js:22 |
| POST | /iglesia/token/regenerare | requireAuth | iglesia.js:52 |
| POST | /iglesia/unirsi | requireAuth | iglesia.js:72 |
| POST | /iglesia/validare-token | — (pubblico) | iglesia.js:122 |

### Mount /setup → routes/setup.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| GET | /api/setup/stato | — (pubblico) | setup.js:50 |
| POST | /api/setup/ | — (pubblico, solo prima volta / local edition) | setup.js:61 |

### Mount /plan → routes/plan.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| GET | /plan/me | requireAuth | plan.js:10 |
| GET | /plan/lista | — (pubblico) | plan.js:68 |

### Mount /checkin → routes/checkin.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| GET | /checkin/token/:cultoId | requireAuth | checkin.js:32 |
| GET | /checkin/info/:cultoId/:tok | — (pubblico, token QR) | checkin.js:59 |
| GET | /checkin/buscare/:cultoId/:tok | — (pubblico, token QR) | checkin.js:79 |
| GET | /checkin/familiares/:cultoId/:tok | — (pubblico, token QR) | checkin.js:116 |
| POST | /checkin/registrare/:cultoId/:tok | — (pubblico, token QR) | checkin.js:149 |
| GET | /checkin/descriptori | requireAuth | checkin.js:270 |

### Mount /finanzas → routes/finanzas.js (con blockLegalModule in produzione)

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| GET | /finanzas/ | requireAuth, requireTerminos(finanzas) | finanzas.js:13 |
| GET | /finanzas/resumen-mensile | requireAuth, requireTerminos(finanzas) | finanzas.js:78 |
| POST | /finanzas/ | requireAuth, requireTerminos(finanzas) | finanzas.js:95 |
| PUT | /finanzas/:id | requireAuth, requireTerminos(finanzas) | finanzas.js:122 |
| DELETE | /finanzas/:id | requireAuth, requireTerminos(finanzas), requireRol(PASTOR_GENERAL) | finanzas.js:141 |
| GET | /finanzas/exportare | requireAuth, requireTerminos(finanzas) | finanzas.js:151 |

### Mount /stripe → routes/stripe.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| POST | /stripe/creare-sessione | requireAuth, requireRol(PASTOR_GENERAL) | stripe.js:47 |
| POST | /stripe/webhook | — (pubblico, verifica firma Stripe) | stripe.js:124 |

### Mount /mp → routes/mercadopago.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| POST | /mp/creare-preferenza | requireAuth, requireRol(PASTOR_GENERAL) | mercadopago.js:92 |
| POST | /mp/webhook | — (pubblico, segreto opzionale MP_WEBHOOK_SECRET) | mercadopago.js:170 |
| GET | /mp/stato | requireAuth | mercadopago.js:265 |
| GET | /mp/piani | — (pubblico) | mercadopago.js:301 |
| GET | /mp/catalogo | — (pubblico) | mercadopago.js:306 |
| GET | /mp/qa | requireAuth, requireRol(PASTOR_GENERAL) | mercadopago.js:316 |

### Mount /paypal → routes/paypal.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| POST | /paypal/creare-ordine | requireAuth, requireRol(PASTOR_GENERAL) | paypal.js:100 |
| GET | /paypal/capturare | — (pubblico, redirect da PayPal) | paypal.js:173 |

### Mount /import → routes/import.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| POST | /import/anteprima | requireAuth | import.js:21 |
| POST | /import/personas | requireAuth | import.js:33 |

### Mount /export → routes/export.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| GET | /export/personas | requireAuth | export.js:77 |
| GET | /export/assistenza/:cultoId | requireAuth | export.js:122 |
| GET | /export/pdf/:tipo | requireAuth | export.js:165 |
| GET | /export/seguimenti | requireAuth | export.js:282 |
| GET | /export/excel/personas | requireAuth | export.js:305 |
| GET | /export/reporte/:tipo | requireAuth | export.js:340 |

### Mount /backup → routes/backup.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| GET | /backup/download | requireAuth, requireRol(PASTOR_GENERAL) | backup.js:7 |
| GET | /backup/info | requireAuth, requireRol(PASTOR_GENERAL) | backup.js:11 |

### Mount /subscriptions → routes/subscriptions.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| POST | /subscriptions/creare | requireAuth, requireRol(PASTOR_GENERAL) | subscriptions.js:524 |
| GET | /subscriptions/piani | requireAuth | subscriptions.js:669 |
| GET | /subscriptions/:userId(\\d+) | requireAuth | subscriptions.js:708 |
| PUT | /subscriptions/:id/annullare | requireAuth, requireRol(PASTOR_GENERAL) | subscriptions.js:725 |
| POST | /payments/mercadopago/webhook | — (pubblico, verifica segreto) | subscriptions.js:826 |
| POST | /api/payments/mercadopago/webhook | — (pubblico, verifica segreto) | subscriptions.js:827 |
| POST | /payments/paypal/webhook | — (pubblico, verifica firma PayPal) | subscriptions.js:829 |
| POST | /subscriptions/creare (duplicato) | requireAuth, requireRol(PASTOR_GENERAL) | subscriptions.js:938 |
| GET | /subscriptions/stato-fatturazione | requireAuth | subscriptions.js:1000 |
| GET | /subscriptions/ultimo-comprovante | requireAuth, requireRol(PASTOR_GENERAL,GODMODE) | subscriptions.js:1006 |
| GET | /subscriptions/storico | requireAuth, requireRol(PASTOR_GENERAL,GODMODE) | subscriptions.js:1054 |
| POST | /subscriptions/bajar-a-free | requireAuth, requireRol(PASTOR_GENERAL) | subscriptions.js:1105 |
| GET | /subscriptions/metodi | requireAuth | subscriptions.js:1136 |
| GET | /subscriptions/progresso-onboarding | requireAuth | subscriptions.js:1155 |

### Mount /godmode → routes/godmode.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| POST | /godmode/login | rate-limit (5/60min per email) | godmode.js:86 |
| GET | /godmode/overview | requireAuth, requiereSuperadmin | godmode.js:132 |
| GET | /godmode/transferencias | requireAuth, requiereSuperadmin | godmode.js:217 |
| POST | /godmode/transferencias/aprobare | requireAuth, requiereSuperadmin | godmode.js:274 |
| POST | /godmode/iglesias/plan | requireAuth, requiereSuperadmin | godmode.js:286 |
| POST | /godmode/iglesias/credenziali | requireAuth, requiereSuperadmin | godmode.js:300 |
| POST | /godmode/iglesias/extendere | requireAuth, requiereSuperadmin | godmode.js:316 |
| POST | /godmode/iglesias/suspendere | requireAuth, requiereSuperadmin | godmode.js:334 |
| GET | /godmode/soporte-tickets | requireAuth, requiereSuperadmin | godmode.js:345 |
| GET | /godmode/usuarios | requireAuth, requiereSuperadmin | godmode.js:357 |
| POST | /godmode/usuarios/activare | requireAuth, requiereSuperadmin | godmode.js:384 |
| POST | /godmode/usuarios/revocar-sesiones | requireAuth, requiereSuperadmin | godmode.js:396 |
| GET | /godmode/attività | requireAuth, requiereSuperadmin | godmode.js:407 |
| GET | /godmode/recap | requireAuth, requiereSuperadmin | godmode.js:420 |
| POST | /godmode/mail-test | requireAuth, requiereSuperadmin | godmode.js:493 |
| GET | /godmode/audit-log | requireAuth, requiereSuperadmin | godmode.js:505 |

### Mount /verificacion → routes/verificacion.js

| Metodo | Path completo | Middleware | Controller (riga file) |
|--------|--------------|------------|------------------------|
| POST | /verificacion/inviare | — (pubblico) | verificacion.js:26 |
| POST | /verificacion/verificare | — (pubblico) | verificacion.js:57 |
| POST | /verificacion/reinviare | — (pubblico) | verificacion.js:88 |

### Altre route montate (non lette in dettaglio, pattern simile)

Queste mount esistono in server.js (linea 288-347) ma i file non sono stati letti integralmente. Seguono lo stesso pattern requireAuth + opzionalmente requireRol/requirePlan/requireTerminos:
/personas, /grupos, /historial, /seguimiento, /cultos, /stats, /mensajes, /alertas, /perfil, /ia (rate limit globale), /eventos, /reportes, /discipulado, /busqueda, /mi-perfil, /permisos, /excel-ia, /notificaciones, /terminos, /ministerios, /transferencia, /culto-asignazioni, /analytics, /documenti, /chat, /miembro, /oracion (con blockLegalModule), /comunicados, /consolidacion, /bug-report, /soporte, /promo-codes, /invitazioni, /inventario, /whatsapp (anche /api/whatsapp).

### Route di sistema (server.js, non in router)

| Metodo | Path | Middleware | Note |
|--------|------|-----------|------|
| GET | /health | — | DB check SELECT 1 |
| POST | /csp-report | — | Riceve report CSP (204) |
| GET | /setup /setup/ | — | Pagina configurazione iniziale (solo local/dev) |
| GET | /app /app/* | — | SPA fallback (React) |
| GET | / | — | Landing o redirect /app/ |
| GET | /robots.txt, /sitemap.xml, /descargar, /asistencia, /miembros, /whatsapp, /plantilla-miembros.csv, /img/*, /descargas/* | — | File statici |
| GET | * | — | SPA fallback o 404 JSON |

---

## 3. Flusso di Autenticazione (passo-passo con file e righe)

### 3.1 Login (email/password)

1. Ricezione richiesta: POST /auth/login → routes/auth.js:110
2. Rate limit: applicato in server.js:252-258 (max 10 req/60min per email).
3. Validazione credenziali: auth.js:111-116 — email e password richiesti.
4. Anti-brute force in memoria: auth.js:118-121 — failed Map, max 10 tentativi, blocco 15 min.
5. Delay anti-timing: auth.js:123 — setTimeout 50-150ms.
6. Ricerca utente: auth.js:126-129 — SELECT * FROM User WHERE lower(email)=lower($1) AND activo=true AND deletedAt IS NULL.
7. Confronto password: auth.js:155 — bcrypt.compare.
8. Blocco superadmin: auth.js:162-165 — i superadmin non possono fare login normale (solo /godmode/login).
9. Creazione sessione: auth.js:168 → issueSession(user, req, res, { persistent: ... }) in lib/sessions.js:125.
   issueSession (sessions.js:125-153):
   - Crea refreshToken casuale (48 byte base64url) riga 130.
   - Hash SHA-256 del refresh token riga 131.
   - Inserisce riga in sesiones_auth riga 140-145.
   - Firma JWT access token (TTL 15m, segreto JWT_SECRET) riga 148 → signAccessToken (sessions.js:115-119).
   - Imposta cookie church_refresh (httpOnly, secure in prod, sameSite none/lax, path /auth, maxAge 30gg) riga 150 → getCookieOptions (sessions.js:104-113).
10. Risposta: auth.js:170 — restituisce { token: accessToken, refreshToken, expiresIn, user }.
11. Audit log: auth.js:169 — registrar({... accion: LOGIN ...}).

### 3.2 Me (profilo utente)

- GET /auth/me → auth.js:178-192
- Legge Authorization: Bearer <token>, verifica JWT con JWT_SECRET, query User per verificare che esista e sia attivo.

### 3.3 Refresh token (rotazione)

1. POST /auth/refresh → auth.js:207-233
2. Estrazione refresh token: extractRefreshToken(req) auth.js:27-33 — legge cookie church_refresh o req.body.refreshToken.
3. Rotazione: refreshSession(refreshToken) lib/sessions.js:190-216:
   - Hash del token, cerca in sesiones_auth dove token_hash match, non revocato, non scaduto riga 194-199.
   - Porta superadmin: se utente è es_superadmin e scope ≠ GODMODE, revoca riga 208-212.
   - rotateSessionById(sesion.id, tokenHash) sessions.js:155-186 — UPDATE con CAS (compare-and-swap su token_hash): se un altro tab ha già rotato, rowCount=0 → errore SESION_INVALIDA.
   - Nuovo refresh token, nuovo hash, aggiorna ultimo_uso_at.
4. Nuovo access token: auth.js:220-221 — jwt.sign(payload, SECRET(), { expiresIn: 15m }).
5. Nuovo cookie refresh: auth.js:226 — res.cookie(church_refresh, nuovoRefresh, getCookieOptions(diasRestantes)).
6. Risposta: auth.js:227 — { token, refreshToken, expiresIn: 15m, user }.

### 3.4 Logout

- POST /auth/logout → auth.js:261-266: revoca per token (revocarPorToken sessions.js:234-241) + res.clearCookie(church_refresh, { path: /auth }).
- POST /auth/logout-all → auth.js:269-280: verifica JWT, revocarTodas(payload.id) sessions.js:227-232, clear cookie.

### 3.5 OAuth (Google / Apple)

1. Inizio: GET /oauth/google o GET /oauth/apple → oauth.js:267 / oauth.js:476. Genera state firmato JWT (signedOAuthState riga 115-133), redirect al provider.
2. Callback: GET /oauth/google/callback oauth.js:333 o POST /oauth/apple/callback oauth.js:496.
   - Scambia code per token, ottiene info utente.
   - findOrCreateOAuthUser oauth.js:179-264: cerca o crea utente + chiesa, upsert Configuracion (trial 30 giorni).
   - Blocca superadmin da OAuth oauth.js:407-409, oauth.js:544-547.
   - issueSession(user, req, res) sessions.js:125 → access token + refresh cookie.
   - setOAuthBridgeCookie(res, session.sessionId, user.id) sessions.js:273-283 → cookie church_oauth_bridge (path /, TTL 5 min).
   - Redirect a /app/login?oauth=1&setup=1.
3. Consumo bridge (app native / web): POST /auth/oauth-bridge auth.js:236-258 → consumeOAuthBridge sessions.js:285-332: verifica bridge, consuma atomicamente, rotazione sessione, nuovo access token + refresh cookie.
4. App exchange: POST /oauth/app-exchange oauth.js:431 → consumeOAuthBridge(code, req, null) (nessun cookie, risposta JSON).

### 3.6 Password dimenticata / reset

- POST /auth/forgot-password auth.js:328-368: genera codice 6 cifre, salva in User.codigoVerif/codigoExpira/codigoContexto=PASSWORD_RESET, invia email. Risposta neutra (non rivela se email esiste).
- POST /auth/reset-password auth.js:371-418: verifica email+codice+contesto, controlla scadenza (15 min), hash nuova password (min 8 caratteri), invia email di conferma.

### 3.7 Verifica email

- POST /verificacion/inviare verificacion.js:26-55
- POST /verificacion/verificare verificacion.js:57-86
- POST /verificacion/reinviare verificacion.js:88-115

### 3.8 Registro nuovo account (cloud)

- POST /registro/creare registro.js:60-269: crea Chiesa + User + Ruolo, trial 30 giorni, upsert Configuracion, issueSession (setta cookie refresh), invia codice verifica.

### 3.9 Setup iniziale (edizione locale)

- POST /api/setup/ setup.js:61-189: transazione pgTx, advisory lock, crea primo admin PASTOR_GENERAL piano PRO, upsert config, issueSession.

---

## 4. Helper pg.js (lib/pg.js)

File: backend/src/lib/pg.js

| Esportato | Firma | Riga | Descrizione |
|-----------|-------|------|-------------|
| pgOne | async (text, params = []) | 67-70 | Esegue query, restituisce result.rows[0] || null. |
| pgMany | async (text, params = []) | 72-75 | Esegue query, restituisce result.rows (array). |
| pgExec | async (text, params = []) | 77-80 | Esegue query, restituisce { rowCount }. |
| pgTx | async (task) | 84-97 | Transazione esplicita: BEGIN → task(client) → COMMIT / ROLLBACK. |

### Connessione e SSL
- Legge DATABASE_URL (riga 45). Se mancante, throws (riga 46).
- cleanConnectionString(raw) riga 34-43: rimuove sslmode dagli search params.
- SSL: cerca CA di sistema nei path SYSTEM_CA_PATHS (riga 13-18). Se trova, rejectUnauthorized: true + ca. Fallback rejectUnauthorized: false (riga 20).
- In produzione non-localhost senza CA verificata, throws (riga 51-53).
- Pool: max da PG_POOL_MAX o 12, idleTimeoutMillis 20s, connectionTimeoutMillis 10s, query_timeout 15s (riga 54-61).

### Placeholder
- Usa $1, $2, $3 (PostgreSQL nativo), mai ? (convenzione AGENTS.md).

---

## 5. readTenantConfig e upsertTenantConfig (lib/tenant-config.js)

File: backend/src/lib/tenant-config.js

### readTenantConfig(iglesiaId) (riga 3-17)

Carica tutte le righe Configuracion per la chiesa, più quelle globali (iglesiaId IS NULL).
- Le righe della chiesa sovrascrivono quelle globali (ordine ASC, NULLS FIRST poi chiesa).
- Prova JSON.parse; se fallisce, tiene stringa grezza.
- Non cè caching: ogni chiamata fa una query DB.

### upsertTenantConfig(iglesiaId, values = {}, { allowEmpty = false }) (riga 19-41)

- Itera sui campi, salta undefined/null/ (salvo allowEmpty).
- Serializza oggetti in JSON.
- Pattern UPDATE-then-INSERT per evitare dipendenza da constraint UNIQUE(iglesiaId,clave) (assenza in DB fresche/CI).
- Restituisce array delle chiavi modificate.

### removeTenantConfigKeys(iglesiaId, keys = []) (riga 43-50)
- Cancella chiavi specifiche dalla configurazione di una chiesa.

### Uso nelle route
- config.js: lettura (GET /config/) e scrittura (PUT /config/) con allow-list ALLOWED (riga 13-29).
- oauth.js: upsertTenantConfig per trial e onboarding (riga 206-212).
- registro.js: upsertTenantConfig per nuova chiesa (riga 143-150).
- godmode.js: upsertTenantConfig per credenziali IA/email (riga 310).
- stripe.js, mercadopago.js, paypal.js, subscriptions.js: upsert per stato pagamento/piano.

---

## 6. Error Handling

### Middleware centralizzato
- File: backend/src/middlewares/security.js
- Esportato: errorHandler(err, req, res, _next) (riga 51-81)
- Registrato: server.js:497 come ultimo middleware (dopo tutte le route e il 404).

### Comportamento errorHandler
1. Logga errore con pino (metodo, path, messaggio, stack solo se non produzione).
2. Se err.code === CORS_ORIGIN_REJECTED → 403 JSON (riga 61-63).
3. Se il client accetta HTML (wantsHtml) → sendBrandedError (pagina brandizzata), status dedotto dal messaggio:
   - UNIQUE constraint / duplicate key → 409
   - NOT NULL / null value → 400
   - err.status intero 400-599 → quel status
   - altrimenti 500
4. Se API (JSON):
   - UNIQUE constraint → 409 Ya existe un registro con esos datos
   - NOT NULL → 400 Faltan campos obligatorios
   - altrimenti 500 Error interno (produzione) o err.message (dev).

### 404
- server.js:496: app.use((req, res) => sendBrandedError(req, res, 404)) — prima di errorHandler.

### Async errori nei handler
- Patch server.js:83-103 (_Layer.prototype.handle_request) cattura promise reject dagli handler async e li passa a next(), evitando richieste appese.
- Molti handler usano try/catch locale con res.status(500).json(...).

### Route che usano wrap (promise catch → next)
- config.js:11 — const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
- iglesia.js:7, verificacion.js:6, godmode.js:254, subscriptions.js:14.
- Route senza wrap e senza try/catch sono protette dal patch globale di server.js.

---

## 7. Variabili dAmbiente

### Critiche (obbligatorie per lavvio)

| Variabile | Dove viene letta | File | Riga | Note |
|-----------|-----------------|------|------|------|
| DATABASE_URL | pg.js riga 45; env.js riga 45 | lib/pg.js, lib/env.js | 45 | Must be postgresql:// o postgres://. |
| JWT_SECRET | env.js riga 35; sessions.js riga 116; auth.js riga 6/20 | lib/env.js, lib/sessions.js, routes/auth.js | 35/116/6/20 | Min 32 char, non valori insicuri. Blocca avvio in produzione se debole. |
| PORT | server.js riga 109 | server.js | 109 | Default 4000. |

### Importanti (produzione)

| Variabile | Dove viene letta | File | Riga | Note |
|-----------|-----------------|------|------|------|
| NODE_ENV | server.js, sessions.js, env.js, auth.js | molti | — | Attiva secure cookie, check SSL, blocchi produzione. |
| CORS_ORIGINS / ALLOWED_ORIGINS | server.js riga 121-124 | server.js | 121-135 | Origini CORS consentite (insieme a hardcode). |
| EMAIL_FROM | config.js riga 32 | routes/config.js | 32 | Mittente email (fallback systemFrom()). |
| RESEND_API_KEY | env.js riga 66; config.js | lib/env.js, routes/config.js | 66 | Email outgoing. |
| RESEND_INBOUND_SECRET | config.js riga 39/70 | routes/config.js | 39/70 | Webhook email inbound Resend. |
| MP_ACCESS_TOKEN | env.js riga 69; mercadopago.js riga 20; subscriptions.js riga 16 | molti | 20/16 | MercatoPago produzione. |
| MP_WEBHOOK_SECRET | mercadopago.js riga 173; subscriptions.js riga 22 | routes/mercadopago.js, routes/subscriptions.js | 173/22 | Firma webhook MP. |
| STRIPE_SECRET_KEY | stripe.js riga 19 | routes/stripe.js | 19 | Stripe checkout. |
| STRIPE_WEBHOOK_SECRET | stripe.js riga 20 | routes/stripe.js | 20 | Firma webhook Stripe. |
| PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET | paypal.js riga 20-21; subscriptions.js riga 17-18 | routes/paypal.js, routes/subscriptions.js | 20-21/17-18 | PayPal. |
| PAYPAL_WEBHOOK_ID | subscriptions.js riga 21 | routes/subscriptions.js | 21 | Verifica webhook PayPal. |
| GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET | oauth.js riga 269-270; config.js riga 73 | routes/oauth.js, routes/config.js | 269/73 | OAuth Google. |
| APPLE_CLIENT_ID / TEAM_ID / KEY_ID / PRIVATE_KEY / REDIRECT_URI | oauth.js riga 460-474; config.js riga 74 | routes/oauth.js, routes/config.js | 460-474/74 | OAuth Apple (firma client secret ES256). |
| META_* (SYSTEM_TOKEN, ACCESS_TOKEN, PHONE_NUMBER_ID, WEBHOOK_VERIFY_TOKEN, APP_ID, APP_SECRET, API_VERSION, WABA_ID, EMBEDDED_SIGNUP_CONFIG_ID, REDIRECT_URI, VERIFY_TOKEN) | config.js emailDiagnostics | routes/config.js | 55-78 | WhatsApp Cloud API. |
| FRONTEND_URL / PUBLIC_URL / BASE_URL | env.js riga 63; oauth.js; config.js | molti | 63 | URL pubblica per callback OAuth, redirect, link email. |
| QR_SECRET | checkin.js riga 10 | routes/checkin.js | 10 | Segreto firma QR checkin. Obbligatorio in produzione. |
| CHURCH_LOCAL_EDITION | server.js riga 110 | server.js | 110 | Modalità locale (setup, no registro pubblico). |
| CHURCH_MAINTENANCE | server.js riga 111 | server.js | 111 | Modalità manutenzione 503. |
| LEGAL_HIDE_FINANZAS_ORACION | server.js riga 114-119 | server.js | 114 | Nasconde moduli Finanza/Orazione in produzione. |
| LOG_LEVEL | pg.js riga 7 | lib/pg.js | 7 | Livello log pino. |
| PG_POOL_MAX | pg.js riga 57 | lib/pg.js | 57 | Dimensione pool DB. |
| CHURCH_USAGE_MODE | server.js riga 230 | server.js | 230 | Modalità uso locale (solo_equipo / equipo_y_dispositivi). |
| OWNER_REPORTS_EMAIL / SUPPORT_EMAIL | config.js riga 40/41 | routes/config.js | 40/41 | Email report proprietario/supporto. |

### Variabili lette in config.js (tenant-config, persistibili per chiesa)

Queste sono chiavi della tabella Configuracion (non env, ma configurabili via API PUT /config/):
- nombre_iglesia, direccion, telefono_iglesia, email_iglesia, pastor_nombre, sito_web
- pais, divisa, idioma
- twilio_sid, twilio_token, twilio_from
- wa_* (WhatsApp), google_drive_*
- anthropic_key, openai_key, groq_key (credenziali IA per chiesa)
- resend_key, email_from, email_nombre
- plan, suscripcion_activa, suscripcion_vence, trial_fin, trial_inicio
- sesion_horas, max_intentos

---

## 8. Rate Limiting e Validazione Input — Stato Attuale

### Rate limiting esistente

| Area | Implementazione | File | Riga | Gap |
|------|----------------|------|------|-----|
| Login | express-rate-limit 10/60min per email + failed Map in memoria (10 tentativi, blocco 15min) | server.js:252-258, auth.js:118-121 | — | Solo /auth/login. Nessun limite su /registro/creare, /verificacion/*, /forgot-password, /reset-password. |
| IA | 20/60sec per utente/IP | server.js:259 | — | Solo /ia. |
| GodMode | 30/60sec per utente/IP | server.js:260 | — | Solo path /godmode. |
| GodMode login | 5/60min per email | godmode.js:76-81 | — | Solo login GodMode. |
| Globale per IP | Assente | — | — | Nota in server.js:245-251: nessuna chiesa condivide IP, quindi nessun limite globale. |

### Validazione input esistente

| Area | Implementazione | File | Riga | Gap |
|------|----------------|------|------|-----|
| Sanitizzazione globale | sanitizeBody (rimuove null byte, <script>, javascript:, caratteri di controllo) | middlewares/security.js:24-32 | — | Solo sanitizzazione stringhe, nessun schema di validazione (tipo, lunghezza, formato). |
| Body parser | express.json() limit 10MB | server.js:197-202 | — | Nessun limite su campi specifici. |
| Registrazione | Validazione manuale (email, password min 8, nome chiesa 2-80) | registro.js:71-78 | — | Per-route, non condiviso. |
| Setup | Validazione manuale (email regex, password 10-200, nomi 2-80) | setup.js:78-89 | — | Solo setup. |
| Checkin | Validazione telefono, nome, modo | checkin.js:159-181 | — | Pubblico (token QR), senza rate limit. |
| Import | Limite file 5MB, 5000 righe, base64 check | import.js:8-31 | — | Solo import. |
| Query params | Nessuna validazione centrale | — | — | I req.query vengono sanitizzati ma non validati. |

### Header di sicurezza esistenti

| Header | Implementazione | File | Riga | Note |
|--------|----------------|------|------|------|
| CSP | helmet contentSecurityPolicy | server.js:153-171 | — | Fase 2 enforce, unsafe-inline su script/style, reportUri /csp-report. |
| X-Powered-By | app.disable(x-powered-by) | server.js:204 | — | Rimosso. |
| CORS | cors dinamico con credenziali | server.js:181-194 | — | Origini da env + hardcode. |
| HSTS | helmet default | server.js:153 | — | Attivo da helmet. |
| X-Content-Type-Options | helmet default | server.js:153 | — | Attivo da helmet. |
| Referrer-Policy | helmet default | server.js:153 | — | Attivo da helmet. |

---

## 9. Punti di Inserzione Consigliati (per rate limiting, CSP, validazione input)

### Rate limiting — dove aggiungere

**A. Subito (senza modificare route esistenti):**
1. Globale per IP — in server.js dopo securityLogger (riga 207), prima dei mount route. Esempio:
   app.use(rateLimit({ windowMs: 60*1000, max: 300, keyGenerator: (req) => req.ip }))
   Attenzione: la nota in server.js:245-251 dice che non cè limite globale perché una chiesa condivide lIP Wi-Fi. Se si aggiunge, usare un limite alto (es. 600/min) o chiave per iglesiaId dal token.
2. /registro/creare — in routes/registro.js o server.js mount /registro. Protezione contro creazione massiva di account.
3. /verificacion/inviare e /verificacion/reinviare — routes/verificacion.js. Prevenire email bombing.
4. /auth/forgot-password — routes/auth.js:328. Prevenire enumeration + email bombing.
5. /checkin/registrare/* e /checkin/info/* — routes/checkin.js. Endpoint pubblici (token QR) senza rate limit.
6. /paypal/capturare, /stripe/webhook, /mp/webhook — webhook pubblici. Aggiungere limite per IP per prevenire DoS.

**B. Per utente (già parzialmente fatto):**
- Estendere clavePorUsuarioOIp (server.js:248-251) ad altre route sensibili (/config/put, /users/*, /godmode/* già parzialmente coperto).

### Validazione input — dove aggiungere

1. Middleware globale di schema validation — dopo sanitizeBody in server.js (riga 206), aggiungere un middleware che valida req.body contro schemi per route registrate (es. con zod o ajv). Oppure per-route dentro ogni routes/*.js.
2. Route pubbliche senza auth (priorità alta):
   - /verificacion/* — email, codice
   - /auth/forgot-password, /auth/reset-password — email, codice, password
   - /checkin/info/*, /checkin/registrare/* — telefono, nome, modo
   - /iglesia/validare-token — token
   - Webhook Stripe/MP/PayPal — firma + body
3. Route mutanti (POST/PUT/PATCH) con requireAuth — validare req.body prima di costruire query SQL. Esempi: /finanzas/ (monto, tipo, fecha), /users/ (email, password, rol), /config/put (già ha allow-list ALLOWED ma nessun tipo check).

### CSP — dove rafforzare

- server.js:153-171: CSP già presente ma con unsafe-inline su scriptSrc e styleSrc. Per produzione, rimuovere unsafe-inline e usare nonce/hash. Aggiungere frame-ancestors none (già presente), form-action self.
- server.js:278-282: endpoint /csp-report già riceve report. Assicurarsi che il frontend invii report con Report-To o report-uri.

### Security header mancanti da aggiungere

In server.js dopo helmet, considerare:
- Cross-Origin-Opener-Policy: same-origin
- Cross-Origin-Resource-Policy: same-origin
- Permissions-Policy (restringere camera, microphone, geolocation)
- Strict-Transport-Security (già da helmet, verificare maxAge e includeSubDomains)

---

## 10. Architettura Layer

| Layer | File | Responsabilità |
|-------|------|----------------|
| Entry / Server | server.js | Express app, middleware globali, mount route, static file, seed DB, jobs scheduling. |
| Router | routes/*.js | Definizione route Express, validazione leggera, chiamata a servizi/lib. |
| Auth middleware | middlewares/auth.js | requireAuth, requireRol, requireMiembro — verifica JWT, query User. |
| Security middleware | middlewares/security.js | sanitizeBody, securityLogger, errorHandler (centralizzato). |
| Termini middleware | middlewares/terminos.js | requireTerminos — gate accettazione termini modulo. |
| Plan middleware | middlewares/plan.js | requirePlan, injectPlan, effectivePlanDetail — controllo accesso moduli per piano. |
| Sessioni | lib/sessions.js | JWT access token (15m), refresh token (cookie httpOnly, rotazione con CAS), tabella sesiones_auth, OAuth bridge. |
| DB | lib/pg.js | pgOne, pgMany, pgExec, pgTx — pool pg, SSL CA, placeholder $1. |
| Tenant config | lib/tenant-config.js | readTenantConfig, upsertTenantConfig, removeTenantConfigKeys — tabella Configuracion. |
| Env validation | lib/env.js | assertLaunchEnvironment, requireLaunchEnvironment — check variabili critiche allavvio. |
| Logger | lib/logger.js | Pino logger + httpLogger. |
| Audit | utils/auditoria.js | registrar — log azioni utente (tabella AuditLog). |
| Email | lib/email.js | sendSystemEmail, sendNotificationEmail, buildSystemEmail — via Resend. |

---

## 11. Modello di Sicurezza — Riepilogo per Implementazione

| Componente | Stato | Azione consigliata |
|------------|-------|-------------------|
| Rate limiting login | Parziale (10/60min per email + memory Map) | Estendere a registro, verificacion, forgot-password. |
| Rate limiting globale per IP | Assente | Aggiungere con chiave IP (limite alto per condiviso Wi-Fi) o per iglesiaId. |
| Rate limiting GodMode | Parziale (30/min, login 5/60min) | OK, monitorare. |
| Validazione input schema | Assente (solo sanitizeBody) | Aggiungere validazione per-route o globale (zod/ajv) su POST/PUT. |
| CSP | Presente (helmet, enforce) | Rimuovere unsafe-inline, aggiungere nonce, form-action. |
| Security header | Parziale (helmet default) | Aggiungere COOP, CORP, Permissions-Policy. |
| Error handling centrale | Presente (security.js:errorHandler) | OK, usato da tutte le route. |
| Cookie secure | Presente (httpOnly, secure in prod, sameSite none/lax) | OK. |
| Refresh token rotazione | Presente (CAS su token_hash) | OK. |
| Superadmin isolamento | Presente (blocco login/oauth, solo /godmode/login) | OK. |

**File di origine analizzati:** tutti i file in backend/src/ elencati nel blocco glob iniziale, con lettura completa di server.js, lib/pg.js, lib/env.js, lib/sessions.js, lib/tenant-config.js, middlewares/auth.js, middlewares/security.js, middlewares/terminos.js, middlewares/plan.js, e delle route auth.js, registro.js, sesiones.js, users.js, config.js, iglesia.js, verificacion.js, oauth.js, godmode.js, setup.js, plan.js, checkin.js, finanzas.js, stripe.js, mercadopago.js, paypal.js, import.js, export.js, backup.js, subscriptions.js.

Data generata: Fri Dec 25 2026
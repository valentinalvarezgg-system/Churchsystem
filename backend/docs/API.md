# API — Church System (backend)

Documentazione delle API HTTP del backend `church-system-alpha`.
Base URL: `http://localhost:4000` (sviluppo) / `https://churchsystem.com.ar` (produzione).
Tutti i corpi richiesta e le risposte sono JSON (`Content-Type: application/json`).

## Indice

1. [Autenticazione](#1-autenticazione)
2. [Registrazione e verifica email](#2-registrazione-e-verifica-email)
3. [Gestione tenant / configurazione](#3-gestione-tenant-configurazione)
4. [Piani e pagamenti](#4-piani-e-pagamenti)
5. [Service layer interna](#5-service-layer-interna)

---

## 1. Autenticazione

Tutte le route vivono sotto `auth.js` e sono montate su `/auth` (v. `server.js`).

### POST /auth/login

Autenticazione email/password con emissione di access token (JWT, 15 min) e refresh token (cookie httpOnly `church_refresh`).

- **Corpo richiesta:**
  - `email` (string, richiesto)
  - `password` (string, richiesto, min 8 caratteri se impostata)
  - `rememberMe` (boolean, opzionale; default `true` → refresh 30 gg, altrimenti 1 gg)
- **Risposta 200:**
  ```json
  {
    "token": "<accessToken JWT>",
    "refreshToken": "<refreshToken>",
    "expiresIn": "15m",
    "user": { "id", "email", "nombre", "apellido", "rol", "plan", "iglesiaId", ... }
  }
  ```
  Cookie `church_refresh` impostata (httpOnly, path `/auth`).
- **Risposta 400:** `{ code: 'AUTH_MISSING_CREDENTIALS', error: 'Email y contraseña requeridos' }` o `{ code: 'AUTH_INVALID_EMAIL', ... }`
- **Risposta 401:** credenziali non valide, account senza password (OAuth), o superadmin (porta unica: solo `/godmode/login`).
- **Risposta 429:** troppe risposte fallite (blocco in memoria per email, 10 tent./15 min).

Esempio:
```bash
curl -X POST http://localhost:4000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"pastor@iglesia.com.ar","password":"Password123!"}' -c cookies.txt
```

### GET /auth/me

Restituisce il profilo dell'utente autenticato.

- **Header:** `Authorization: Bearer <accessToken>`
- **Risposta 200:** oggetto utente (stessa forma di `userPayload` in `sessions.js`).
- **Risposta 401:** token mancante, scaduto o utente non trovato.

### POST /auth/registro (DEPRECATO — alias di `/registro/crear`)

Alias deprecato della registrazione. Normalizza campi legacy (`iglesia`, `pais`, `divisa`, `idioma`) e inoltra a `POST /registro/crear`. Risposta `Deprecation` e `Link` header impostati.

### POST /auth/refresh

Rinnova l'access token ruotando il refresh token (un solo vincitore per token; replay del vecchio → 401).

- **Cookie richiesta:** `church_refresh`
- **Risposta 200:** `{ token, refreshToken, expiresIn: '15m', user }` + nuova cookie `church_refresh`.
- **Risposta 401:** refresh token mancante, invalido, scaduto, o replay rilevato.

### POST /auth/oauth-bridge

Completa un flusso OAuth (Google/Apple) tramite bridge token memorizzato in cookie `church_oauth_bridge`.

- **Cookie richiesta:** `church_oauth_bridge`
- **Risposta 200:** `{ token, refreshToken, expiresIn, user }` + cookie `church_refresh`; `church_oauth_bridge` cancellata.
- **Risposta 400:** bridge mancante.
- **Risposta 401:** bridge invalido/scaduto/già usato, o utente superadmin.

### POST /auth/logout

Revoca il refresh token corrente e cancella la cookie.

- **Risposta 200:** `{ ok: true }`

### POST /auth/logout-all

Revoca tutte le sessioni attive dell'utente autenticato.

- **Header:** `Authorization: Bearer <accessToken>`
- **Risposta 200:** `{ ok: true }`
- **Risposta 401:** token mancante/invalido.

### GET /auth/sesiones

Lista le sessioni attive dell'utente (max 20, ordinate per ultimo uso).

- **Header:** `Authorization: Bearer <accessToken>`
- **Risposta 200:** array di `{ id, dispositivo, ip, scope, creado_at, ultimo_uso_at, expira_at, es_actual }`.

### POST /auth/sesiones/:id/revocar

Revoca una sessione specifica dell'utente autenticato.

- **Risposta 200:** `{ ok: true }`

### POST /auth/sesiones/revocar-todas

Revoca tutte le sessioni dell'utente autenticato.

- **Risposta 200:** `{ ok: true }`

### POST /auth/forgot-password

Invia un codice di recupero password (contexto `PASSWORD_RESET`, scadenza 15 min) se l'email esiste. Risponde sempre con esito neutro per evitare enumerazione di email.

- **Corpo:** `{ email }`
- **Risposta 200:** `{ ok: true, mensaje: 'Si el email está registrado, vas a recibir un código.' }`
- **Risposta 400:** email mancante o invalido.
- **Risposta 500:** errore invio email (solo produzione).

### POST /auth/reset-password

Reimposta la password usando il codice di recupero.

- **Corpo:** `{ email, codigo (6 cifre), password (min 8) }`
- **Risposta 200:** `{ ok: true, mensaje: 'Contraseña actualizada. Ya podés iniciar sesión.' }`
- **Risposta 400:** campi mancanti, password troppo corta, codice invalido/scaduto/errato.

---

## 2. Registrazione e verifica email

### POST /registro/crear

Crea un nuovo utente e (opzionalmente) una nuova chiesa/tenant. Emette sessione e invia email di verifica.

- **Corpo richiesta:**
  - `nombreIglesia` (string, 2–80 char, richiesto se no `iglesiaToken`/`inviteToken`)
  - `nombre`, `apellido?`, `email` (richiesto), `password` (richiesto, min 8)
  - `telefono?`, `plan?` (default `CONSOLIDACION`), `country`/`pais?` (default `AR`)
  - `currency`/`divisa?`, `lang`/`idioma?`
  - `promo?` (codice promozione), `iglesiaToken?` (unirsi a chiesa esistente), `inviteToken?` (invito via email)
- **Risposta 200:**
  ```json
  {
    "ok": true,
    "tenantId": "<slug>",
    "token": "<accessToken>",
    "refreshToken": "<refreshToken>",
    "expiresIn": "15m",
    "user": { ... },
    "appUrl": "<PUBLIC_URL>/app",
    "trial": { "inicio", "fin", "dias": 30 },
    "billing": { "country", "currency", "price", "promo" },
    "iglesiaToken": "<IGL-...>",
    "verificationEmailSent": true
  }
  ```
  Cookie `church_refresh` impostata.
- **Risposta 400:** validazione fallita (nome, email, password, promo, invito).
- **Risposta 403:** limite posti (seats) raggiunto, o invito per altro email.
- **Risposta 500:** errore interno.

Nota: se l'email risulta già registrato, si restituisce 200 con messaggio neutro (protezione enumerazione).

### GET /registro/verificare/:tenantId

Verifica disponibilità di un nome tenant (slug).

- **Parametri path:** `tenantId` (slug `a-z0-9-`, 3–30 char)
- **Risposta 200:** `{ disponible: boolean, tenantId }`

---

### POST /verificacion/enviar

Invia il codice di verifica email (6 cifre, scadenza 15 min) a un utente esistente non ancora verificato.

- **Corpo:** `{ email, nombre? }`
- **Risposta 200:** `{ ok: true, mensaje: 'Codigo enviado a ...' }` oppure `{ ok: true, yaVerificado: true }`
- **Risposta 400:** email mancante/invalido.
- **Risposta 500:** invio email fallito (incl. `skipped` senza API key).

### POST /verificacion/verificare

Verifica il codice e imposta `emailVerificado = true`.

- **Corpo:** `{ email, codigo (6 cifre) }`
- **Risposta 200:** `{ ok: true, mensaje: 'Cuenta verificada correctamente.' }` oppure `{ ok: true, yaVerificado: true }`
- **Risposta 400:** dati mancanti, email invalido, codice invalido/formato errato/scaduto.
- **Risposta 404:** utente non trovato.

### POST /verificacion/reenviar

Rinvia il codice di verifica (stessa logica di `/enviar`).

- **Corpo:** `{ email }`
- **Risposta 200 / 400 / 500:** come `/enviar`.

---

## 3. Gestione tenant / configurazione

La configurazione per-tenant vive nella tabella `Configuracion` (`iglesiaId`, `clave`, `valor`). Il service layer `backend/src/lib/services/tenantService.js` espone funzioni pure usate dalle route (`config.js`, `setup.js`, `registro.js`):

### `tenantService.getTenantConfig(iglesiaId)`

Legge tutte le chiavi di configurazione di una chiesa (valori JSON parsati quando possibile).

- **Ritorno:** oggetto `{ [clave]: valore }`

### `tenantService.setTenantConfig(iglesiaId, values)`

Upsert (update-first, poi insert) di una o più chiavi. Restituisce le chiavi modificate.

- **Ritorno:** `{ iglesiaId, changed: string[] }`

### `tenantService.removeTenantConfig(iglesiaId, keys)`

Rimuove le chiave indicate.

- **Ritorno:** `{ iglesiaId, removed: string[] }`

Queste funzioni sono usate, ad esempio, per salvare `nombre_iglesia`, `trial_inicio`, `trial_fin`, `onboarding_plan`, `setup_completado` in fase di registrazione (v. `registro.js`).

---

## 4. Piani e pagamenti

### GET /plan/me

Piano effettivo dell'utente autenticato (trial-aware) e ultimo abbonamento.

- **Header:** `Authorization: Bearer <accessToken>`
- **Risposta 200:**
  ```json
  {
    "commercialPlan": "STARTER",
    "commercialMeta": { "key", "audience", "featured", "free", "brandingRequired", "personas", ... },
    "plan": "STARTER",
    "effectivePlan": "STARTER",
    "enTrial": false,
    "trialFin": null,
    "nombre": "Starter",
    "precio": 12,
    "modulos": [ ... ],
    "modulosLegales": true,
    "suscripcion": { "id", "platform", "plan_name", "status", "amount", "currency", ... } | null
  }
  ```
- **Risposta 401:** non autenticato.

### GET /plan/lista

Catalogo pubblico dei piani con prezzi per paese/lingua (no auth).

- **Query:** `country?` (default `AR`), `lang?` (default da `accept-language`)
- **Risposta 200:** catalogo piani (v. `lib/billing.js` `COMMERCIAL_PLANS`).

Piani commerciali (v. `lib/billing.js`):

| Piano | Prezzo USD | Posti | WhatsApp inclusi | Note |
|-------|-----------|-------|------------------|------|
| FREE | 0 | 50 | 0 | gratuito, branding richiesto |
| STARTER | 12 | 150 | 100 | base operativa |
| PRO | 24 | 1000 | ? | trial 30 gg |
| MAX | 39 | 99999 | ? | illimitato |
| CHURCH 100 | 59 | 100 | ? | congregazionale |
| CHURCH 500 | 149 | 500 | ? | congregazionale |
| CHURCH 1000+ | 299 | 1000+ | ? | congregazionale |

### Promo codes

Gestione codici sconto (route `promo-codes.js`, montate su `/promo-codes`):

- `GET /promo-codes` — lista tutti i codici (richiede `GODMODE`)
- `POST /promo-codes` — crea un codice (`code`, `dias_extra`, `tipo`, `descuento_porcentaje`, `duracion_mesi`, `max_usos`, `expiresAt`) — `GODMODE`
- `POST /promo-codes/toggle` — attiva/disattiva un codice (`id`, `activo`) — `GODMODE`
- `GET /promo-codes/validar/:code` — valida un codice (pubblico) → `{ valido, code, tipo, dias_extra, descuento_porcentaje, duracion_mesi }`

I provider di pagamento (MercadoPago `POST /mp/...`, PayPal `POST /paypal/...`, Stripe `POST /stripe/...`, Transferenza `POST /transferencia/...`) seguono lo stesso pattern: creano ordine/preapproval e restituiscono URL di approvazione; i webhook riconciliano lo stato (fail-checked su firma).

---

## 5. Service layer interna

La logica di business è estratta dalle route in `backend/src/lib/services/`:

### `authService.js`

- `login({ email, password, device, ip, rememberMe })` → `{ token, refreshToken, expiresIn, user }`
- `me(accessToken)` → utente
- `refresh(refreshToken)` → `{ token, refreshToken, expiresIn, user, cookieOptions, nuevoRefresh }`
- `oauthBridge(bridge, device, ip)` → sessione OAuth
- `logout(refreshToken)` → `{ ok: true }`
- `listSesiones(accessToken, refreshToken)` → sessioni attive
- `revocaSessione(accessToken, sessionId)` → `{ ok: true }`
- `revocaTutte(accessToken)` → `{ ok: true }`
- `forgotPassword(email)` → `{ ok, mensaje }`
- `resetPassword({ email, codigo, password })` → `{ ok, mensaje }`
- `crearCuenta(params)` → risultato registrazione (vedi `POST /registro/crear`)
- `issueVerificationCode(userId, email, nombre)` → `{ envio, codigo }`

Errori di dominio lanciati come `AuthError` con `{ code, status, error }`, mappati alle risposte HTTP dalle route.

### `verificationService.js`

- `sendCode({ email, nombre })` → invia codice verifica
- `verifyCode({ email, codigo })` → verifica codice e attiva email
- `resendCode({ email })` → reinvia codice

### `tenantService.js`

- `getTenantConfig(iglesiaId)` → lettura config chiesa
- `setTenantConfig(iglesiaId, values)` → upsert config chiesa
- `removeTenantConfig(iglesiaId, keys)` → rimuove chiavi config

Ogni service riceve parametri semplici e restituisce dati, senza dipendenza da oggetti Express `req`/`res`. Le route restano wrapper sottili che parlano HTTP e delegano la logica ai service.

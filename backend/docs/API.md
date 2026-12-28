# API — Church System (backend)

Documentation of the HTTP APIs of the `church-system-alpha` backend.
Base URL: `http://localhost:4000` (development) / `https://churchsystem.com.ar` (production).
All request bodies and responses are JSON (`Content-Type: application/json`).

## Index

1. [Authentication](#1-autenticazione)
2. [Registration and email verification](#2-registrazione-e-verifica-email)
3. [Tenant management / configuration](#3-gestione-tenant-configurazione)
4. [Plans and payments](#4-piani-e-pagamenti)
5. [Internal service layer](#5-service-layer-interna)

---

## 1. Authentication

All routes live under `auth.js` and are mounted on `/auth` (see `server.js`).

### POST /auth/login

Email/password authentication issuing an access token (JWT, 15 min) and a refresh token (httpOnly cookie `church_refresh`).

- **Request body:**
  - `email` (string, required)
  - `password` (string, required, min 8 characters if set)
  - `rememberMe` (boolean, optional; default `true` → refresh 30 days, otherwise 1 day)
- **Response 200:**
  ```json
  {
    "token": "<accessToken JWT>",
    "refreshToken": "<refreshToken>",
    "expiresIn": "15m",
    "user": { "id", "email", "nombre", "apellido", "rol", "plan", "iglesiaId", ... }
  }
  ```
  Cookie `church_refresh` set (httpOnly, path `/auth`).
- **Response 400:** `{ code: 'AUTH_MISSING_CREDENTIALS', error: 'Email y contraseña requeridos' }` or `{ code: 'AUTH_INVALID_EMAIL', ... }`
- **Response 401:** invalid credentials, account without a password (OAuth), or superadmin (single door: only `/godmode/login`).
- **Response 429:** too many failed responses (in-memory lock per email, 10 attempts/15 min).

Example:
```bash
curl -X POST http://localhost:4000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"pastor@iglesia.com.ar","password":"Password123!"}' -c cookies.txt
```

### GET /auth/me

Returns the authenticated user's profile.

- **Header:** `Authorization: Bearer <accessToken>`
- **Response 200:** user object (same shape as `userPayload` in `sessions.js`).
- **Response 401:** missing or expired token, or user not found.

### POST /auth/registro (DEPRECATED — alias of `/registro/crear`)

Deprecated alias of registration. Normalizes legacy fields (`iglesia`, `pais`, `divisa`, `idioma`) and forwards to `POST /registro/crear`. `Deprecation` and `Link` response headers set.

### POST /auth/refresh

Renews the access token by rotating the refresh token (a single winner per token; replay of the old one → 401).

- **Request cookie:** `church_refresh`
- **Response 200:** `{ token, refreshToken, expiresIn: '15m', user }` + new `church_refresh` cookie.
- **Response 401:** refresh token missing, invalid, expired, or replay detected.

### POST /auth/oauth-bridge

Completes an OAuth flow (Google/Apple) via a bridge token stored in the `church_oauth_bridge` cookie.

- **Request cookie:** `church_oauth_bridge`
- **Response 200:** `{ token, refreshToken, expiresIn, user }` + `church_refresh` cookie; `church_oauth_bridge` cleared.
- **Response 400:** missing bridge.
- **Response 401:** invalid/expired/already-used bridge, or superadmin user.

### POST /auth/logout

Revokes the current refresh token and clears the cookie.

- **Response 200:** `{ ok: true }`

### POST /auth/logout-all

Revokes all active sessions of the authenticated user.

- **Header:** `Authorization: Bearer <accessToken>`
- **Response 200:** `{ ok: true }`
- **Response 401:** missing/invalid token.

### GET /auth/sesiones

Lists the user's active sessions (max 20, ordered by last use).

- **Header:** `Authorization: Bearer <accessToken>`
- **Response 200:** array of `{ id, dispositivo, ip, scope, creado_at, ultimo_uso_at, expira_at, es_actual }`.

### POST /auth/sesiones/:id/revocar

Revokes a specific session of the authenticated user.

- **Response 200:** `{ ok: true }`

### POST /auth/sesiones/revocar-todas

Revokes all sessions of the authenticated user.

- **Response 200:** `{ ok: true }`

### POST /auth/forgot-password

Sends a password recovery code (context `PASSWORD_RESET`, 15 min expiry) if the email exists. Always responds with a neutral result to prevent email enumeration.

- **Body:** `{ email }`
- **Response 200:** `{ ok: true, mensaje: 'Si el email está registrado, vas a recibir un código.' }`
- **Response 400:** missing or invalid email.
- **Response 500:** email send error (production only).

### POST /auth/reset-password

Resets the password using the recovery code.

- **Body:** `{ email, codigo (6 cifre), password (min 8) }`
- **Response 200:** `{ ok: true, mensaje: 'Contraseña actualizada. Ya podés iniciar sesión.' }`
- **Response 400:** missing fields, password too short, invalid/expired/wrong code.

---

## 2. Registration and email verification

### POST /registro/crear

Creates a new user and (optionally) a new church/tenant. Issues a session and sends a verification email.

- **Request body:**
  - `nombreIglesia` (string, 2–80 char, required if no `iglesiaToken`/`inviteToken`)
  - `nombre`, `apellido?`, `email` (required), `password` (required, min 8)
  - `telefono?`, `plan?` (default `CONSOLIDACION`), `country`/`pais?` (default `AR`)
  - `currency`/`divisa?`, `lang`/`idioma?`
  - `promo?` (promo code), `iglesiaToken?` (join an existing church), `inviteToken?` (email invite)
- **Response 200:**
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
  Cookie `church_refresh` set.
- **Response 400:** validation failed (name, email, password, promo, invite).
- **Response 403:** seat limit reached, or invite for another email.
- **Response 500:** internal error.

Note: if the email is already registered, a 200 is returned with a neutral message (enumeration protection).

### GET /registro/verificare/:tenantId

Checks availability of a tenant name (slug).

- **Path parameters:** `tenantId` (slug `a-z0-9-`, 3–30 char)
- **Response 200:** `{ disponible: boolean, tenantId }`

---

### POST /verificacion/enviar

Sends the email verification code (6 digits, 15 min expiry) to an existing user not yet verified.

- **Body:** `{ email, nombre? }`
- **Response 200:** `{ ok: true, mensaje: 'Codigo enviado a ...' }` or `{ ok: true, yaVerificado: true }`
- **Response 400:** missing/invalid email.
- **Response 500:** email sending failed (incl. `skipped` without API key).

### POST /verificacion/verificare

Verifies the code and sets `emailVerificado = true`.

- **Body:** `{ email, codigo (6 cifre) }`
- **Response 200:** `{ ok: true, mensaje: 'Cuenta verificada correctamente.' }` or `{ ok: true, yaVerificado: true }`
- **Response 400:** missing data, invalid email, invalid/wrong-format/expired code.
- **Response 404:** user not found.

### POST /verificacion/reenviar

Resends the verification code (same logic as `/enviar`).

- **Body:** `{ email }`
- **Response 200 / 400 / 500:** same as `/enviar`.

---

## 3. Tenant management / configuration

Per-tenant configuration lives in the `Configuracion` table (`iglesiaId`, `clave`, `valor`). The service layer `backend/src/lib/services/tenantService.js` exposes pure functions used by the routes (`config.js`, `setup.js`, `registro.js`):

### `tenantService.getTenantConfig(iglesiaId)`

Reads all configuration keys of a church (JSON values parsed when possible).

- **Return:** object `{ [clave]: valore }`

### `tenantService.setTenantConfig(iglesiaId, values)`

Upsert (update-first, then insert) of one or more keys. Returns the modified keys.

- **Return:** `{ iglesiaId, changed: string[] }`

### `tenantService.removeTenantConfig(iglesiaId, keys)`

Removes the specified keys.

- **Return:** `{ iglesiaId, removed: string[] }`

These functions are used, for example, to save `nombre_iglesia`, `trial_inicio`, `trial_fin`, `onboarding_plan`, `setup_completado` during registration (see `registro.js`).

---

## 4. Plans and payments

### GET /plan/me

Effective plan of the authenticated user (trial-aware) and latest subscription.

- **Header:** `Authorization: Bearer <accessToken>`
- **Response 200:**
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
- **Response 401:** not authenticated.

### GET /plan/lista

Public catalog of plans with prices per country/language (no auth).

- **Query:** `country?` (default `AR`), `lang?` (default from `accept-language`)
- **Response 200:** plan catalog (see `lib/billing.js` `COMMERCIAL_PLANS`).

Commercial plans (see `lib/billing.js`):

| Plan | USD price | Seats | WhatsApp included | Notes |
|-------|-----------|-------|------------------|------|
| FREE | 0 | 50 | 0 | free, branding required |
| STARTER | 12 | 150 | 100 | operational base |
| PRO | 24 | 1000 | ? | 30-day trial |
| MAX | 39 | 99999 | ? | unlimited |
| CHURCH 100 | 59 | 100 | ? | congregational |
| CHURCH 500 | 149 | 500 | ? | congregational |
| CHURCH 1000+ | 299 | 1000+ | ? | congregational |

### Promo codes

Discount code management (route `promo-codes.js`, mounted on `/promo-codes`):

- `GET /promo-codes` — list all codes (requires `GODMODE`)
- `POST /promo-codes` — create a code (`code`, `dias_extra`, `tipo`, `descuento_porcentaje`, `duracion_mesi`, `max_usos`, `expiresAt`) — `GODMODE`
- `POST /promo-codes/toggle` — enable/disable a code (`id`, `activo`) — `GODMODE`
- `GET /promo-codes/validar/:code` — validate a code (public) → `{ valido, code, tipo, dias_extra, descuento_porcentaje, duracion_mesi }`

Payment providers (MercadoPago `POST /mp/...`, PayPal `POST /paypal/...`, Stripe `POST /stripe/...`, Transfer `POST /transferencia/...`) follow the same pattern: they create an order/preapproval and return an approval URL; webhooks reconcile the status (fail-checked on signature).

---

## 5. Internal service layer

Business logic is extracted from the routes into `backend/src/lib/services/`:

### `authService.js`

- `login({ email, password, device, ip, rememberMe })` → `{ token, refreshToken, expiresIn, user }`
- `me(accessToken)` → user
- `refresh(refreshToken)` → `{ token, refreshToken, expiresIn, user, cookieOptions, nuevoRefresh }`
- `oauthBridge(bridge, device, ip)` → OAuth session
- `logout(refreshToken)` → `{ ok: true }`
- `listSesiones(accessToken, refreshToken)` → active sessions
- `revocaSessione(accessToken, sessionId)` → `{ ok: true }`
- `revocaTutte(accessToken)` → `{ ok: true }`
- `forgotPassword(email)` → `{ ok, mensaje }`
- `resetPassword({ email, codigo, password })` → `{ ok, mensaje }`
- `crearCuenta(params)` → registration result (see `POST /registro/crear`)
- `issueVerificationCode(userId, email, nombre)` → `{ envio, codigo }`

Domain errors thrown as `AuthError` with `{ code, status, error }`, mapped to HTTP responses by the routes.

### `verificationService.js`

- `sendCode({ email, nombre })` → sends verification code
- `verifyCode({ email, codigo })` → verifies code and activates email
- `resendCode({ email })` → resends code

### `tenantService.js`

- `getTenantConfig(iglesiaId)` → reads church config
- `setTenantConfig(iglesiaId, values)` → upserts church config
- `removeTenantConfig(iglesiaId, keys)` → removes config keys

Each service receives plain parameters and returns data, with no dependency on Express `req`/`res` objects. Routes remain thin wrappers that speak HTTP and delegate logic to the services.

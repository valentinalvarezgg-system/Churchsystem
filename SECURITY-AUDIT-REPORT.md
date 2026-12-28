# SECURITY AUDIT REPORT — Church System

**Subject:** Security audit of the backend + frontend codebase  
**Directory:** `/Users/valentinalvarez/Documents/Progetto predefinito/Church Sistem/church-system-alpha`  
**Date:** 25/12/2026  
**Status:** First issue  
**Scope:** `backend/src/server.js`, `backend/src/routes/auth.js`, `backend/src/routes/registro.js`, `backend/src/routes/verificacion.js`, `backend/src/middlewares/auth.js`, `backend/src/lib/email.js`, `backend/src/lib/sessions.js`, `frontend/src/services/api.js`, `frontend/src/pages/Registro.jsx`, `frontend/src/pages/SetupWizard.jsx`

---

## 1. Executive Summary

The codebase presents several good practices already implemented (helmet with CSP, refresh token in an httpOnly cookie, token rotation with compare-and-swap, passwords hashed with bcrypt, structured logs with pino and redacted sensitive fields). However, **significant gaps** emerge on:

- **Missing rate limiting** on critical endpoints (registro, email code sending, forgot/reset password)
- **No persistent lockout** against brute-force on login (in-memory counter, resets on restart)
- **Exposure of verification codes** in non-production environments in API responses
- **Email enumeration** on `/verificacion/enviar` (404 if the user does not exist) and `/registro/crear` (409 if the email is already registered)
- **Weak input validation** on the backend (no formal validation of email/password, body not schema-validated)
- **Unstructured security logs** for anomalous access, password resets, failed attempts beyond the threshold

**1 Critical, 5 High, 5 Medium, 4 Low** findings were identified (detailed summary below).

---

## 2. Detailed Findings

### CRITICAL

#### C1 — No rate limiting on `/registro/crear` (account creation)

**File:line:** `backend/src/routes/registro.js:60` (handler), mounted on `backend/src/server.js:318` (`app.use('/registro', registroRouter)`)

**Description:** The account creation endpoint has no rate limiting. An attacker can create unlimited accounts, abusing the free trials (30 days), flooding the database and consuming email credits (Resend). There is no limit either per IP or per email.

**Risk:** Service abuse, resource exhaustion (DB, email), creation of spam accounts, possible DoS on email sending services.

**Recommended fix:** Add `express-rate-limit` on `router.post('/crear', ...)` with a reasonable window (e.g., 5 accounts per hour per email/IP) and a combined IP + email key.

---

### HIGH

#### A1 — No rate limiting on `/verificacion/enviar` and `/verificacion/reenviar`

**File:line:** `backend/src/routes/verificacion.js:26` (enviar), `backend/src/routes/verificacion.js:88` (reenviar)

**Description:** The email verification code sending and resending endpoints have no rate limiting. An attacker can send hundreds of emails to other people's addresses (email bombing / Resend abuse).

**Risk:** Mail service abuse, spam complaint from Resend, harassment of the targeted email addresses, unexpected financial cost.

**Recommended fix:** Rate limit per email (e.g., 3 sends per hour per address) and bucket key on the normalized email address.

---

#### A2 — No rate limiting on `/auth/forgot-password` and `/auth/reset-password`

**File:line:** `backend/src/routes/auth.js:328` (forgot-password), `backend/src/routes/auth.js:371` (reset-password)

**Description:** No limit on password recovery/reset attempts. Exposed to brute-force on the recovery code (6 digits) and to enumeration/email sending abuse.

**Risk:** Brute-force on the reset code (1 in 10^6 per attempt, but unlimited over time), email bombing, account enumeration.

**Recommended fix:** Rate limit per email on both endpoints (e.g., 5 attempts per hour for forgot-password, 10 for reset-password).

---

#### A3 — Verification code leak in non-production environment

**File:line:** `backend/src/routes/registro.js:260-263`, `backend/src/routes/verificacion.js:50`, `backend/src/routes/verificacion.js:111`, `backend/src/routes/auth.js:360`

**Description:** In non-production environments the API responses include the verification code in plain text (`codigoVerificacionDev`, `codigoDev`). An attacker who intercepts the response (or a malicious user with access to the frontend) can obtain the code and complete verifications/resets without receiving the email.

**Risk:** Compromise of the email verification and password reset flow, account takeover.

**Recommended fix:** Completely remove the code leak from API responses. In dev, log the code only server-side (logger) if needed for debugging, never in the HTTP body.

---

#### A4 — Email enumeration on `/verificacion/enviar`

**File:line:** `backend/src/routes/verificacion.js:30-31`

**Description:** If the email does not exist, the endpoint responds `404 { error: 'Usuario no encontrado' }`. If it exists, it proceeds to send. This allows an attacker to verify whether an email address is registered.

**Risk:** Enumeration of registered accounts, targeted phishing, listing of platform users.

**Recommended fix:** Always respond with `200 { ok: true }` regardless of the user's existence (same response used by forgot-password), log the event server-side without revealing it to the client.

---

#### A5 — Email enumeration on `/registro/crear`

**File:line:** `backend/src/routes/registro.js:83-84`

**Description:** If the email is already registered the endpoint responds `409 { error: 'Ya existe una cuenta con ese email' }`. Allows enumeration of existing emails.

**Risk:** Enumeration of existing accounts.

**Recommended fix:** Respond with a generic `200` (e.g., account created or "if the email was not registered you will receive a verification email") without visibly distinguishing the email-already-exists case to the client.

---

#### A6 — No persistent lockout against brute-force on login

**File:line:** `backend/src/routes/auth.js:18-21` (in-memory `failed` map), `backend/src/routes/auth.js:118-121` (10/15min threshold check)

**Description:** The failed attempts counter lives in an in-memory `Map` (`failed`). It resets when the server restarts. There is no persistent lockout on DB, no escalation (e.g., CAPTCHA after N attempts), no account lock.

**Risk:** Unlimited brute-force on passwords (the counter resets at every server restart), password spraying attacks distributed across multiple accounts are not blocked.

**Recommended fix:** Move the counter to a DB table (`login_attempts`) with persistent lockout (e.g., account lock for 15 min after 10 failures, progressive escalation), reset only after a successful login or administrator intervention.

---

### MEDIUM

#### M1 — CSP with `'unsafe-inline'` in `scriptSrc`

**File:line:** `backend/src/server.js:157-158`

**Description:** The Content-Security-Policy includes `'unsafe-inline'` for scripts, weakening the protection against XSS. An attacker able to inject inline scripts can partially bypass the CSP.

**Risk:** Execution of malicious scripts in case of XSS, theft of tokens/cookies (even though httpOnly, the access token is in memory in the frontend).

**Recommended fix:** Remove `'unsafe-inline'` from `scriptSrc`. Use nonces or hashes for the necessary inline scripts, or move all JS code to external files.

---

#### M2 — No formal input validation on the backend (body not schema-validated)

**File:line:** `backend/src/routes/registro.js:77-78`, `backend/src/routes/auth.js:111-113`, `backend/src/routes/verificacion.js:27-28`

**Description:** Validation is done by hand and is partial: `registro.js` only checks that the email is not empty and the password has at least 8 characters (no email regex, no password complexity); `auth.js` login does not validate the email format; `verificacion.js` validates neither the email format nor the code format. The `sanitizeBody` middleware (`security.js:24-32`) only removes dangerous characters, it does not validate a schema.

**Risk:** Insertion of malformed data, potential injection through unexpected fields, application logic bypass.

**Recommended fix:** Introduce a validation schema (e.g., `zod`, `joi` or a lightweight custom validator) on all routes that accept a body: email regex, minimum password complexity, field length, 6-digit numeric code.

---

#### M3 — Unstructured security logs / missing tracking of anomalous access

**File:line:** `backend/src/middlewares/security.js:34-49` (securityLogger), `backend/src/routes/auth.js` (login), `backend/src/routes/auth.js:328-418` (forgot/reset)

**Description:** `securityLogger` logs only generic 401/403/429. There is no structured tracking of: failed logins per account, password reset attempts, email code sends, access from new/anomalous IPs, password changes. The `failed` counter in auth.js is in memory only and does not produce persistent security logs.

**Risk:** Inability to detect ongoing attacks (brute-force, password spraying, anomalous access) and to perform post-incident forensics.

**Recommended fix:** Add structured security events (logger.warn with an `event` field: `LOGIN_FAILED`, `PASSWORD_RESET_REQUEST`, `EMAIL_VERIFICATION_SENT`, `ACCOUNT_LOCKOUT`, etc.) with IP, user-agent, email, timestamp, on a DB table or dedicated logs.

---

#### M4 — Session not rotated / not invalidated on login

**File:line:** `backend/src/routes/auth.js:168` (`issueSession`), `backend/src/lib/sessions.js:125-153` (`issueSession`)

**Description:** On login a new session is created without revoking the user's pre-existing sessions. If a user logs in from a new device, the old sessions remain valid. There is no revocation of previous sessions (optional but recommended given the sensitivity).

**Risk:** A session left active on a compromised device is not invalidated on the new login.

**Recommended fix:** On successful login, revoke all the user's active sessions (`revocarTodas`) before issuing the new one, or offer a "sign out of all other devices" option.

---

#### M5 — Refresh token accepted from the body as well (in addition to the httpOnly cookie)

**File:line:** `backend/src/routes/auth.js:31-32` (`extractRefreshToken`)

**Description:** `extractRefreshToken` reads the refresh token both from the `church_refresh` cookie and from `req.body.refreshToken`. Sending the refresh token in the body exposes it to intermediate logs (proxy, server access logs) and reduces the benefit of the httpOnly cookie.

**Risk:** Interception of the refresh token from logs or debugging tools.

**Recommended fix:** Accept the refresh token **only** from the httpOnly cookie. Remove the read from `req.body.refreshToken`.

---

### LOW

#### B1 — No complexity requirement for the password

**File:line:** `backend/src/routes/registro.js:78`, `backend/src/routes/auth.js:380-382`

**Description:** The password only requires at least 8 characters. No requirement for uppercase letters, numbers, symbols or greater length.

**Risk:** Weak passwords easier to guess/brute-force.

**Recommended fix:** Add a complexity requirement (e.g., at least 10 characters with one uppercase letter, one number and one symbol) or use a password strength indicator on the frontend + validation on the backend.

---

#### B2 — Weak email validation (absence of formal regex)

**File:line:** `backend/src/routes/registro.js:77`, `backend/src/routes/verificacion.js:12-16`, `backend/src/routes/auth.js:111-112`

**Description:** The email is only `trim()`-ed and `toLowerCase()`-ed. No format validation (e.g., presence of `@`, valid domain).

**Risk:** Malformed email addresses accepted, email delivery failures, potential abuse.

**Recommended fix:** Add an email validation regex on all routes that accept an email.

---

#### B3 — Security headers not configured explicitly (reliance on helmet defaults)

**File:line:** `backend/src/server.js:153-171`

**Description:** `helmet` is configured only for `contentSecurityPolicy` and `crossOriginEmbedderPolicy: false`. The `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` headers are not set explicitly in the code (they rely on helmet defaults, if enabled). This is not guaranteed across all helmet versions.

**Risk:** Mime-sniffing, referrer leakage, missing defense-in-depth headers.

**Recommended fix:** Explicitly add `noSniff: true`, `referrerPolicy: { policy: 'strict-origin-when-cross-origin' }`, `crossOriginOpenerPolicy` and `permissionsPolicy` in the helmet configuration, or dedicated middleware.

---

#### B4 — Access token and refresh token in `localStorage` in native apps (Capacitor)

**File:line:** `frontend/src/services/api.js:31-44`, `frontend/src/services/api.js:50-57`

**Description:** In native apps the access token and the refresh token are stored in `localStorage`, exposed to XSS and to any code executed in the webview.

**Risk:** Theft of session tokens via XSS or malicious code in the webview.

**Recommended fix:** Use native secure storage (iOS Keychain / Android EncryptedSharedPreferences) for tokens in native apps. To be planned as an improvement.

---

#### B5 — Endpoint `/registro/verificar/:tenantId` exposes tenant existence

**File:line:** `backend/src/routes/registro.js:273-280`

**Description:** The endpoint returns `disponibile: true/false` based on the tenant's existence. Allows enumeration of church/tenant names.

**Risk:** Enumeration of registered organizations.

**Recommended fix:** Remove the endpoint or make it accessible only when authenticated, or return a generic response without distinguishing.

---

#### B6 — 500 error exposes internal details in non-production

**File:line:** `backend/src/routes/registro.js:267`, `backend/src/middlewares/security.js:80`

**Description:** In non-production environments the 500 error returns `err.message`, which can include SQL query details, table names or stack traces.

**Risk:** Information disclosure that facilitates subsequent attacks (SQL injection reconnaissance).

**Recommended fix:** In production always return a generic message (`Errore interno`). In non-production log the details server-side but do not return them to the client.

---

#### B7 — `Deprecation` and `Link` headers on `/auth/registro`

**File:line:** `backend/src/routes/auth.js:196-197`

**Description:** The deprecated endpoint explicitly exposes the version and the successor through standard HTTP headers. Minor information but useful to an attacker for mapping API versions.

**Risk:** API fingerprinting (low).

**Recommended fix:** Remove or limit these headers in production.

---

## 3. Quick Wins (fix < 30 minutes each)

These interventions can be applied individually in a short time:

| # | Fix | File | Estimated time |
|---|-----|------|---------------|
| Q1 | Add `express-rate-limit` on `/registro/crear` (e.g., 5/hour per email/IP) | `backend/src/routes/registro.js`, `server.js` | 15 min |
| Q2 | Add `express-rate-limit` on `/verificacion/enviar` and `/reenviar` (e.g., 3/hour per email) | `backend/src/routes/verificacion.js` | 15 min |
| Q3 | Add `express-rate-limit` on `/auth/forgot-password` and `/reset-password` (e.g., 5/hour per email) | `backend/src/routes/auth.js` | 15 min |
| Q4 | Remove `codigoVerificacionDev` / `codigoDev` from API responses (registro, verificacion, forgot-password) | `registro.js:260-263`, `verificacion.js:50,111`, `auth.js:360` | 10 min |
| Q5 | Make `/verificacion/enviar` indistinguishable (always respond 200, log existence only server-side) | `verificacion.js:30-31` | 10 min |
| Q6 | Add email validation regex on all routes that accept an email | `registro.js:77`, `verificacion.js:12`, `auth.js:111` | 15 min |
| Q7 | Add explicit `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` headers | `server.js:153-171` (helmet config) | 10 min |
| Q8 | Remove `'unsafe-inline'` from the CSP `scriptSrc` (or use nonce/hash) | `server.js:157-158` | 15 min |
| Q9 | Accept refresh token only from the httpOnly cookie (remove read from body) | `auth.js:31-32` | 10 min |
| Q10 | On 500 error do not return `err.message` to the client in any environment (log server-side only) | `security.js:80`, `registro.js:267` | 10 min |

---

## 4. Requires Refactoring (complex fixes)

| # | Refactoring | Files involved | Complexity |
|---|-------------|----------------|-------------|
| R1 | **Persistent lockout on login**: DB table `login_attempts`, account lock after N failures, escalation, reset only on successful login or admin intervention. Survives restart. | `auth.js:18-21, 118-121`, new DB table, `middlewares/security.js` | High |
| R2 | **Input schema validation**: introduce `zod`/`joi` or a custom validator on all backend routes (email, password complexity, codes, body fields). | `registro.js`, `auth.js`, `verificacion.js`, `security.js` | Medium |
| R3 | **Session rotation on login**: revoke all active sessions of the user before issuing the new one (or offer an explicit option). | `auth.js:168`, `sessions.js:125-153` | Medium |
| R4 | **Structured security log**: table/events for `LOGIN_FAILED`, `PASSWORD_RESET_REQUEST`, `EMAIL_SENT`, `ACCOUNT_LOCKOUT`, `ANOMALOUS_ACCESS` with IP, user-agent, email, timestamp. | `security.js`, `auth.js`, `registro.js`, `verificacion.js` | Medium |
| R5 | **Native secure storage for tokens**: replace `localStorage` with Keychain/Keystore in Capacitor native apps. | `frontend/src/services/api.js` | High |
| R6 | **Remove refresh token from the body**: bind it exclusively to the httpOnly cookie, verify all callers. | `auth.js`, `api.js` | Medium |
| R7 | **CSRF protection**: evaluate CSRF tokens or strict SameSite for state-changing endpoints (considering that the access token is in memory and not in a cookie, the risk is limited to the refresh cookie). | `server.js` (CORS/cookie), `auth.js` | Medium |

---

## 5. Priority Matrix (recommended)

| Priority | Findings | Action |
|----------|---------|--------|
| **P1 (immediate)** | C1, A1, A2, A3, A4 | Rate limiting, remove the code leaks, eliminate email enumeration on verificacion |
| **P2 (short term)** | A5, A6, M1, M3, Q1-Q10 | Persistent lockout, CSP hardening, security logs, quick wins |
| **P3 (medium term)** | M2, M4, M5, B1, B2, R2, R3, R6 | Schema validation, session rotation, input validation |
| **P4 (long term)** | B4, B5, B6, B7, R4, R5, R7 | Native secure storage, forensic logs, CSRF, remove tenant enumeration |

---

## 6. Note on what is already good (positives to keep)

- `helmet` with CSP and `frameAncestors: 'self'`, `objectSrc: 'none'`
- `app.disable('x-powered-by')`
- Refresh token in an `httpOnly` cookie, `secure` in production, `sameSite`
- Refresh token rotation with compare-and-swap (`rotateSessionById`), `SESION_INVALIDA` on race condition
- Passwords hashed with `bcrypt` (10 salt rounds)
- `trust proxy` for real IPs behind Cloudflare
- Pino logger with `redact` of `authorization`, `password`, `token`, `refreshToken`, `JWT_SECRET`, `RESEND_API_KEY`
- `errorHandler` that does not expose stack in production
- Audit log (`registrar`) on successful login
- `requireAuth` verifies `activo`, `deletedAt`, `iglesiaId`, `expira`

---

## 7. Recommended Next Steps

1. Apply the **Quick Wins** (Q1-Q10) in a single PR.
2. Design and implement **persistent lockout** (R1) and **schema validation** (R2).
3. Remove the verification code leak (A3) before any deploy to staging/production.
4. Add security tests (rate limit, email enumeration, generic 500 response) to the CI suite.

---

*Report generated from a static code audit. No dynamic execution / penetration test was performed at this stage.*

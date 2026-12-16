# Threat model: Church System
<!-- threat-model-format: 1 -->

## System
Multi-tenant SaaS for church management (people, services/attendance, pastoral
follow-up, communication, billing): Node/Express API + React SPA + landing
pages, PostgreSQL (Neon, raw `pg`), operated by the owner for tenant churches
at `churchsystem.com.ar`. The same code runs a LAN-only local edition when
`CHURCH_LOCAL_EDITION=1`. Tests, ops scripts and docs in the repo do not serve
runtime traffic; the runtime entry point is `backend/src/server.js`.
Canonical production hosting (owner Mac via Cloudflare Tunnel vs Render) is
unresolved in the docs `(assumed)`. This is a first-version draft: no owner
priority statements were found in `SECURITY.md`/docs reviewed, so derived
entries are marked `(assumed)`.

## Principals
- P1 Anonymous internet party: unauthenticated HTTP clients, including a QR
  holder and, in local edition, any LAN peer. Controls: request paths/bodies/
  query params, QR token in URL, signup/login/OAuth callback parameters.
  Trusted for: nothing.
- P2 External provider system (Meta, Resend, Mercado Pago, Stripe, PayPal,
  Google, Apple): controls webhook payloads and provider identity assertions.
  Trusted for: signed/verified provider assertions only `(assumed)`.
- P3 Church member (portal user): controls own login credentials and profile
  fields through the member portal. Trusted for: own-tenant profile and
  attendance reads.
- P4 Tenant user (LIDER, STAFF, CONSOLIDACION, PASTOR_CULTO): controls
  authenticated tenant-API input for their own `iglesiaId`. Trusted for:
  operations their role allows inside their own tenant.
- P5 Tenant administrator (PASTOR_GENERAL): controls tenant configuration,
  user administration, payment creation and imports/exports. Trusted for:
  tenant administration, except platform credentials (see S6).
- P6 Platform owner (GODMODE, `es_superadmin`): controls all tenants, plans,
  suspensions and platform credentials. Trusted for: platform operation.
- P7 Operator/CI: controls environment variables, host, DB and deploy
  pipeline. Trusted for: deployment and secret provisioning.

## Assets
- A1 Tenant isolation: another tenant's people, attendance, finances and
  configuration become readable or writable.
- A2 Accounts and sessions: password hashes, JWTs and refresh tokens enable
  account, tenant or GodMode takeover.
- A3 Platform/provider secrets: `JWT_SECRET`, `QR_SECRET` and payment, email,
  AI and messaging tokens enable forged auth, payments or messages.
- A4 Payment integrity: a plan activates without the matching frozen amount.
- A5 Congregant personal data: contact details, birthdates, attendance and
  pastoral follow-up data are exposed or altered.
- A6 Outbound messaging capacity and sender reputation (email/WhatsApp/SMS).
- A7 Database and backups: tenant data is destroyed or held unavailable.

## Wanted
- W1 A tenant reads or writes another tenant's data through the tenant API,
  export or import paths `(assumed)`. Where: S3, S4. Why: A1/A5.
- W2 Authentication bypass, session/refresh-token reuse, or escalation from a
  tenant user to GodMode `(assumed)`. Where: S2, S6. Why: A2/A3.
- W3 A forged or replayed payment callback/capture activates a plan without
  the matching frozen amount `(assumed)`. Where: S5. Why: A4.
- W4 A forged or replayed QR check-in token creates false attendance or
  enumerates members outside the service window `(assumed)`. Where: S1.
  Why: A5.
- W5 A tenant administrator overwrites platform/provider credentials
  `(assumed)`. Where: S6. Why: A3.
- W6 A spoofed provider webhook triggers inbound-mail routing or messaging
  actions `(assumed)`. Where: S8. Why: A6.
- W7 A non-local party creates the first administrator of a local-edition
  install `(assumed)`. Where: S9. Why: A2.
- W8 A crafted spreadsheet import corrupts data beyond its tenant or exhausts
  resources `(assumed)`. Where: S4. Why: A1/A7.

## Not wanted

None stated in the documents reviewed for this draft.

## Validation
- V1 A finding names the principal, the request/input, the handler path to
  the sink, and the affected tenant or scope `(assumed)`.
- V2 Check a finding with the CI suite: `node --test --test-concurrency=1 backend/tests/*.test.js`
  (`.github/workflows/deploy.yml`), plus `pnpm build` in `frontend/` for UI
  findings.
- V3 A payment finding shows the amount/order frozen server-side at creation
  and the amount the activation path actually validated `(assumed)`.

## Surfaces
### S1 Public QR check-in
- paths: `backend/src/routes/checkin.js`
- reached by: P1
- input: culto id and QR token in the URL, public search query, check-in body
- invariants:
  - I1 Minting a QR URL requires an authenticated user and a culto belonging
    to that user's tenant. Enforced: `backend/src/routes/checkin.js` `router.get('/token/:cultoId', requireAuth, ...)`
  - I2 Public endpoints require `tok` equal to the token derived from
    `QR_SECRET`, and outside local edition the process refuses to start
    without `QR_SECRET`. Enforced: `backend/src/routes/checkin.js` `SECRET_QR`, `token`
  - I3 Public info/search handlers only serve a culto whose date is within
    one day of today. Enforced: `backend/src/routes/checkin.js` `cultoEnVentana`
- sinks: attendance writes, member-name search disclosure

### S2 Identity, sessions and member portal
- paths: `backend/src/routes/auth.js`, `backend/src/routes/oauth.js`, `backend/src/routes/miembro.js`, `backend/src/routes/sesiones.js`, `backend/src/routes/verificacion.js`, `backend/src/routes/registro.js`, `backend/src/lib/sessions.js`, `backend/src/middlewares/auth.js`
- reached by: P1, P2, P3, P4, P5, P6
- input: credentials, refresh token (cookie/body), OAuth codes and ID tokens,
  member-portal credentials and profile fields
- invariants:
  - I1 `requireAuth` verifies the JWT, then re-reads the user from the DB and
    rejects missing, inactive, tenant-less (except GODMODE) or
    subscription-expired accounts; `req.user.iglesiaId` comes from that DB
    row. Enforced: `backend/src/middlewares/auth.js` `requireAuth`, `requiredSecret`
  - I2 Access tokens expire in 15 minutes; refresh tokens are stored only as
    SHA-256 hashes and set as an httpOnly cookie (Secure in production).
    Enforced: `backend/src/lib/sessions.js` `signAccessToken`, `hash`, `getCookieOptions`
  - I3 Password login compares against the stored bcrypt hash.
    Enforced: `backend/src/routes/auth.js` `router.post('/login', ...)`
  - I4 Apple ID tokens are verified RS256 against Apple's JWKS with issuer
    and audience checks. Enforced: `backend/src/routes/oauth.js` `jwt.verify` (Apple branch)
  - I5 The member portal requires a `MIEMBRO`-scoped token whose persona
    exists in the token's tenant and is not inactive.
    Enforced: `backend/src/middlewares/auth.js` `requireMiembro`
- sinks: session issuance/revocation rows, account creation, password reset

### S3 Tenant operational API
- paths: `backend/src/routes/personas.js`, `backend/src/routes/grupos.js`, `backend/src/routes/cultos.js`, `backend/src/routes/seguimiento.js`, `backend/src/routes/ministerios.js`, `backend/src/routes/consolidacion.js`, `backend/src/routes/discipulado.js`, `backend/src/routes/busqueda.js`, `backend/src/routes/stats.js`, `backend/src/routes/reportes.js`, `backend/src/routes/historial.js`, `backend/src/routes/comunicados.js`, `backend/src/routes/eventos.js`, `backend/src/routes/alertas.js`, `backend/src/routes/inventario.js`, `backend/src/routes/culto-asignaciones.js`, `backend/src/routes/persona_perfil.js`
- reached by: P4, P5
- input: JSON bodies, path ids and query filters for that tenant's records;
  client-supplied tenant ids are not trusted (see G1)
- invariants:
  - I1 Sampled handlers reject a missing tenant and scope queries with
    `"iglesiaId"=$n` taken from `req.user.iglesiaId`, plus
    `"deletedAt" IS NULL`. Enforced: `backend/src/routes/personas.js` `router.get('/', requireAuth, ...)`, `router.get('/:id', requireAuth, ...)`
  - I2 Sampled queries pass user values as `pg` parameters (`$1..$n`), not
    string interpolation. Enforced: `backend/src/routes/personas.js` `pgOne`/`pgExec` call sites
- sinks: tenant Postgres reads/writes (people, services, groups, reports)

### S4 Import and export files
- paths: `backend/src/routes/import.js`, `backend/src/routes/export.js`, `backend/src/lib/xlsx-safe.js`
- reached by: P4, P5
- input: base64-encoded XLSX file, column mapping, export selectors
- invariants:
  - I1 Import requires a valid base64 payload of at most 5 MB decoded.
    Enforced: `backend/src/routes/import.js` `decodeBase64Excel`
  - I2 Import rejects files over 5,000 rows before inserting.
    Enforced: `backend/src/routes/import.js` `MAX_IMPORT_ROWS` checks in `/preview` and `/personas`
  - I3 Imported rows are inserted under the caller's tenant id.
    Enforced: `backend/src/routes/import.js` `router.post('/personas', requireAuth, ...)`
  - I4 Exports require auth and tenant-scope every sampled query.
    Enforced: `backend/src/routes/export.js` `router.get('/personas', requireAuth, ...)`
- sinks: XLSX parser, bulk tenant inserts, generated download files

### S5 Payments and billing activation
- paths: `backend/src/routes/mercadopago.js`, `backend/src/routes/stripe.js`, `backend/src/routes/paypal.js`, `backend/src/routes/transferencia.js`, `backend/src/routes/subscriptions.js`, `backend/src/routes/plan.js`, `backend/src/routes/promo-codes.js`
- reached by: P1, P2, P5
- input: provider webhook bodies and signatures, PayPal return query
  (`token`, `ref`), checkout creation parameters, transfer requests
- invariants:
  - I1 Mercado Pago: in production a missing webhook secret processes
    nothing (503) and a wrong secret is rejected (401); the payment is
    re-fetched server-to-server and must be approved, match the referenced
    tenant, be previously unseen, and equal the plan price less promo before
    activation. Enforced: `backend/src/routes/mercadopago.js` `router.post('/webhook', ...)`
  - I2 Stripe: without webhook secret/key nothing is processed; the
    signature over the raw body is verified first, and only a paid
    `checkout.session.completed` with deduped payment id and amount/currency
    equal to the frozen expectation activates a plan.
    Enforced: `backend/src/routes/stripe.js` `router.post('/webhook', ...)`, `stripe.webhooks.constructEvent`
  - I3 PayPal: capture is validated before capture — stored order id must
    match, order must be APPROVED, and amount/currency must match the frozen
    expectation. Enforced: `backend/src/routes/paypal.js` `router.get('/capturar', ...)`
  - I4 Creating payment orders/preferences and transfer requests requires
    PASTOR_GENERAL. Enforced: `backend/src/routes/mercadopago.js` `router.post('/crear-preferencia', requireAuth, requireRol('PASTOR_GENERAL'), ...)`; `backend/src/routes/paypal.js` `router.post('/crear-orden', requireAuth, requireRol('PASTOR_GENERAL'), ...)`; `backend/src/routes/transferencia.js` `router.post('/solicitar', requireAuth, requireRol('PASTOR_GENERAL'), ...)`
- sinks: plan/subscription activation, tenant billing configuration

### S6 GodMode and platform configuration
- paths: `backend/src/routes/godmode.js`, `backend/src/routes/config.js`
- reached by: P5, P6
- input: owner login credentials, tenant config PUT body, GodMode actions
- invariants:
  - I1 Every GodMode request re-verifies `es_superadmin` and `activo` against
    the DB. Enforced: `backend/src/routes/godmode.js` `requiereSuperadmin`, `gdProtect`
  - I2 Only `POST /godmode/login` issues a GODMODE-scope session, only after
    a bcrypt match for a superadmin (dummy-hash compare otherwise), rate
    limited per email. Enforced: `backend/src/routes/godmode.js` `router.post('/login', ...)`, `godmodeLoginLimiter`, `esSuper`
  - I3 GodMode login successes and denials are audit-logged.
    Enforced: `backend/src/routes/godmode.js` `auditLog`
  - I4 A tenant-driven config PUT cannot change platform credentials
    (AI/email API keys) unless the caller is a DB-verified superadmin; the
    PUT itself requires PASTOR_GENERAL.
    Enforced: `backend/src/routes/config.js` `router.put('/', requireAuth, requireRol('PASTOR_GENERAL'), ...)`, `CRED_PLATAFORMA` check
- sinks: cross-tenant plan/user changes, platform credential writes, audit log

### S7 Edge, static serving and deployment config
- paths: `backend/src/server.js`, `backend/src/middlewares/security.js`, `backend/src/lib/env.js`, `.github/workflows/*.yml`, `render.yaml`, `fly.toml`
- reached by: P1, P7
- input: HTTP headers (Origin, Host), request bodies, CI/deploy configuration
- invariants:
  - I1 Responses carry an enforced helmet CSP (`default-src 'self'`,
    `object-src 'none'`) with a report endpoint.
    Enforced: `backend/src/server.js` `helmet({...})` mount, `app.post('/csp-report', ...)`
  - I2 Browser origins outside the allowlist (plus `CORS_ORIGINS`/
    `ALLOWED_ORIGINS`) are rejected; credentialed CORS is allowlist-only.
    Enforced: `backend/src/server.js` `allowedOrigins`, `cors({...})` origin callback
  - I3 Bodies are sanitized globally, JSON is limited to 10 MB, and
    `/stripe/webhook` is raw-parsed before the JSON parser.
    Enforced: `backend/src/server.js` `sanitizeBody` mount, `express.raw` mount; `backend/src/middlewares/security.js` `sanitizeBody`
  - I4 Failed logins are rate limited to 10/hour per attempted email.
    Enforced: `backend/src/server.js` `app.use('/auth/login', rateLimit({...}))`
  - I5 Legally hidden modules (finanzas, oracion) return 404 by default in
    production. Enforced: `backend/src/server.js` `blockLegalModule`, `LEGAL_HIDE_FINANZAS_ORACION`
  - I6 Startup fails on an invalid `DATABASE_URL` and, in production, on
    `NODE_TLS_REJECT_UNAUTHORIZED=0`, `ALLOW_LEGACY_SQLJS=true`, or missing
    public URL. Enforced: `backend/src/lib/env.js` `requireLaunchEnvironment`, `assertLaunchEnvironment`
- sinks: response headers, SPA/static file serving, CI deploy jobs

### S8 Provider inbound webhooks (email/WhatsApp)
- paths: `backend/src/routes/resend-inbound.js`, `backend/src/routes/whatsapp.js`, `backend/src/whatsapp/whatsapp.webhook.js`, `backend/src/whatsapp/whatsapp.router.js`
- reached by: P1, P2
- input: webhook headers/query/body claiming to be Resend or Meta
- invariants:
  - I1 Resend inbound fails closed: with no configured secret every request
    is rejected, otherwise a timing-safe secret match is required.
    Enforced: `backend/src/routes/resend-inbound.js` `isAuthorizedInbound`
  - I2 Meta webhook subscription handshake only succeeds when
    `hub.mode=subscribe` and the verify token equals the configured token.
    Enforced: `backend/src/whatsapp/whatsapp.webhook.js` `verifyWebhookToken`
- sinks: contact-mail routing, WhatsApp message/template handling

### S9 Local-edition setup
- paths: `backend/src/routes/setup.js`, `backend/src/lib/local-network.js`
- reached by: P1
- input: first-admin/church creation fields from a LAN peer
- invariants:
  - I1 In local edition, setup creation from a non-local request is rejected
    (403), re-checked inside the handler. Enforced: `backend/src/server.js` `app.use('/api/setup', ...)`; `backend/src/routes/setup.js` `router.post('/', ...)` with `isLocalRequest`
  - I2 In local edition, public registration routes return 404.
    Enforced: `backend/src/server.js` `app.post(['/registro/crear', '/auth/registro'], ...)`
  - I3 The setup page is only enabled in local edition or non-production,
    and in local edition only while no user exists.
    Enforced: `backend/src/server.js` `setupPageEnabled`, `setupPending`
- sinks: first administrator and initial church creation

## Global invariants
- G1 The tenant id for authenticated requests comes from the DB-re-read user
  record, never from client input. Enforced: `backend/src/middlewares/auth.js` `requireAuth`
- G2 A missing or known-weak `JWT_SECRET` throws at authentication time.
  Enforced: `backend/src/middlewares/auth.js` `requiredSecret`

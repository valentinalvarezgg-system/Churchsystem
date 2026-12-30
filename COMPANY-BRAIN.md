# Church System — Company Brain

> Source-of-truth document for the company and the product. A single page to answer
> what we sell, to whom, at what price, and what state everything is in.
> **Canonical sources:** `backend/src/lib/billing.js` (prices and limits — rules over any
> other document), `BITACORA.md` (status and pending items), `landing/` (public copy).
> Updated: 2026-12-22. Product version: **3.3.2**.

---

## 1. What it is

Church System is a **multi-tenant SaaS for church management**: each church operates isolated
(its people, services, finances, and permissions are never mixed with others), with internal roles
(general pastor, service pastor, consolidation, staff, leader) and data separated by
`iglesiaId` in every query.

In one line: **a church's weekly operation —people, services, attendance, pastoral follow-up,
and communication— in a single system, without spreadsheets.**

## 2. Who it's for

- Churches in Latin America (Argentina, Brazil, Chile, Colombia, Mexico, Peru, Uruguay) and the
  Hispanic/English-speaking community in the U.S.
- Product languages: Spanish (Rioplatense on the landing page), Portuguese, and English.
- Commercial segments: **Individual** (pastor/leader/small team, operates alone) and
  **Congregational** (full church, extended team and mass communication).

## 3. What it solves (modules by domain)

| Domain | What it does |
|---|---|
| People | Profile per person (contact, status, date of birth, service day/shift), search, relatives, import from Excel with preview and per-row errors (max 5,000 rows / 5 MB), free CSV template at `/miembros` |
| Services and attendance | Recurring services, check-in with a **unique QR per service** valid only that day: the person scans with their phone camera, is looked up and confirmed; first time is recorded as a visitor; relatives can be confirmed from the same screen; live counting; statistics per service with comparison and regular absences |
| Follow-up | Consolidation, alerts for people not attending or without follow-up, tasks and pastoral references |
| Ministries and groups | Ministries, members, tasks, songs/setlists, teams |
| Communication | Messages and WhatsApp: church number connected via Meta's official API, system and own templates synchronized, segmentation by service/group, meeting reminder, history. SMS depending on plan |
| Documents and reports | Documents per ministry (Google Drive), HTML/PDF/Excel exports with the church logo, reports and analytics (from Pro) |
| AI | Assistant with church context (recent visitors and follow-ups). Visible provider: Groq |
| Calendar/Content | Calendar of services and events, conferences, prayers (module hidden in prod, see §10) |
| Admin | Per-user roles and permissions (fine-grained permissions only on Max), seat limit per plan, audit |

## 4. Editions and channels

One single codebase. The edition is activated with `CHURCH_LOCAL_EDITION=1`:

- **Web SaaS** (main channel): `https://churchsystem.com.ar` — landing at `/`, plans at
  `/#precios` and `/descargar#planes`, signup at `/app/registro`, SEO pages `/asistencia`,
  `/miembros`, `/whatsapp`.
- **Local edition** (for churches that want their data at home): the server is a
  computer owned by the church itself (Mac/Windows); phones and tablets are only clients over the
  local network. No third-party accounts, no public signup. Beta installers at `/descargar`.
- **Mobile:** installable PWA on iPhone/iPad (Safari → Add to Home Screen) and Android; Android
  beta APK. **There is no App Store app yet** — do not claim it in any copy.
- Public surfaces for advertising: `https://churchsystem.com.ar/descargar#planes`
  (preferred) and `https://churchsystem.com.ar/#precios`.

## 5. Plans and pricing (source: `billing.js`, COMMERCIAL_PLANS)

Prices in USD/month. Local currencies (ARS, BRL, CLP, COP, MXN, PEN, UYU) derive from the
Starter exchange rate defined in `billing.js` — never recalculate on your own.

| Plan | USD/month | People | Seats (users) | WhatsApp/month | SMS/month | Access tier |
|---|---|---|---|---|---|---|
| Free | 0 | 50 | 1 | 0 | 0 | Starter |
| Starter | 12 | 150 | 3 | 100 | 0 | Starter |
| Pro | 24 | 500 | 10 | 400 | 0 | Pro |
| Max | 39 | 1.000 | 25 | 800 | 50 | Max |
| Church 100 | 59 | 100 | unlimited | 1.200 | 100 | PRO |
| Church 500 | 149 | 500 | unlimited | 4.000 | 300 | MAX |
| Church 1000+ | 299 | 1.000+ | unlimited | 8.000 | 800 | MAX |

- **Trial:** new signups with a 30-day trial (effective PRO tier).
- The difference between segments is not about core features: it's **capacity, seats, and
  communication volume**. Church stands out for unlimited seats + backup + volume.
- Real gates by tier: analytics and backup from Pro; fine-grained permissions only on Max; Excel with
  AI mapping only Max/Church 500+ (manual spreadsheet import does not depend on the tier).
- The seat limit is actually enforced (403 `SEATS_LIMIT` when creating users or joining
  a full church with a token).
- **There is no "sites" entity**: do not promise multi-site as a feature.
- Any price/limit that gets published (landing, ads, docs) must match
  `billing.js`. Change a number there and propagate to landing, signup, and `/descargar`.

## 6. Payments

Methods visible at checkout: **Mercado Pago** (AR/BR/CL/CO/MX/PE/UY), **PayPal**, and
**manual transfer** (approved from GodMode). Stripe exists in the code but is paused.

- **Mercado Pago:** production configured (AR account token + webhook secret, gate
  verified). Checkout with real preapprovals tested up to creating the subscription
  (201 pending). **The E2E test with real payer approval is still missing.** Promo codes with %
  at creation; daily job that restores the list price when `promo_hasta` expires
  (implemented 2026-12-15; verify the PUT shape against MP sandbox before the
  first real promo).
- **PayPal:** configured in **sandbox** and tested end to end (order captured,
  plan activated). Live credentials already validated. Switching to live = loading Live credentials +
  `PAYPAL_ENV=live` + restart. The capture with a real account will still be pending.
- **Stripe:** complete code (hosted Checkout — 3DS/SCA is executed by Stripe on its page;
  webhooks reconciled with the amount frozen when creating the session) but **no keys in
  production** (recovery access lost). Requires test keys and then live keys.
- Payment security (lane 2026-12-15): signed and fail-closed webhooks, amount/currency
  reconciliation against what was frozen when creating the operation, idempotency/dedup, validation
  **before** capturing on PayPal, Apple ID token verified against JWKS (a client-built
  token is no longer accepted). 3DS: there is no in-house implementation and no cards pass through
  our servers; all card authentication happens inside each
  provider's checkout (hosted/redirect). See the 3DS eval in the BITÁCORA (79/100; E2E testing
  with a card requiring a challenge is still missing for when test keys are available).
- Downloadable/printable payment receipt at `/comprobante`.

## 7. Technical architecture (summary)

- **Backend:** Node.js + Express (ES modules), Postgres with raw `pg` — **no ORM at
  runtime**, `$1…$n` placeholders, PascalCase tables in quotes. One domain = one file
  in `backend/src/routes/*.js` (~60 routers). Key helpers: `lib/pg.js`, `lib/billing.js`,
  `lib/tenant-config.js` (update-first config writing, without depending on UNIQUE),
  `lib/email.js`, `lib/error-page.js`, `lib/jobs.js`.
- **Frontend:** React 18 + Vite + React Router, code splitting per page, a single
  HTTP channel (`services/api.js`), ES/PT/EN i18n, no `alert()`/`confirm()`.
- **Multi-tenancy:** every filter by `iglesiaId`; `deletedAt IS NULL` on reads.
- **Deploy:** copy of production on the owner's Mac (`~/.local/church-system`, backend +
  landing + `frontend/dist`) served by Cloudflare Tunnel. There is also a service on
  Render from the repo. **Still to confirm which one is the public canonical** and shut down the other.
  The `dist` is committed to the repo on purpose.
- **CI:** green on ephemeral Postgres (full suite file by file with `DATABASE_URL`).
- **Backups:** daily local dump + copy to R2 (`churchsystem-backups`). No lifecycle
  (trivial growth, conscious decision).
- **Domain email:** Cloudflare Email Routing (support/contact/sales/legal/
  security aliases) to Gmail; mail no longer depends on Google Workspace.

## 8. Internal operations (GodMode)

- Single owner panel at `/vault` (alias `/godmode`), login only at `/vault-login` with the
  `owner@` account (GODMODE role, `es_superadmin`); blocked from `/auth/login` and OAuth.
  Every request re-verifies `es_superadmin` against the DB. No web recovery by design.
- GodMode operates on **all** churches: plans, expirations, suspensions, payments,
  pending transfers, support tickets, global activity, and action audit.
- Churches are identified by **name + `#id` always visible** (two churches can have the
  same name; the id is the stable disambiguator). The real name lives in
  `Configuracion.nombre_iglesia` and is mirrored to `"Iglesia".nombre` when saved; public signup
  requires a real name (2–80 characters).
- Support: guided bot inside the app with a persisted ticket and a structured email to
  `soporte@` of the domain.

## 9. Commercial status (honest)

- **Traffic:** the landing page alone generates ~0 organic signups (47 visits to `/registro` in 3.3
  days, almost all from the owner testing). The bottleneck is distribution, not features.
- **Real customers today:** the owner (his church, with real usage data) and **2 QA testers**
  with an extended plan for helping find bugs. **There is no paying pipeline yet.**
- **Initial channel decided:** personal outreach + onboarding concierge (importing
  the database on a call), 60-second video demo of QR check-in, real case of the
  owner's church.
- **Hard claims rule:** no invented testimonials, user numbers, ratings, or guarantees.
  Only verifiable facts from `billing.js`, the landing, or the BITÁCORA.

## 10. Current legal decisions

- **Finances and Prayer hidden in production** (`LEGAL_HIDE_FINANZAS_ORACION`, default with
  `NODE_ENV=production`): modules built but not visible; they have a versioned terms v1.0
  gate. The SEO page `/finanzas` is written in the repo but **not published**
  on purpose. Do not enable without professional legal review.
- Prices and promos: the promo discount is applied when creating the operation; its reversal upon
  expiry (`promo_hasta`) already has a daily job. The MP legacy webhook secret travels in the
  `?secret=` query (harden to HMAC `x-signature` when that flow is touched).

## 11. Strategic pending items

**Real charging**
1. Mercado Pago E2E with real payer approval (buyer account ≠ seller account) and
   cancel the test subscription.
2. Switch PayPal to live (Live credentials + `PAYPAL_ENV=live`) after accepting the sandbox
   test.
3. Recover Stripe access and load test keys (+ `checkout.session.completed` webhook).

**Distribution (the real bottleneck)**
4. 60 s video demo (QR check-in on a Sunday) and public case of the owner's church.
5. Tutorials/YouTube and directory listings with **real** reviews.
6. Submit the sitemap in Google Search Console and Bing; www→apex rule at the edge of
   Cloudflare (the redirect already exists in code).

**Product and platform**
7. Confirm canonical deploy (Mac tunnel vs Render) and shut down the other path.
8. Mobile acceptance on real hardware: Google login/Android deeplink, QR scanner, FCM push,
   persistence on iPhone. Paid Apple Developer account for TestFlight/iOS.
9. Rotate the Groq key of church 2 (it went through chat at the time) and apply the same
   hygiene to any secret that has gone through chat: rotate at the source, move to env vars,
   delete backups.
10. Reactivate `/finanzas` (route + sitemap) only once the legal block is lifted.

## 12. Minimal glossary

- **IglesiaId**: tenant. Every piece of data belongs to a church; the join token (`IGL-…`) adds
  users to an existing church.
- **Seats**: internal users that each plan allows (do not confuse with people).
- **Access tier** (STARTER/PRO/MAX): level of features enabled by a commercial plan.
- **GodMode**: owner panel across all churches; the `owner@` account lives in the
  root church `GODMODE-ROOT`.
- **Local edition**: same code with `CHURCH_LOCAL_EDITION=1`; data on the church's
  computer, access over LAN.

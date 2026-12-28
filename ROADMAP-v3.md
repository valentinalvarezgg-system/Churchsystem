# Roadmap to v3.0 — Church System

> Base status: v2.8.1 in production. 45 backend routes, 3 plans (Starter/Pro/Max),
> Postgres with indexes on iglesiaId, emails (Resend) operational, password recovery OK,
> push (VAPID), WhatsApp (Twilio). Production via Cloudflare Tunnel → Mac.
>
> This document is a PROPOSAL to discuss and prioritize. It does not start getting built
> until Valentin confirms what fits into his vision of v3.0 and in what order.

---

## ⚠️ Open question for Valentin
You have a v3.0 in mind. To align, tell me which of these axes is the heart of your v3.0
(can be more than one):
- **A) Real monetization** — actually charging for subscriptions (today the plans exist but there is no automatic charging).
- **B) Robustness/scale** — to withstand many churches without falling over, with tests and CI.
- **C) Product/features** — new pastoral capabilities (AI, finances, mobile app, etc.).
- **D) Something else you have in mind** — tell me about it.

The stuff below covers all 4 axes so you have the complete map.

---

## BLOCK 1 — Technical foundations (a must before scaling)
This isn't "features" but it's what separates a project that grows from one that breaks.

### 1.1 — Automated tests (TODAY: 0 tests)
- There's not a single test. Every change is validated by hand. As it grows, this becomes unsustainable.
- Proposal: Vitest for backend (critical endpoints: auth, login, plans, people CRUD) + some frontend ones.
- Start with auth and plan gating (what hurts most if it breaks).
- Risk: low. Benefit: very high. **Candidate to start now.**

### 1.2 — CI/CD (TODAY: manual build + push)
- Today you build by hand and push. A GitHub Action that runs tests + lint on every push prevents bugs from reaching main.
- Optional: auto-deploy (but since it's Cloudflare→Mac, the trigger needs some thought).

### 1.3 — Major dependency upgrades (TODAY: 7 behind + 3 dependabot vulns)
- Express 4→5, Prisma 6→7, bcryptjs 2→3, helmet 7→8, dotenv 16→17, express-rate-limit 7→8.
- **Express 5 is breaking** — it changes async error handling, routes, middleware. Requires full QA afterwards.
- Recommendation: do it in a separate branch, one dep at a time, with the tests from 1.1 already done. NOT automatic.
- The 3 dependabot vulns are moderate — review which ones they are and whether real usage affects them.

### 1.4 — Environment variables and secrets
- Today `.env` has secrets in plain text (normal in dev). For v3.0 with real charges, evaluate a secrets manager.

---

## BLOCK 2 — Monetization (if the axis is A)
Today the tables `payments`, `subscription_plans`, `promo_codes` exist but charging is not automated.

### 2.1 — Real payment gateway
- For Argentina: **Mercado Pago** (recurring subscriptions) is the natural choice. Stripe if you aim international.
- Flow: plan signup → checkout → webhook that activates the plan → automatic renewal.
- Payment failure handling, automatic downgrade, grace period.

### 2.2 — In-app subscription management
- So the pastor can see their plan, change it, view invoices, cancel — without writing to you.
- The /planes page already exists; it just needs to be connected to real charging.

### 2.3 — Invoicing
- Receipts/invoices. In AR, if you invoice, evaluate integration with AFIP or a receipt system.

---

## BLOCK 3 — Product / Pastoral features (if the axis is C)

### 3.1 — Church finances (there's a `Finanza` table but the module is disabled: /finanzas → redirect to /)
- Tithes and offerings, income/expense categories, financial reports, export.
- Probably a MAX module. Sensitive — requires fine-grained permissions.

### 3.2 — Prayer (there's an `Oracion` + `OracionApoyo` table but /oracion redirects to /)
- Prayer request wall, "I'm praying for this", answer tracking.

### 3.3 — Expanded AI (today there's excel-IA and asistente-IA)
- Assistant that answers about the church's data ("who hasn't come in the last 3 weeks?").
- Automatic summaries, follow-up suggestions, detection of people at risk of drifting away.

### 3.4 — Mobile app / full PWA
- There's already mobile QR check-in + push. Still missing: making the pastoral panel an installable PWA with basic offline support.

### 3.5 — Improved mass communication
- WhatsApp is already there (Twilio). Add: segmented campaigns, templates, scheduled sends, open metrics.

### 3.6 — Member portal
- Today the system is for pastoral staff. A portal where the member sees their groups, events, and records their attendance.

---

## BLOCK 4 — UX and perceived quality (cross-cutting, adds to any axis)

### 4.1 — New pastor onboarding
- The first login defines whether they stay. Guided wizard: create church → first data → invite team.

### 4.2 — Refactor of giant pages
- `Configuracion.jsx` (54K), `Perfil.jsx` (51K), `Registro.jsx` (43K) are huge files.
- Splitting them into components improves maintainability and reduces bugs.

### 4.3 — Accessibility and responsive
- Audit real mobile (not just desktop), contrast, keyboard navigation.

### 4.4 — Full internationalization
- There's already i18n (multi-currency, multi-language). Complete coverage — there are hardcoded texts in Spanish (e.g.: the recovery page we put together today).

---

## BLOCK 5 — Observability and operations (if the axis is B)

### 5.1 — Monitoring and alerts
- Today: logs in files. If the server goes down at 3am, do you find out? Health checks + alert (email/WhatsApp to you).
- External uptime monitoring.

### 5.2 — Verified automatic backups
- There's a backup script. Automate it (cron), verify that restore works, retention.

### 5.3 — Audit and security
- There's already AuditLog. Expand: access log, failed login attempts, sensitive changes.
- Rate limiting per endpoint (today it's global).

---

## Suggested order (my opinion, adjustable)
1. **Block 1.1 (tests) + 1.3 (deps)** — solid base before building on top.
2. What you choose as the v3.0 axis (A/B/C).
3. Block 4 (UX) in parallel, little by little.

---

_Generated during the QA+emails session. Pending: Valentin's validation on the scope of v3.0._

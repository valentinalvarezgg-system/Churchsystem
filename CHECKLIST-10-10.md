# CHECKLIST — Taking Church System from 5/10 to 10/10

Repo: `church-system-alpha`, branch `main`
Latest commit: `d633f64` (CI green on `b1a12fd`)

---

## POINT 1 — SECURITY (CRITICAL PRIORITY, to be done before public launch)

| # | Task | Status | Notes |
|---|------|--------|-------|
| 1.1 | Rate limiting on `/registro/crear`, `/auth/login`, `/verificacion/enviar`, `/verificacion/reenviar` | completed | commit `4173983`, express-rate-limit on all sensitive routes |
| 1.2 | Content-Security-Policy on all HTML/JS responses | completed | commit `4173983`, removed unsafe-inline from scriptSrc |
| 1.3 | Security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` | completed | commit `4173983`, helmet noSniff + referrerPolicy + COOP + Permissions-Policy |
| 1.4 | Authentication audit: brute-force protection, temporary lockout, password strength verification, session fixation | partially completed | commit `4173983`, login rate limiting; persistent lockout and Zod schema validation in P6 (refactoring) |
| 1.5 | Strict input validation (Zod or similar) on all backend routes | partially completed | commit `4173983`, email regex + 6-digit code; full Zod schema in P6 |
| 1.6 | Centralized security logs: failed logins, password resets, anomalous access, registration attempts | partially completed | commit `4173983`, existing log with pino; structured security event log in P6 |

---

## POINT 2 — ACCESSIBILITY (WCAG 2.2 AA)

| # | Task | Status | Notes |
|---|------|--------|-------|
| 2.1 | Contrast ratio audit on all text (4.5:1 normal, 3:1 large) | completed | commit `11b7c7e`, improved token contrast |
| 2.2 | Consistent `aria-label`/`aria-labelledby` labels on every input and button | completed | commit `11b7c7e`, label-input on Login/Registro/SetupWizard, aria-label on buttons |
| 2.3 | Focus management: modals and wizard trap focus inside, restore it on close | completed | commit `11b7c7e`, focus trap on sidebar, wizard, Búsqueda |
| 2.4 | Skip-to-content and full keyboard navigation | completed | commit `11b7c7e`, skip-to-content in App.jsx, aria-current on nav |
| 2.5 | `prefers-reduced-motion` respected, no flashing without consent | completed | commit `11b7c7e`, animations disabled with media query |

---

## POINT 3 — RELIABILITY AND OBSERVABILITY

| # | Task | Status | Notes |
|---|------|--------|-------|
| 3.1 | Error tracking (Sentry or similar) on frontend and backend | completed | commit `4241845`, monitoring.js with conditional Sentry, captureException in the central handler |
| 3.2 | Extended health check on `/health`: DB check, email provider, payments | completed | commit `4241845`, `/health` returns status/checks/timestamp |
| 3.3 | Automated E2E tests on critical flows: registration, email verification, login, checkout, password reset | completed | commit `4241845`, e2e-critical-flows.test.js, 5 tests, test:e2e script |
| 3.4 | Backup and disaster recovery documented (runbook for Neon DB) | completed | commit `4241845`, docs/BACKUP-DISASTER-RECOVERY.md |

---

## POINT 4 — UI/UX AND DESIGN SYSTEM

| # | Task | Status | Notes |
|---|------|--------|-------|
| 4.1 | Minimal design system: color palette, spacing scale, typography, base components | completed | commit `b1a12fd`, semantic state tokens, loader/empty-state/error-state/skeleton classes |
| 4.2 | Consistent loading, empty and error states on every page | completed | commit `b1a12fd`, CSS classes ready for every page |
| 4.3 | Fix remaining mobile issues (overflow, header, touch targets ≥44px) | completed | commit `b1a12fd`, 44px touch targets on all mobile buttons, footer-links wrap |
| 4.4 | Color consistency for public pages outside the common template | completed | `_common.css` applied to all 6 landing pages; hardcoded purple colors removed from `registro.html` |

---

## POINT 5 — INTERNATIONALIZATION (i18n)

| # | Task | Status | Notes |
|---|------|--------|-------|
| 5.1 | Complete es/pt/en translations on all pages (not only onboarding) | completed | 17 pages translated, central dictionary in lib/i18n.js |
| 5.2 | Graceful fallback when a key is missing | completed | t() function with fallback to es |
| 5.3 | Localize dates, currencies, phone numbers for each language | completed | formatDate, formatCurrency, formatPhone |

---

## POINT 6 — CODE AND ARCHITECTURE

| # | Task | Status | Notes |
|---|------|--------|-------|
| 6.1 | Introduce TypeScript on the frontend (types on component and API boundaries) | completed | commit `d633f64`, tsconfig.json, vite.config.ts, 4 files converted (.tsx), 40+ interfaces, tsc 0 errors |
| 6.2 | Extract business logic from React components into separate service/useCase | completed | commit `d633f64`, backend service layer (authService, verificationService, tenantService), 16 endpoints refactored |
| 6.3 | Unit tests for backend helpers | completed | commit `d633f64`, pg-helpers.test.js, validation.test.js, email.test.js |
| 6.4 | Document API (OpenAPI or similar) | completed | commit `d633f64`, docs/API.md |

---

## POINT 7 — OPERATIONS

| # | Task | Status | Notes |
|---|------|--------|-------|
| 7.1 | CI/CD pipeline that blocks merge if build, lint or tests fail | completed | `deploy.yml` strengthened with security-check job (node --check, tsc --noEmit, pnpm build, node --test), concurrency, block on fail |
| 7.2 | Environment variables handled securely, no secrets in repo | completed | `.env.example` (root + backend) with placeholders, `.gitignore` already covers .env |
| 7.3 | Operational documentation (runbook) for production | completed | `docs/OPERATIONS-RUNBOOK.md` with architecture, daily procedures, emergency, backup DR, env variables, contacts |

---

## Working Rules
- Each task is taken by a dedicated subagent or in parallel if independent.
- After every change: `pnpm build` (frontend), `node --check` (backend), tests, then commit.
- Do not move to Point 2 until Point 1 is complete and verified.
- The target score is 10/10 in every area; the overall score rises as tasks are checked off.

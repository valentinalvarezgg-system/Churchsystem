# Church System — v3.3.1

**Enterprise-grade multi-tenant SaaS for pastoral management.**  
Church System is a complete platform for churches and ministries to manage people, attendance, groups, discipleship, communications, finances, and events — all under a single secure tenant isolation model.

[![Version 3.3.1](https://img.shields.io/badge/version-3.3.1-blue)](https://github.com/valentinalvarezgg-system/Churchsystem)
[![License: Private](https://img.shields.io/badge/license-Private-red)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20+-green)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-blue)](https://neon.tech/)
[![React 18](https://img.shields.io/badge/React-18-blue)](https://reactjs.org/)

---

## Product Overview

Church System helps evangelical churches and ministries digitize their operations with a mobile-first, role-based SaaS platform. Every church is a fully isolated tenant with its own data, users, plans, and configuration. The system supports multi-language (ES / PT / EN), multi-currency billing, QR check-in, WhatsApp messaging, AI assistance, and comprehensive audit logging.

### Core Capabilities

| Domain | Features |
|--------|----------|
| **People Management** | Member profiles, family history, spiritual status, groups, roles, custom discipleship requirements |
| **Attendance & Check-in** | QR-based check-in per service, visitor registration, real-time counting, family confirmation |
| **Groups & Discipleship** | Cells, groups, discipleship pipeline, leadership pipeline, relationship tree |
| **Pastoral Care** | Follow-up tracking, prayer requests, pastoral notes, consolidated reporting |
| **Communications** | Internal messaging, broadcast announcements, email + WhatsApp (Meta Business API) |
| **Finance** | Tithes, offerings, expenses, monthly summaries, Excel export |
| **Events & Calendar** | Unified calendar, service scheduling, event management |
| **Billing & Plans** | Free / Starter / Pro / Max / Church plans, Stripe & Mercado Pago, 30-day trial |
| **AI Assistant** | Pastoral chat with Groq (single provider), Excel analysis with AI |
| **Administration** | Role-based access control (5 roles + GODMODE), audit logs, session management, invitations |

---

## Technical Stack

| Layer | Technology |
|-------|------------|
| **Backend** | Node.js 20+ + Express (ESM) |
| **Database** | PostgreSQL via [Neon](https://neon.tech) |
| **Frontend** | React 18 + Vite 5 |
| **Styling** | Vanilla CSS · Tahoe design system · Light/Dark tokens · Mobile-first |
| **Email** | Resend (outbound + inbound webhook) |
| **Payments** | Mercado Pago · Stripe · PayPal |
| **AI** | Groq (`openai/gpt-oss-20b`) — single provider |
| **Notifications** | Web Push (VAPID) |
| **Package Manager** | pnpm |

---

## Architecture

Church System follows a **multi-tenant architecture** where every request is scoped to a tenant (`iglesiaId`). All data access is filtered by tenant, and cross-tenant access is strictly prohibited.

### Security Layers

- **Tenant isolation**: Every query includes `WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL`
- **Rate limiting**: Per-IP and per-email limits on registration, login, and email verification endpoints
- **CORS**: Dynamic origin validation against `x-forwarded-host`/`host` and `ALLOWED_ORIGINS`
- **Authentication**: JWT access tokens (in-memory) + `httpOnly` refresh tokens with rotation
- **CSP**: Content Security Policy in enforce mode, no `unsafe-inline` for scripts
- **Input validation**: Schema validation on all mutating endpoints

### User Roles

| Role | Scope |
|------|-------|
| `PASTOR_GENERAL` | Full church administration |
| `PASTOR_CULTO` | People, groups, attendance, messages |
| `CONSOLIDACION` | Follow-ups, alerts, reports, history |
| `STAFF` | Daily operations (people, groups, messages) |
| `LIDER` | Dashboard and read-only views |
| `GODMODE` | SaaS owner panel (cross-tenant, product owner only) |

---

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+
- PostgreSQL database (Neon recommended)
- Resend account (for email)
- Mercado Pago or Stripe credentials (for payments)

### Installation

```bash
# Clone the repository
git clone git@github.com:valentinalvarezgg-system/Churchsystem.git
cd Churchsystem

# Install root dependencies
pnpm install

# Backend setup
cd backend
cp .env.example .env
# Edit .env with your credentials (DATABASE_URL, JWT_SECRET, RESEND_API_KEY, etc.)
pnpm install
node src/server.js

# Frontend setup (another terminal)
cd ../frontend
cp .env.example .env
pnpm install
pnpm dev
```

| Service | URL |
|---------|-----|
| Backend API | `http://localhost:4000` |
| Frontend Dev | `http://localhost:5173` |
| Health Check | `http://localhost:4000/health` |

### Environment Variables

Create `.env` files from `.env.example` in both `backend/` and `frontend/`.

**Critical backend variables:**

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `JWT_SECRET` | Signing key for access tokens | Yes |
| `NODE_ENV` | `development` or `production` | Yes |
| `RESEND_API_KEY` | Email sending API key | Yes |
| `EMAIL_FROM` | Verified sender address | Yes |
| `QR_SECRET` | Secret for QR check-in tokens | Yes |
| `MP_ACCESS_TOKEN` | Mercado Pago access token | For payments |
| `STRIPE_SECRET_KEY` | Stripe secret key | For payments |
| `GROQ_API_KEY` | AI assistant API key | For AI features |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Web Push VAPID pair | For notifications |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth | Optional |
| `APPLE_*` | Apple Sign In credentials | Optional |

---

## API Reference

All backend routes are prefixed with `/` and require authentication unless marked public.

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/auth/login` | POST | No | Authenticate user |
| `/auth/refresh` | POST | No | Refresh access token |
| `/registro/crear` | POST | No | Register new church + admin |
| `/verificacion/enviar` | POST | No | Send verification email |
| `/verificacion/verificar` | POST | No | Verify email code |
| `/personas` | GET/POST | Yes | List/create people |
| `/personas/:id` | GET/PUT/DELETE | Yes | Person CRUD |
| `/grupos` | GET/POST | Yes | Groups CRUD |
| `/asistencia` | GET | Yes | Attendance records |
| `/checkin` | GET/POST | Yes | QR check-in admin |
| `/mensajes` | GET/POST | Yes | Internal messaging |
| `/alertas` | GET | Yes | Pastoral alerts |
| `/reportes` | GET | Yes | Reports with export |
| `/configuracion` | GET/PUT | Yes | Church configuration |
| `/plan/lista` | GET | No | Available plans |
| `/health` | GET | No | Health check |
| `/export/personas` | GET | Yes | Excel export |

All mutating endpoints return tenant-scoped data. Cross-tenant access returns `404` or `403`.

---

## Deployment

### Production Checklist

1. **Database**: Provision a PostgreSQL database (Neon recommended) and set `DATABASE_URL`
2. **Environment**: Copy `.env.example` to `.env` and fill in all required values
3. **Build frontend**: `cd frontend && pnpm build` — the `dist/` folder is served directly
4. **Migrate**: Ensure all schema migrations have run against the production database
5. **Start backend**: `cd backend && node src/server.js`
6. **Verify**: `curl https://your-domain.com/health` should return `{"status":"ok"}`

### CI/CD

The repository includes GitHub Actions workflows that:

- Build the frontend on every push to `main`
- Run backend syntax checks (`node --check`)
- Run TypeScript type checking (`tsc --noEmit`)
- Execute the test suite against a disposable PostgreSQL instance
- Block merges if any check fails

### Branch Strategy

- `main` — Production-ready code. All merges must pass CI.
- `develop` — Integration branch for active development.

All other branches have been removed. Create feature branches from `develop` and merge via pull request.

---

## Project Structure

```
Churchsystem/
├── backend/
│   ├── src/
│   │   ├── server.js              # Entry point — CORS, rate-limit, security headers
│   │   ├── routes/                # 30+ REST endpoints
│   │   ├── middlewares/           # auth, plan, security
│   │   ├── lib/                   # pg helpers, email, billing, logger
│   │   └── utils/                 # audit logger
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── main.jsx               # React entry point
│   │   ├── App.jsx                # Router + ErrorBoundary
│   │   ├── index.css              # Global styles
│   │   ├── theme.css              # Design tokens
│   │   ├── pages/                 # Lazy-loaded route pages
│   │   ├── components/            # Reusable UI components
│   │   ├── services/              # API client
│   │   └── utils/                 # i18n, legal helpers
│   └── package.json
├── landing/
│   └── index.html                 # Public marketing page
├── docs/
│   ├── API.md                     # Complete API documentation
│   ├── BACKUP-DISASTER-RECOVERY.md
│   └── OPERATIONS-RUNBOOK.md
├── package.json                   # Root (version 3.3.1)
├── .env.example                   # Environment template
├── CLAUDE.md                      # AI agent instructions
└── BITACORA.md                    # Project change log (source of truth)
```

---

## Security

Church System follows security best practices:

- **No secrets in git**: `.env` files are gitignored; use `.env.example` as template
- **Rate limiting**: Registration, login, and email verification are rate-limited
- **Tenant isolation**: Every data access is filtered by `iglesiaId`
- **Audit logging**: All create/update/delete actions are logged with user, action, and timestamp
- **Secure headers**: CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`

For security concerns, contact `soporte@churchsystem.com.ar`.

---

## Support & Operations

- **Health check**: `GET /health`
- **Documentation**: `docs/API.md`, `docs/OPERATIONS-RUNBOOK.md`, `docs/BACKUP-DISASTER-RECOVERY.md`
- **Change log**: `BITACORA.md` (source of truth for project state)
- **Support**: soporte@churchsystem.com.ar

---

## License

Private — All rights reserved  
© 2024-2026 Church System

---

*Church System v3.3.1 — Built for churches, designed for scale.*
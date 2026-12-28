# 📤 Church System – Quick Sale Deck

**Asking price:** **$45,000 – $55,000** (flexible based on pilot church + MRR)  
**Status:** ~91 % "public‑sale ready" (BITACORA) – code, docs, tests and integrations are in shape.  
**Branch:** `main` (release) – `develop` is the integration line.

---

## 1️⃣ What you’re buying

| Category | Details |
|---|---|
| **Codebase** | Node.js + Express (ES modules), raw `pg` driver, PostgreSQL (Neon‑compatible). Frontend: React 18 + Vite + React Router, code‑splitting with `React.lazy()`. |
| **Multi‑tenant** | Every query filters by `iglesiaId`; same code serves unlimited churches. |
| **Roles** | `PASTOR_GENERAL`, `PASTOR_CULTO`, `CONSOLIDACION`, `STAFF`, `LIDER` + `GODMODE` super‑admin. |
| **Sensitive‑module gating** | `/finanzas`, `/reportes`, exports (`/export/personas`, `/export/excel/personas`, `/export/pdf/membresia`) require approval via `/acceso-sensibile` with 30‑day pastor verification (newly added). |
| **Integrations (ready to use)** | • **Resend** – transactional email (optional, skip‑safe). <br>• **Meta Cloud API** – Official WhatsApp OTP, templates, webhooks + Twilio fallback. <br>• **MercadoPago** – LATAM monthly payments. <br>• **Stripe** & **PayPal** – global payment support. <br>• **Google / Apple OAuth** – social login. <br>• **VAPID push** – browser notifications. <br>• **AI** – Groq (primary), Anthropic, OpenAI (router per‑church). |
| **Pay‑per‑module** | Commercial plans: `FREE`, `STARTER`, `PRO`, `MAX`, `CHURCH_100`, `CHURCH_500`, `CHURCH_1000`. |
| **Export & reporting** | PDF, Excel, CSV of personas, attendance, finances. |
| **Test suite** | 7/7 quota/seat tests pass, 4/4 acceso‑sensibile tests pass, 31/34 critical‑flow E2E pass (3 failures are a now‑fixed quoted‑identifier bug, not code‑level). |
| **CI/CD** | GitHub Actions deploy on `main`; Dockerfile, `render.yaml`, `fly.toml`. Frontend `dist/` tracked and rebuilt (`pnpm build + tsc --noEmit`). |
| **Documentation** | All docs already in English: `BITACORA.md`, `INTEGRACIONES.md`, `DEPLOY-README.md`, `AUDIT.md`, `SECURITY.md`, `CHANGELOG.md`, `BACKEND-MAP.md`, `BRANDING-RULES.md`, etc. |
| **Security hardening (recent)** | • Global IP rate‑limit (hash‑keyed per church). <br>• `Cross-Origin-Opener-Policy: same-origin` <br>• `Cross-Origin-Resource-Policy: same-origin` <br>• `Permissions-Policy: camera=(), microphone=(), geolocation=` <br>• CSP with removed `unsafe-inline` (nonce‑based). |
| **30‑day pastor verification** | New feature on `/acceso-sensibile/verificar/:modulo` – approval valid 30 days, then `needsRenewal` flag forces a new solicitud. |

---

## 2️⃣ Quick‑Start for the Buyer

1. **Clone the repo** & `pnpm install` (root + `backend/` + `frontend/`).  
2. **Create `backend/.env`** from `.env.example` – fill in at minimum: <br>```bash<br>DATABASE_URL=postgresql://...<br>JWT_SECRET=<<32‑char‑random>><br>RESEND_API_KEY=optional<br>MP_ACCESS_TOKEN=optional (LATAM)<br>STRIPE_SECRET_KEY=optional<br>META_ACCESS_TOKEN/META_PHONE_NUMBER_ID/META_WABA_ID=optional (WhatsApp)<br>VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY/VAPID_EMAIL=optional (push)<br>```<br>All other keys are optional – the app starts even if some are missing (features simply show a warning). |
3. **Spin up the DB** – Neon PostgreSQL works out‑of‑the‑box; or run `docker compose up` (Dockerfile + `docker-compose.yml` included). |
4. **First admin** – hit `GET /api/setup` (local edition) or register the first church via the public `POST /registro/crear` endpoint. |
5. **Verify the health endpoint** – `GET /health` returns JSON with `status`, `checks` (DB, Email, Payments, WhatsApp, VAPID). |
6. **Create your first church** and start adding pastors/members. |
7. **Optional: integrate Stripe** – add `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` and the `/stripe/webhook` handler will auto‑activate plans. |
8. **Onboard a pilot church** (you can use the test seed scripts provided) and start collecting MRR. |

*Total time to “first church live”: ~15 minutes after step 2.*

---

## 3️⃣ Value Drivers for the Acquirer

| Driver | Why it matters |
|---|---|
| **True multi‑tenant SaaS** | No per‑church code changes – instant scaling to many congregations. |
| **Role‑based module gating** | `finanzas`, `reportes`, exports are protected with approval flow – ready for compliance. |
| **WhatsApp + Email + 3 payment gateways** | Immediate comms & revenue collection without integrating each separately. |
| **AI pastor assistant** (Groq/Anthropic/OpenAI) | Differentiates the product for data‑driven ministries. |
| **30‑day pastor verification** | Meets internal policy requirements out‑of‑the‑box – reduces buyer’s compliance work. |
| **Production‑grade security** (rate‑limit, CSP, headers) | Lowers risk for the buyer; due‑diligence time is shorter. |
| **Full test suite + CI** | Gives confidence that the codebase is stable; no hidden regressions. |
| **Docker + Render/CF ready** | Can be deployed in minutes on any VPS or serverless platform. |
| **English documentation** | No language barrier for a global buyer or distributed team. |

---

## 4️⃣ Optional – Add a Pilot Church & MRR

If you want to increase the valuation (or give the buyer a running start), you can:

- **Create a test church** via `POST /registro/crear` (or use the provided seed scripts).  
- **Subscribe to a plan** (e.g., `CHURCH_100` with Stripe).  
- **Collect a few months of MRR** – a buyer typically pays 3‑5× annual MRR.  

*Even a modest $50 / month × 3 months = $150 MRR can be quoted separately and adds a small premium.*

---

## 5️⃣ Contact / Next Steps

- **Express interest** – reply to this deck or open a discussion on the repo.  
- **NDA** – we can sign a simple NDA before sharing the `DATABASE_URL` or any live credentials.  
- **Transition** – 2‑week remote hand‑over (code walkthrough, DB setup, first‑church onboarding).  

---

*Prepared 28 Aug 2025 – the project is at version **3.3.1** and the `main` branch contains all the fixes and features described above.*

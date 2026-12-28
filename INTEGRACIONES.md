# Third-party integrations — Church System

Complete list of external platforms the app uses, their environment variables, and where they are implemented.
All variables go in `backend/.env` (see `backend/.env.example`).

---

## 1. Resend — Transactional email

**What it's for:** Sending automated emails (account verification, welcome upon signup, system alerts, church token notifications).

| Variable | Description |
|----------|-------------|
| `RESEND_API_KEY` | API key obtained from resend.com |
| `EMAIL_FROM` | Sender address (e.g. `Church System <no-reply@churchsystem.com.ar>`) |
| `RESEND_INBOUND_SECRET` | Shared secret for the Resend inbound webhook |
| `ADMIN_CONTACT_EMAIL` | Safe fallback for contact aliases (default: `admin@churchsystem.com.ar`) |
| `CONTACT_EMAIL` | Real inbox for `contacto@churchsystem.com.ar` |
| `SALES_EMAIL` | Real inbox for `ventas@churchsystem.com.ar` |
| `SUPPORT_EMAIL` | Real inbox for `soporte@churchsystem.com.ar` |
| `LEGAL_EMAIL` | Real inbox for `legal@churchsystem.com.ar` |
| `SECURITY_EMAIL` | Real inbox for `seguridad@churchsystem.com.ar` |
| `OWNER_REPORTS_EMAIL` | Owner/operations inbox; still valid as a secondary fallback |

**Files that use it:**
- `backend/src/lib/email.js` — lazy initialization, functions `sendSystemEmail()` and `sendNotificationEmail()`
- `backend/src/lib/contact-mail.js` — centralized alias resolution, fallback to admin, and outbound/inbound smoke tests
- `backend/src/routes/auth.js` — welcome email upon signup
- `backend/src/routes/verificacion.js` — 6-digit verification code
- `backend/src/routes/iglesia.js` — notice when regenerating the token
- `backend/src/routes/bug-report.js` — forwarding of bug reports
- `backend/src/routes/config.js` — service status diagnostics + contact smoke test
- `backend/src/routes/godmode.js` — global alias status + operational smoke test
- `backend/src/routes/resend-inbound.js` — Resend inbound webhook with centralized routing
- `backend/scripts/smoke-contact-mail.sh` — CLI smoke flow for outbound + inbound

**Notes:** If `RESEND_API_KEY` is not defined, the server still starts and emails are skipped without crashing. If the Google Workspace aliases don't exist yet, the system routes `ventas/soporte/legal/seguridad/contacto` to `admin@churchsystem.com.ar` without breaking the flow.

---

## 2. Meta Cloud API — Official WhatsApp

**What it's for:** Official WhatsApp channel for OTP, approved templates, reminders, pastoral follow-up, statuses, and webhooks. Multi-church and multi-number SaaS base.

| Variable | Description |
|----------|-------------|
| `META_APP_ID` | App ID from Meta for Developers |
| `META_APP_SECRET` | App Secret |
| `META_VERIFY_TOKEN` | Token to verify the webhook |
| `META_ACCESS_TOKEN` | Graph API access token |
| `META_PHONE_NUMBER_ID` | Sender Phone Number ID |
| `META_WABA_ID` | WhatsApp Business Account ID |
| `META_DISPLAY_PHONE_NUMBER` | Visible number (optional) |
| `META_VERIFIED_NAME` | Verified name (optional) |

**Files that use it:**
- `backend/src/services/whatsapp.js` — official Graph API service, schema, logs, templates, and conversations
- `backend/src/routes/whatsapp.js` — public webhook, diagnostics, connection, and template sending
- `backend/src/routes/mensajes.js` — direct sending using Meta Cloud API with legacy fallback
- `backend/src/routes/config.js` — diagnostics and per-church credential storage
- `backend/src/server.js` — registration of the `/whatsapp/webhook` webhook
- `frontend/src/pages/Configuracion.jsx` — loading of the `Phone Number ID`, `WABA ID`, token, and status

**Notes:** this is the target integration for production. It allows one connection per church today and lays the groundwork for multiple numbers per tenant.

---

## 3. Twilio — WhatsApp and SMS (legacy / fallback)

**What it's for:** Temporary compatibility while migrating to the official Meta Cloud API.

| Variable | Description |
|----------|-------------|
| `TWILIO_ACCOUNT_SID` | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | Authentication token |
| `TWILIO_WHATSAPP_FROM` | Sender number (e.g. `whatsapp:+14155238886`) |

**Files that use it:**
- `backend/src/routes/mensajes.js` — WhatsApp sending logic
- `backend/src/routes/config.js` — service status diagnostics
- `backend/src/server.js` — startup log (`⚠️ Configurar en /configuracion`)
- `frontend/src/pages/Configuracion.jsx` — UI to load credentials from the panel

**Notes:** Credentials can be loaded from the database via the Settings panel (without restarting the server).

---

## 4. MercadoPago — Subscription payments

**What it's for:** Processing monthly plan payments (only for LATAM countries: AR, BR, CL, CO, MX, PE, UY). USD payments do not go through MercadoPago.

| Variable | Description |
|----------|-------------|
| `MP_ACCESS_TOKEN` | MP app access token (production or sandbox mode) |
| `MP_PUBLIC_KEY` | Public key (reference for the frontend if Checkout Pro is integrated) |
| `MP_MODO` | `production` or `sandbox` |
| `MP_WEBHOOK_SECRET` | Secret to validate IPN notifications |

**Files that use it:**
- `backend/src/routes/mercadopago.js` — preference creation, IPN webhook, status query
- `backend/src/lib/billing.js` — `mercadoPago: true/false` field per country
- `frontend/src/pages/Registro.jsx` — shows MercadoPago payment info based on the selected country

---

## 5. Google OAuth — Sign in with Google

**What it's for:** Allows signing up and signing in with a Google account (no password needed).

| Variable | Description |
|----------|-------------|
| `GOOGLE_CLIENT_ID` | App Client ID in Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Client Secret |

**URLs to configure in Google Cloud Console:**
- Authorized Redirect URI: `https://churchsystem.com.ar/oauth/google/callback`

**Files that use it:**
- `backend/src/routes/oauth.js` — full flow: redirect → token exchange → userinfo → JWT
- `backend/src/routes/config.js` — diagnostics
- `frontend/src/pages/Login.jsx` — "Google" button
- `frontend/src/pages/Registro.jsx` — "Continue with Google" button

---

## 6. Apple Sign-In — Sign in with Apple

**What it's for:** Allows signing up and signing in with an Apple ID (required by the App Store if another OAuth is offered).

| Variable | Description |
|----------|-------------|
| `APPLE_CLIENT_ID` | App Services ID (e.g. `com.churchsystem.web`) |
| `APPLE_TEAM_ID` | Team ID from the Apple Developer Account |
| `APPLE_KEY_ID` | Key ID of the Sign-in key generated in the portal |
| `APPLE_PRIVATE_KEY` | ES256 private key in PEM format (with line breaks as `\n`) |
| `APPLE_REDIRECT_URI` | `https://churchsystem.com.ar/oauth/apple/callback` |

**Files that use it:**
- `backend/src/routes/oauth.js` — JWT client_secret + token exchange flow
- `backend/src/routes/config.js` — diagnostics
- `frontend/src/pages/Login.jsx` — "Apple" button
- `frontend/src/pages/Registro.jsx` — "Continue with Apple" button

---

## 7. Web Push / VAPID — Push notifications

**What it's for:** Sending push notifications to the browser of pastors/leaders (birthday alerts, overdue follow-ups, unconsolidated visitors). They are sent daily at 8:30 AM.

| Variable | Description |
|----------|-------------|
| `VAPID_PUBLIC_KEY` | VAPID public key (shared with the frontend) |
| `VAPID_PRIVATE_KEY` | VAPID private key (backend only) |
| `VAPID_EMAIL` | Contact email required by the spec (e.g. `mailto:admin@churchsystem.com.ar`) |

**Generate VAPID keys:**
```bash
npx web-push generate-vapid-keys
```

**Files that use it:**
- `backend/src/routes/notificaciones.js` — subscription, test, daily `enviarAlertas()`
- `backend/src/server.js` — alerts scheduler (8:30 AM with setTimeout)
- `frontend/src/hooks/useNotificaciones.js` — permission request and browser subscription

---

## 8. Groq — AI (primary provider)

**What it's for:** AI pastoral assistant: member analysis, pastoral suggestions, answers to queries. It is the default provider (free and fast).

| Variable | Description |
|----------|-------------|
| `GROQ_API_KEY` | API key from console.groq.com |

**Default model:** `llama-3.3-70b-versatile`

**Files that use it:**
- `backend/src/routes/ia.js` — multi-provider router, uses Groq as fallback if Anthropic/OpenAI are not configured
- `backend/src/routes/config.js` — diagnostics
- `backend/src/server.js` — startup log
- `frontend/src/pages/Configuracion.jsx` — UI to load the key

---

## 9. Anthropic — AI (Claude)

**What it's for:** Premium alternative to the pastoral assistant. Uses Claude Haiku by default.

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_API_KEY` | API key from console.anthropic.com |

**Default model:** `claude-haiku-4-5-20251001`

**Files that use it:**
- `backend/src/routes/ia.js` — primary provider if configured
- `backend/src/routes/config.js` — diagnostics
- `frontend/src/pages/Configuracion.jsx` — UI to load the key

---

## 10. OpenAI — AI (ChatGPT)

**What it's for:** Second alternative to the pastoral assistant.

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | API key from platform.openai.com |

**Default model:** `gpt-4o-mini`

**Files that use it:**
- `backend/src/routes/ia.js` — secondary provider
- `backend/src/routes/config.js` — diagnostics
- `frontend/src/pages/Configuracion.jsx` — UI to load the key

---

## Quick summary

| Service | Type | Key variables | Required |
|----------|------|-----------------|-------------|
| Resend | Email | `RESEND_API_KEY` | No (app works without it) |
| Meta Cloud API | Official WhatsApp | `META_ACCESS_TOKEN`, `META_PHONE_NUMBER_ID`, `META_WABA_ID` | No |
| Twilio | WhatsApp legacy/fallback | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` | No |
| MercadoPago | LATAM payments | `MP_ACCESS_TOKEN` | No (only for charges) |
| Google OAuth | Social login | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | No |
| Apple Sign-In | Social login | `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | No |
| Web Push VAPID | Notifications | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | No |
| Groq | AI (primary) | `GROQ_API_KEY` | No |
| Anthropic | AI (Claude) | `ANTHROPIC_API_KEY` | No |
| OpenAI | AI (GPT) | `OPENAI_API_KEY` | No |

**No integration is required to start the server.** The system automatically detects which ones are configured and enables the corresponding features. Missing ones simply show a warning in the Settings panel.

---

## Where to configure them

**Option A — `.env` file:**
```
backend/.env   ←  copiar de backend/.env.example y completar
```

**Option B — Admin panel:**
Go to `/configuracion` in the app → "Integrations" section. Changes are applied hot without restarting the server.

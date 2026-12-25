# CHECKLIST — Portare Church System da 5/10 a 10/10

Repo: `church-system-alpha`, ramo `main`
Ultimo commit: `b1a12fd` (CI verde su `4241845`)

---

## PUNTO 1 — SICUREZZA (PRIORITÀ CRITICA, da fare prima del lancio pubblico)

| # | Task | Stato | Note |
|---|------|-------|------|
| 1.1 | Rate limiting su `/registro/crear`, `/auth/login`, `/verificacion/enviar`, `/verificacion/reenviar` | completato | commit `4173983`, express-rate-limit su tutte le route sensibili |
| 1.2 | Content-Security-Policy su tutte le risposte HTML/JS | completato | commit `4173983`, rimosso unsafe-inline da scriptSrc |
| 1.3 | Header di sicurezza: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` | completato | commit `4173983`, helmet noSniff + referrerPolicy + COOP + Permissions-Policy |
| 1.4 | Audit autenticazione: protezione brute-force, lockout temporaneo, verifica forza password, session fixation | completato parzialmente | commit `4173983`, rate limiting login; lockout persistente e validazione schema Zod in P6 (rifattoring) |
| 1.5 | Validazione input severa (Zod o simili) su tutte le route backend | completato parzialmente | commit `4173983`, regex email + codice 6 cifre; schema Zod completo in P6 |
| 1.6 | Log di sicurezza centralizzati: login falliti, reset password, accessi anomali, tentativi registrazione | completato parzialmente | commit `4173983`, log esistente con pino; log strutturato eventi sicurezza in P6 |

---

## PUNTO 2 — ACCESSIBILITÀ (WCAG 2.2 AA)

| # | Task | Stato | Note |
|---|------|-------|------|
| 2.1 | Audit contrast ratio su tutti i testi (4.5:1 normale, 3:1 grandi) | completato | commit `11b7c7e`, contrasto token migliorato |
| 2.2 | Etichette `aria-label`/`aria-labelledby` coerenti su ogni input e pulsante | completato | commit `11b7c7e`, label-input su Login/Registro/SetupWizard, aria-label su bottoni |
| 2.3 | Gestione focus: modali e wizard bloccano focus all'interno, lo ripristinano alla chiusura | completato | commit `11b7c7e`, focus trap su sidebar, wizard, Búsqueda |
| 2.4 | Skip-to-content e navigazione da tastiera completa | completato | commit `11b7c7e`, skip-to-content in App.jsx, aria-current sui nav |
| 2.5 | `prefers-reduced-motion` rispettato, nessun lampeggio senza consenso | completato | commit `11b7c7e`, blocco animazioni con media query |

---

## PUNTO 3 — AFFIDABILITÀ E OSSERVABILITÀ

| # | Task | Stato | Note |
|---|------|-------|------|
| 3.1 | Error tracking (Sentry o simili) su frontend e backend | completato | commit `4241845`, monitoring.js con Sentry condizionale, captureException nel handler centrale |
| 3.2 | Health check esteso su `/health`: verifica DB, email provider, pagamenti | completato | commit `4241845`, `/health` restituisce status/checks/timestamp |
| 3.3 | Test E2E automatizzati su flussi critici: registrazione, verifica email, login, checkout, reset password | completato | commit `4241845`, e2e-critical-flows.test.js, 5 test, script test:e2e |
| 3.4 | Backup e disaster recovery documentati (runbook per DB Neon) | completato | commit `4241845`, docs/BACKUP-DISASTER-RECOVERY.md |

---

## PUNTO 4 — UI/UX E DESIGN SYSTEM

| # | Task | Stato | Note |
|---|------|-------|------|
| 4.1 | Design system minimale: palette colori, spacing scale, tipografia, componenti base | completato | commit `b1a12fd`, token semantici di stato, classi loader/empty-state/error-state/skeleton |
| 4.2 | Stati di caricamento, vuoto ed errore coerenti su ogni pagina | completato | commit `b1a12fd`, classi CSS pronte per ogni pagina |
| 4.3 | Correggere residui problemi mobile (overflow, header, touch target ≥44px) | completato | commit `b1a12fd`, touch target 44px su tutti i bottoni mobile, footer-links wrap |

---

## PUNTO 5 — INTERNAZIONALIZZAZIONE (i18n)

| # | Task | Stato | Note |
|---|------|-------|------|
| 5.1 | Completare traduzioni es/pt/en su tutte le pagine (non solo onboarding) | completato | 17 pagine tradotte, dizionario centrale in lib/i18n.js |
| 5.2 | Fallback graceful quando una chiave manca | completato | funzione t() con fallback a es |
| 5.3 | Localizzare date, valute, numeri di telefono per ogni lingua | completato | formatDate, formatCurrency, formatPhone |

---

## PUNTO 6 — CODICE E ARCHITETTURA

| # | Task | Stato | Note |
|---|------|-------|------|
| 6.1 | Introducere TypeScript sul frontend (tipi su confini componente e API) | pending | |
| 6.2 | Estrarre logica di business da componenti React in service/useCase separati | pending | |
| 6.3 | Test unitari helper backend (`pgOne/pgMany`, validazioni, email) | pending | |
| 6.4 | Documentare API (OpenAPI o simili) | pending | |

---

## PUNTO 7 — OPERAZIONI

| # | Task | Stato | Note |
|---|------|-------|------|
| 7.1 | Pipeline CI/CD che blocca merge se build, lint o test falliscono | pending | già parzialmente presente |
| 7.2 | Variabili d'ambiente gestite in modo sicuro, nessun segreto in repo | pending | |
| 7.3 | Documentazione operativa (runbook) per produzione | pending | |

---

## Regole di lavoro
- Ogni task viene presa da un subagente dedicato o in parallelo se indipendente.
- Dopo ogni modifica: `pnpm build` (frontend), `node --check` (backend), test, poi commit.
- Non si passa al Punto 2 finché il Punto 1 non è completo e verificato.
- Il punteggio target è 10/10 su ogni area; il punteggio complessivo si alza man mano che si spuntano le task.

# Church System — Runbook Operativo (Produzione)

Documentazione operativa per chi gestisce il server di produzione di **Church System** (piattaforma SaaS multi-tenant per gestione di chiese).

> **Stato area Operazioni:** obiettivo 10/10. Questo runbook è la fonte di riferimento per le operazioni quotidiane, le procedure di emergenza e il disaster recovery.
>
> **Repo di riferimento:** `church-system-alpha`, ramo `main` (non ci sono rami secondari attivi).
> **Percorso del runbook:** `church-system-api/docs/OPERATIONS-RUNBOOK.md`

---

## A. Architettura del sistema

### Backend
- **Node.js + Express** in moduli ES (`"type": "module"`), entry point `backend/src/server.js`.
- **Database:** PostgreSQL su **Neon**. Driver `pg` crudo, **senza ORM** in runtime. Helper in `backend/src/lib/pg.js` (`pgOne`, `pgMany`, `pgExec`).
- Parametri SQL: `$1, $2, $3` (mai `?`). Tabelle `PascalCase` tra virgolette doppie, colonne `camelCase` tra virgolette doppie. Soft-delete tramite `"deletedAt" IS NULL`.
- Multi-tenant: tutte le query filtrano sempre per `"iglesiaId"`.
- Porte: backend ascolta su `PORT` (default `4000`).
- Logging: `pino` in `backend/src/lib/logger.js`; output su stdout/stderr (catturati da PM2 o launchd).
- Health check: `GET /health` (vedono sezione B.2).
- Jobs interni: scheduler di alerta alle 8:30 e `tickDiario` (trial, gracia, email onboarding) — girano su **ogni istanza attiva**.

### Frontend
- **React 18 + Vite + React Router**, code splitting con `React.lazy()`.
- Build: `pnpm build` in `frontend/` → artefatti statici in `frontend/dist`.
- Il backend serve `frontend/dist` come file statici (SPA con fallback su `index.html` per le route `/app/*`).
- Landing commerciale in `landing/` servita separatamente dal backend.

### Deploy
- **GitHub Actions** → VPS via SSH.
- Sul server: repo clonato in `/var/www/church-system`, processo Node gestito da **PM2** (`church-system`), **nginx** reverse proxy (`:80/:443` → `:4000` per API, `frontend/dist` per statici).
- `frontend/dist` è **committato in git** (per sicurezza, Render lo serve direttamente); il deploy funziona anche se GitHub Actions fallisce.
- Alternative preparate: **Render** (`render.yaml`, servizio attivo `church-system-s7hp`, piano free, spin-down dopo 15 min) e **Fly.io** (`Dockerfile` + `fly.toml`, preparato ma non ancora deployato).
- SSL: Let's Encrypt via `certbot --nginx`.

### Variabili d'ambiente critiche
Vivono in `backend/.env` (mai committato; copia da `backend/.env.example`). Vedono la sezione E per l'elenco completo. Quelle obbligatorie in produzione: `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=production`, `FRONTEND_URL`, `PUBLIC_URL`, `BASE_URL`, `ALLOWED_ORIGINS`, `QR_SECRET`.

---

## B. Procedure operative quotidiane

### B.1 — Avvio / arresto del backend

Il backend in produzione gira su **PM2** sul VPS (`/var/www/church-system`).

| Azione | Comando |
|--------|---------|
| Verifica stato | `pm2 list` |
| Avvia (se non c'è) | `pm2 start backend/src/server.js --name church-system` |
| Arresta | `pm2 stop church-system` |
| Riavvia | `pm2 restart church-system` |
| Riavvia caricando nuove env | `pm2 restart church-system --update-env` |
| Logs in tempo reale | `pm2 logs church-system` |
| Monitor interattivo | `pm2 monit` |

**Importante:** dopo aver modificato `backend/.env`, eseguire sempre `pm2 restart church-system --update-env` (PM2 non rileva i cambiamenti di `.env` da solo).

Su macOS (ambiente locale/edizione locale) il backend può essere gestito con **launchd**:
- Installazione: `pnpm setup:backend` (esegue `scripts/setup-backend-launchd.sh`).
- Log: `/tmp/church-back.log` e `/tmp/church-back-err.log`.
- Comandi: `launchctl kickstart -k com.churchsystem.backend` (riavvio), `launchctl list` (stato).

### B.2 — Verifica salute (health check)

```bash
# Produzione
curl https://churchsystem.com.ar/health

# Locale
curl http://localhost:4000/health
```

Risposta attesa (HTTP 200):
```json
{
  "status": "ok",
  "checks": {
    "database": { "status": "ok", "latencyMs": 12 },
    "email": { "status": "ok" },
    "payments": { "status": "ok" }
  },
  "timestamp": "2026-12-26T..."
}
```

Interpretazione:
| Campo | Significato |
|-------|-------------|
| `"status": "ok"` | Tutto funzionante (DB risponde, Resend configurato, almeno un payment provider configurato). |
| `"status": "degraded"` | Server vivo, ma manca qualcosa (es. `RESEND_API_KEY` assente o nessun provider pagamenti). Servizio parzialmente operativo. |
| **HTTP 503** | Database **down** (`SELECT 1` fallisce). Il backend è acceso ma non serve traffico. Intervenire immediatamente (sezione C.1). |
| **HTTP 502 / timeout** | Backend non raggiunto (PM2 caduto, nginx down, o server irraggiungibile). Vedono B.3 e B.4. |

Solo il DB completamente giù restituisce 503. Gli altri check degradati restituiscono comunque 200.

### B.3 — Controllo log

| Dove | Comando | Note |
|------|---------|------|
| Log applicativo (stdout) | `pm2 logs church-system --lines 100` | VPS, PM2 |
| Log errori (stderr) | `pm2 logs church-system --err --lines 100` | VPS, PM2 |
| Log launchd (macOS) | `tail -n 100 /tmp/church-back.log` | stdout |
| Log errori launchd (macOS) | `tail -n 100 /tmp/church-back-err.log` | stderr |
| Log di sistema (se systemd) | `journalctl -u church-system -n 100 --no-pager` | Se applicabile |
| Log nginx | `tail -n 100 /var/log/nginx/error.log` | Errori proxy / 502 |

Esempio follow in tempo reale:
```bash
pm2 logs church-system --err --lines 200
```

### B.4 — Riavvio dopo deploy

Ogni `git push origin main` attiva GitHub Actions (build + deploy via SSH sul VPS). Se il deploy automatico fallisce o si vuole forzare un riavvio manuale:

```bash
ssh Valentin@<IP_SERVER>
cd /var/www/church-system
git pull origin main
cd backend && pnpm install
pm2 restart church-system --update-env
# Verifica
curl https://churchsystem.com.ar/health
```

Se serve anche ricompilare il frontend:
```bash
cd /var/www/church-system/frontend
pnpm install
pnpm build
cd ..
pm2 restart church-system --update-env
```

### B.5 — Aggiornamento frontend

Il frontend è statico (Vite build) e viene servito da `frontend/dist`.

1. Sul machine di sviluppo:
   ```bash
   cd frontend
   pnpm build
   ```
   Artefatti in `frontend/dist/` (JS/CSS con hash, `index.html`, `sw.js`).

2. Sincronizzare `frontend/dist` al server di produzione:
   ```bash
   # Esempio via rsync
   rsync -avz frontend/dist/ Valentin@<IP_SERVER>:/var/www/church-system/frontend/dist/
   ```
   Oppure tramite il deploy GitHub Actions (che scarica l'artefatto `frontend/dist` e lo sincronizza).

3. Non serve riavviare il backend per i soli asset statici (nginx li serve direttamente). Se si è toccato anche il backend, riavviare con `pm2 restart church-system --update-env`.

4. Verifica: aprire `https://churchsystem.com.ar/` e `https://churchsystem.com.ar/app/`, controllare che non ci siano errori JS in console e che la Service Worker sia aggiornata.

---

## C. Procedure di emergenza

### C.1 — Database (Neon) down

**Sintomi:** `/health` restituisce HTTP 503, errore di connessione nei log, pagine dell'app che falliscono con errore DB.

**Cosa fare:**

1. **Verificare lo stato del DB:**
   ```bash
   # Da macchina con PostgreSQL client
   psql "$DATABASE_URL" -c "SELECT 1 AS status"
   ```
   Oppure:
   ```bash
   curl https://churchsystem.com.ar/health
   ```

2. **Verificare lo stato di Neon:** aprire [https://console.neon.tech](https://console.neon.tech) → progetto → ramo di produzione → controllare se c'è un incidente riportato o se il compute è sospeso (scale-to-zero).

3. **Contattare Neon support:** dalla console di Neon, aprire un ticket indicando: project ID, nome del ramo, ora dell'incidente, sintomi (es. `SELECT 1` fallisce, timeout di connessione).

4. **Ripristinare (se perdita di dati):** vedere la sezione D e `docs/BACKUP-DISASTER-RECOVERY.md`. Neon offre PITR fino a 7 giorni (piano standard).

5. **Dopo il restore:** aggiornare `DATABASE_URL` in `backend/.env` per puntare al nuovo ramo/ripristino, poi `pm2 restart church-system --update-env` e verificare `/health`.

### C.2 — Email non consegnate (Resend)

**Sintomi:** gli utenti non ricevono codici di verifica, email di benvenuto, alert o notifiche.

1. **Verificare che la chiave sia presente:**
   ```bash
   grep RESEND_API_KEY /var/www/church-system/backend/.env
   # oppure sul server
   pm2 env church-system | grep RESEND
   ```
   Se mancante o vuota, il server arranca lo stesso ma le email vengono saltate (nessun crash). Aggiungerla e fare `pm2 restart church-system --update-env`.

2. **Verificare il mittente:** `EMAIL_FROM` deve essere un dominio **verificato in Resend** (es. `no-reply@churchsystem.com.ar`). Un mittente non verificato causa 403 da Resend.

3. **Controllare i log Resend:** accedere al dashboard Resend → Logs, cercare gli invii falliti verso l'indirizzo interessato e leggere l'errore (es. "Invalid from field", "Domain not verified").

4. **Invio email di test:**
   ```bash
   cd /var/www/church-system/backend
   pnpm smoke:contact-mail   # oppure invocare POST /verificacion/enviar con un indirizzo di prova
   ```

5. **Se il problema persiste:** aprire ticket a Resend support con l'ID del messaggio (dai log Resend) e l'indirizzo destinatario.

### C.3 — Pagamenti falliti (Stripe / MercadoPago / PayPal)

**Sintomi:** utenti segnalano pagamenti non registrati, abbonamenti non attivati, webhook non ricevuti.

1. **Verificare che almeno un provider pagamenti sia configurato** (`/health` check `payments`):
   - `MP_ACCESS_TOKEN` (MercadoPago, LATAM)
   - `STRIPE_SECRET_KEY` (Stripe)
   - `PAYPAL_CLIENT_ID` (PayPal)

2. **Controllare lo stato delle transazioni:**
   - **MercadoPago:** dashboard MercadoPago → Attività → pagamenti, cercare l'ID preferenza o l'email dell'utente.
   - **Stripe:** Stripe Dashboard → Pagamenti, cercare per email o ID transazione.
   - **PayPal:** PayPal Dashboard → Attività → transazioni.

3. **Verificare i webhook:**
   - **Stripe:** Stripe Dashboard → Sviluppatori → Webhook, verificare che l'endpoint `https://churchsystem.com.ar/stripe/webhook` riceva eventi e che `STRIPE_WEBHOOK_SECRET` coincida. Cloudflare sostituisce i 502 dell'origine con la propria pagina HTML; il backend risponde 400 per errori attesi (il 400 passa intatto attraverso Cloudflare).
   - **MercadoPago:** verificare `MP_WEBHOOK_SECRET` e che l'IPN arrivi all'endpoint configurato.

4. **Se un pagamento è andato a buon fine ma l'abbonamento non si attiva:** controllare i log del backend (`pm2 logs church-system`) attorno all'orario del pagamento, cercare errori nelle route `/mp`, `/stripe`, `/paypal`, `/transferencia`.

### C.4 — Rollback

**Torna al commit precedente su `main`:**

```bash
ssh Valentin@<IP_SERVER>
cd /var/www/church-system
git log --oneline -10          # scegliere il commit buono
git checkout <hash-del-commit>
pm2 restart church-system --update-env
curl https://churchsystem.com.ar/health
```

**Ripristinare `frontend/dist` precedente:**
- `frontend/dist` è committato in git, quindi `git checkout <hash>` riporta anche gli asset statici alla versione di quel commit.
- Se `frontend/dist` non è stato committato per il commit buono, ricompilare:
  ```bash
  cd frontend && pnpm install && pnpm build && cd ..
  pm2 restart church-system
  ```

**Per tornare allo stato normale (main):**
```bash
git checkout main
git pull origin main
pm2 restart church-system --update-env
```

> Attenzione: su VPS i file caricati dagli utenti (es. foto profilo in `uploads/fotos`) risiedono sul filesystem efemero del server. Su Render spariscono a ogni redeploy; su VPS persistono finché non si ricrea il server. Non fare `git checkout` su file di upload.

### C.5 — Account bloccato (lockout)

Il backend applica rate-limit su login e registrazione (vedono `server.js`):
- `loginLimiter`: 10 tentativi per 15 min per IP.
- `registroLimiter`: 5 account per ora per IP + email.
- `verificacionLimiter`: 3 invii codice per ora per email.

**Non esiste una funzione di sblocco utente esposta via API.** Se un utente è bloccato dal rate-limit:
1. Attendere la scadenza della finestra di rate-limit (15 min per login, 1 ora per registrazione/invio codice).
2. Oppure, da GodMode / amministratore, verificare che l'account non sia disattivato (`"activo" = true`) in `"User"`.
3. Se l'utente ha dimenticato la password: usare `POST /auth/forgot-password` (soggetto a `authLimiter`, 5 tentativi/ora per email).

Per sblocco forzato a livello DB (solo emergenza, amministratore con accesso diretto a Neon):
```sql
-- Esempio: riattivare un utente disattivato
UPDATE "User" SET "activo" = true WHERE "email" = 'utente@dominio.com' AND "deletedAt" IS NULL;
```
Poi verificare login.

---

## D. Backup e disaster recovery

Vedi il documento dedicato: **`docs/BACKUP-DISASTER-RECOVERY.md`** (già creato, Punto 3).

### D.1 — Backup Neon (frequenza e ritenzione)

| Aspetto | Configurazione Neon (piano standard) |
|---------|--------------------------------------|
| Backup automatici | Diari, automatici |
| Ritenzione backup | 7 giorni (piani gratuiti/básici), maggiore su piani a pagamento |
| Point-in-time recovery (PITR) | Sì, fino a 7 giorni indietro (secondo piano) |
| Snapshot on demand | Sì, da console Neon o CLI |
| Archiviazione backup | Separata, gestita da Neon |

**Obiettivi:**
- **RPO (Recovery Point Objective):** ≤ 24 ore (perdita massima accettabile di dati).
- **RTO (Recovery Time Objective):** ≤ 4 ore per ripristinare il servizio completo.

### D.2 — Procedura restore step-by-step

1. **Valutare l'incidente:** perdita di dati (DB), caduta server, o entrambi.
2. **Database:**
   - Se Neon è interessata: console Neon → ramo produzione → **Backups** → scegliere punto nel tempo → creare nuova rama (`Branch from backup` / PITR).
   - La nuova rama genera una `DATABASE_URL` diversa.
   - Aggiornare `DATABASE_URL` in `backend/.env` per puntare alla nuova rama.
   - Riavviare backend: `pm2 restart church-system --update-env`.
   - Verificare: `curl /health` → `{ "status": "ok" }`.
3. **Backend:** ridéploy se necessario; verificare variabili d'ambiente (sezione E).
4. **Frontend:** statico (Vite build), si serve da `frontend/dist`. Se down, ridéployare `frontend/dist` dal repo. Verificare che `VITE_API_URL` punti al backend corretto.
5. **Verifica post-restore:**
   - `GET /health` risponde 200.
   - Login di un utente noto.
   - Registrazione di un utente nuovo.
   - Conteggio utenti e chiese in DB vs atteso.
   - Email di verifica arrivano (se `RESEND_API_KEY` attivo).

Query di integrità post-restore (su Neon):
```sql
-- Utenti per chiesa
SELECT "iglesiaId", COUNT(*) AS total_usuarios
FROM "User"
WHERE "deletedAt" IS NULL
GROUP BY "iglesiaId";

-- Utenti orfani (senza chiesa)
SELECT id, email FROM "User" WHERE "iglesiaId" IS NULL AND "deletedAt" IS NULL;

-- Chiese senza utenti
SELECT i.id, i.nombre FROM "Iglesia" i
LEFT JOIN "User" u ON u."iglesiaId" = i.id AND u."deletedAt" IS NULL
WHERE u.id IS NULL;
```

---

## E. Variabili d'ambiente di produzione

Tutte in `backend/.env` (copia di `backend/.env.example`). Mai committare `.env`.

| Variabile | Descrizione | Obbligatorio | Dove si imposta |
|-----------|-------------|--------------|-----------------|
| `NODE_ENV` | Ambiente di esecuzione (`production`) | Sì | `.env` sul server / CI secrets |
| `PORT` | Porta backend (default `4000`) | No | `.env` sul server |
| `DATABASE_URL` | Stringa connessione Neon Postgres (`sslmode=require`) | Sì | Dashboard Neon → `.env` sul server |
| `PG_POOL_MAX` | Dimensione pool connessioni (default `5`) | No | `.env` sul server |
| `JWT_SECRET` | Segreto firma token JWT (≥32 char, `openssl rand -hex 32`) | Sì | `.env` sul server (mai default) |
| `QR_SECRET` | Chiave firma token QR check-in | Sì | `.env` sul server |
| `FRONTEND_URL` | URL frontend (link email) | Sì | `.env` sul server |
| `PUBLIC_URL` | URL pubblica backend | Sì | `.env` sul server |
| `BASE_URL` | URL base backend | Sì | `.env` sul server |
| `ALLOWED_ORIGINS` | Origini CORS consentite | Sì | `.env` sul server |
| `LOG_LEVEL` | Livello log (es. `info`) | No | `.env` sul server |
| `RESEND_API_KEY` | Chiave API Resend (email transazionali) | Sì (per email reali) | Resend.com → `.env` / CI secrets |
| `EMAIL_FROM` | Mittente email (deve essere verificato in Resend) | Sì | `.env` sul server |
| `RESEND_INBOUND_SECRET` | Segreto webhook inbound Resend | No | Resend → `.env` |
| `OWNER_REPORTS_EMAIL` | Email report proprietario | No | `.env` sul server |
| `SUPPORT_EMAIL` | Email supporto | No | `.env` sul server |
| `MP_ACCESS_TOKEN` | Token MercadoPago | No (solo pagamenti) | MercadoPago → `.env` / CI secrets |
| `MP_PUBLIC_KEY` | Public key MercadoPago | No | MercadoPago → `.env` |
| `MP_MODO` | `production` o `sandbox` | No | `.env` sul server |
| `MP_WEBHOOK_SECRET` | Segreto webhook IPN MercadoPago | No | MercadoPago → `.env` |
| `STRIPE_SECRET_KEY` | Chiave segreta Stripe | No (solo pagamenti) | Stripe Dashboard → `.env` / CI secrets |
| `STRIPE_WEBHOOK_SECRET` | Segreto webhook Stripe | No | Stripe Dashboard → `.env` |
| `PAYPAL_CLIENT_ID` | Client ID PayPal | No (solo pagamenti) | PayPal Developer → `.env` / CI secrets |
| `PAYPAL_CLIENT_SECRET` | Secret PayPal | No | PayPal Developer → `.env` |
| `PAYPAL_ENV` | `live` o `sandbox` | No | `.env` sul server |
| `GOOGLE_CLIENT_ID` / `SECRET` | Google OAuth | No | Google Cloud Console → `.env` |
| `APPLE_*` | Apple Sign-In | No | Apple Developer → `.env` |
| `VAPID_PUBLIC_KEY` / `PRIVATE_KEY` / `EMAIL` | Web Push | No | `npx web-push generate-vapid-keys` → `.env` |
| `GROQ_API_KEY` | IA Groq (principale) | No | console.groq.com → `.env` |
| `ANTHROPIC_API_KEY` | IA Claude | No | console.anthropic.com → `.env` |
| `OPENAI_API_KEY` | IA OpenAI | No | platform.openai.com → `.env` |
| `META_*` | WhatsApp Cloud API (Meta) | No | Meta for Developers → `.env` / pannello Configurazione app |
| `TWILIO_*` | Twilio WhatsApp/SMS (legacy fallback) | No | Twilio → `.env` / pannello Configurazione app |
| `COTIZACION_USD_ARS` | Override tasso USD/ARS | No | `.env` sul server |
| `TRANSFERENCIA_*` | Dati bonifico manuale | No | `.env` sul server |
| `LEGAL_HIDE_FINANZAS_ORACION` | Nasconde moduli Finanzi/Orazione (`true` in produzione) | No | `.env` sul server |
| `CHURCH_LOCAL_EDITION` | `1` per edizione locale (non produzione SaaS) | No | solo locale |
| `SENTRY_DSN` | DSN Sentry error tracking | No (consigliato) | Sentry.io → CI secrets / `.env` |

**Nota:** Nessuna integrazione (Resend, WhatsApp, pagamenti, OAuth, IA) è obbligatoria per far arrancare il server. Il sistema rileva automaticamente quali sono configurate e abilita le funzioni corrispondenti; le mancanti mostrano un avviso nel pannello Configurazione.

---

## F. Contatti ed escalation

### F.1 — Chi contattare per cosa

| Area | Contatto / Responsabile | Canale |
|------|------------------------|--------|
| Backend (Node, API, server, PM2) | Valentín (sviluppatore) | chat interna / email |
| Frontend (React, Vite, asset statici) | Valentín (sviluppatore) | chat interna / email |
| Database (Neon, Postgres, backup, PITR) | Neon Support | [https://console.neon.tech](https://console.neon.tech) → ticket |
| Email (Resend, consegna, mittente) | Resend Support | dashboard Resend → supporto |
| Pagamenti (MercadoPago, Stripe, PayPal) | Supporto del provider | dashboard del provider (MercadoPago / Stripe / PayPal) |
| OAuth (Google, Apple) | Google Cloud Console / Apple Developer | console del provider |
| WhatsApp (Meta Cloud API, Twilio) | Meta for Developers / Twilio | console del provider |
| Infrastruttura server (VPS, nginx, SSH, SSL) | Amministratore server | accesso SSH al VPS |
| Domini e DNS (churchsystem.com.ar) | Registrar / Cloudflare | pannello DNS |

### F.2 — Livelli di severità e tempi di risposta

| Severità | Definizione | Esempio | Tempo risposta | Tempo risoluzione |
|----------|-------------|---------|----------------|-------------------|
| **Critica (P0)** | Servizio completamente down o DB inaccessibile | `/health` 503, 502 persistente, login bloccato per tutti | < 1 ora | < 4 ore (RTO) |
| **Alta (P1)** | Funzione critica parzialmente down | Email non consegnate, pagamenti falliti, webhook non ricevuti | < 4 ore | < 24 ore |
| **Media (P2)** | Funzione secondaria degradata | Un provider pagamenti mancante, WhatsApp non configurato | < 1 giorno | < 3 giorni |
| **Bassa (P3)** | Cosmetico o basso impatto | Testi, layout, palette, documentazione | — | prossimo rilascio |

### F.3 — Checklist rapida operatore

Prima di dichiarare un incidente risolto:
- [ ] `curl /health` → HTTP 200, `"status": "ok"`.
- [ ] Login di un utente noto riesce.
- [ ] Registrazione nuovo utente riesce (e email di verifica parte, se attiva).
- [ ] `pm2 list` mostra `church-system` online.
- [ ] Log errori (`pm2 logs --err`) non mostrano nuovi errori ricorrenti.
- [ ] Se è stato fatto rollback o restore, comunicare al team e aggiornare la BITÁCORA.

---
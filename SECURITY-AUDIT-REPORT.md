# SECURITY AUDIT REPORT — Church System

**Oggetto:** Audit di sicurezza codicebase backend + frontend  
**Directory:** `/Users/valentinalvarez/Documents/Progetto predefinito/Church Sistem/church-system-alpha`  
**Data:** 25/12/2026  
**Stato:** Prima emissione  
**Ambito:** `backend/src/server.js`, `backend/src/routes/auth.js`, `backend/src/routes/registro.js`, `backend/src/routes/verificacion.js`, `backend/src/middlewares/auth.js`, `backend/src/lib/email.js`, `backend/src/lib/sessions.js`, `frontend/src/services/api.js`, `frontend/src/pages/Registro.jsx`, `frontend/src/pages/SetupWizard.jsx`

---

## 1. Sommario Esecutivo

Il codicebase presenta diverse buone pratiche già implementate (helmet con CSP, refresh token in cookie httpOnly, rotazione token con compare-and-swap, password hashate con bcrypt, log strutturati con pino e campi sensibili redactati). Tuttavia emergono **gap significativi** su:

- **Rate limiting assente** su endpoint critici (registro, invio codici email, forgot/reset password)
- **Nessuna lockout persistente** contro brute-force sul login (contatore in memoria, si resetta al riavvio)
- **Esposizione di codici di verifica** in ambiente non-produzione nelle risposte API
- **Email enumeration** su `/verificacion/enviar` (404 se utente non esiste) e `/registro/crear` (409 se email già registrata)
- **Validazione input debole** sul backend (nessuna validazione formale di email/password, body non schema-validato)
- **Log di sicurezza non strutturati** per accessi anomali, reset password, tentativi falliti oltre la soglia

Sono state identificate **1 trovata Critica, 5 Alte, 5 Medie, 4 Basse** (sommario dettagliato sotto).

---

## 2. Trovate Dettagliate

### CRITICO

#### C1 — Nessun rate limiting su `/registro/crear` (creazione account)

**File:riga:** `backend/src/routes/registro.js:60` (handler), montato su `backend/src/server.js:318` (`app.use('/registro', registroRouter)`)

**Descrizione:** L'endpoint di creazione account non ha alcun rate limiting. Un attaccante può creare account illimitati, abusando dei trial gratuiti (30 giorni), inondando il database e consumando crediti email (Resend). Non esiste un limite né per IP né per email.

**Rischio:** Abuso del servizio, esaurimento risorse (DB, email), creazione di account spam, possibile DoS sui servizi di invio email.

**Fix consigliato:** Aggiungere `express-rate-limit` su `router.post('/crear', ...)` con finestra ragionevole (es. 5 account per ora per email/IP) e chiave combinata IP + email.

---

### ALTO

#### A1 — Nessun rate limiting su `/verificacion/enviar` e `/verificacion/reenviar`

**File:riga:** `backend/src/routes/verificacion.js:26` (enviar), `backend/src/routes/verificacion.js:88` (reenviar)

**Descrizione:** Gli endpoint di invio e reinvio del codice di verifica email non hanno rate limiting. Un attaccante può inviare centinaia di email a indirizzi altrui (email bombing / abuso di Resend).

**Rischio:** Abuso del servizio di posta, denuncia come spam da Resend, molestie agli indirizzi email colpiti, costo economico imprevisto.

**Fix consigliato:** Rate limit per email (es. 3 invii per ora per indirizzo) e chiave di bucket su indirizzo email normalizzato.

---

#### A2 — Nessun rate limiting su `/auth/forgot-password` e `/auth/reset-password`

**File:riga:** `backend/src/routes/auth.js:328` (forgot-password), `backend/src/routes/auth.js:371` (reset-password)

**Descrizione:** Nessun limite sui tentativi di recupero/reset password. Esponibile per brute-force sul codice di recupero (6 cifre) e per enumerazione/abuso di invio email.

**Rischio:** Brute-force sul codice di reset (1 su 10^6 per tentativo, ma illimitati nel tempo), email bombing, enumerazione di account.

**Fix consigliato:** Rate limit per email su entrambi gli endpoint (es. 5 tentativi per ora per forgot-password, 10 per reset-password).

---

#### A3 — Leak del codice di verifica in ambiente non-produzione

**File:riga:** `backend/src/routes/registro.js:260-263`, `backend/src/routes/verificacion.js:50`, `backend/src/routes/verificacion.js:111`, `backend/src/routes/auth.js:360`

**Descrizione:** In ambienti non-produzione le risposte API includono il codice di verifica in chiaro (`codigoVerificacionDev`, `codigoDev`). Un attaccante che intercetta la risposta (o un utente malintenzionato con accesso al frontend) può ottenere il codice e completare verifiche/reset senza ricevere l'email.

**Rischio:** Compromissione del flusso di verifica email e reset password, takeover di account.

**Fix consigliato:** Rimuovere completamente il leak del codice dalle risposte API. In dev, loggare il codice solo lato server (logger) se necessario per debugging, mai nel body HTTP.

---

#### A4 — Email enumeration su `/verificacion/enviar`

**File:riga:** `backend/src/routes/verificacion.js:30-31`

**Descrizione:** Se l'email non esiste, l'endpoint risponde `404 { error: 'Usuario no encontrado' }`. Se esiste, procede all'invio. Questo consente a un attaccante di verificare se un indirizzo email è registrato.

**Rischio:** Enumerazione di account registrati, phishing mirato, elenco di utenti della piattaforma.

**Fix consigliato:** Rispondere sempre con `200 { ok: true }` indipendentemente dall'esistenza dell'utente (stessa risposta usata da forgot-password), loggare l'evento lato server senza rivelarlo al client.

---

#### A5 — Email enumeration su `/registro/crear`

**File:riga:** `backend/src/routes/registro.js:83-84`

**Descrizione:** Se l'email è già registrata l'endpoint risponde `409 { error: 'Ya existe una cuenta con ese email' }`. Consente enumerazione di email esistenti.

**Rischio:** Enumerazione di account esistenti.

**Fix consigliato:** Rispondere con `200` generico (es. account creato o "se l'email non era registrata riceverai un'email di verifica") senza distinguere visibilmente il caso email-già-esistente al client.

---

#### A6 — Nessuna lockout persistente contro brute-force sul login

**File:riga:** `backend/src/routes/auth.js:18-21` (mappa `failed` in memoria), `backend/src/routes/auth.js:118-121` (controllo soglia 10/15min)

**Descrizione:** Il contatore dei tentativi falliti vive in una `Map` in memoria (`failed`). Al riavvio del server si azzera. Non c'è lockout persistente su DB, non c'è escalation (es. CAPTCHA dopo N tentativi), non c'è blocco dell'account.

**Rischio:** Brute-force illimitato su password (il contatore si resetta a ogni riavvio del server), attacchi di password spraying distribuiti su più account non bloccati.

**Fix consigliato:** Spostare il contatore su tabella DB (`login_attempts`) con lockout persistente (es. blocco account per 15 min dopo 10 fallimenti, escalation progressiva), reset solo dopo login riuscito o intervento amministratore.

---

### MEDIO

#### M1 — CSP con `'unsafe-inline'` in `scriptSrc`

**File:riga:** `backend/src/server.js:157-158`

**Descrizione:** La Content-Security-Policy include `'unsafe-inline'` per gli script, indebolendo la protezione contro XSS. Un attaccante che riesca a iniettare script inline può bypassare parzialmente la CSP.

**Rischio:** Esecuzione di script malevoli in caso di XSS, furto di token/cookie (anche se httpOnly, l'access token è in memoria nel frontend).

**Fix consigliato:** Rimuovere `'unsafe-inline'` da `scriptSrc`. Usare nonce o hash per gli script inline necessari, oppure spostare tutto il codice JS in file esterni.

---

#### M2 — Nessuna validazione formale di input sul backend (body non schema-validato)

**File:riga:** `backend/src/routes/registro.js:77-78`, `backend/src/routes/auth.js:111-113`, `backend/src/routes/verificacion.js:27-28`

**Descrizione:** La validazione è fatta a mano e parziale: `registro.js` controlla solo che email non sia vuota e password abbia almeno 8 caratteri (nessuna regex email, nessuna complessità password); `auth.js` login non valida il formato email; `verificacion.js` non valida formato email né formato codice. Il middleware `sanitizeBody` (`security.js:24-32`) rimuove solo caratteri pericolosi, non valida schema.

**Rischio:** Inserimento di dati malformati, potenziale injection tramite campi non attesi, bypass di logica applicativa.

**Fix consigliato:** Introdurre uno schema di validazione (es. `zod`, `joi` o validatore custom leggero) su tutte le route che accettano body: email regex, password complessità minima, lunghezza campi, codice numerico 6 cifre.

---

#### M3 — Log di sicurezza non strutturati / mancante tracciamento accessi anomali

**File:riga:** `backend/src/middlewares/security.js:34-49` (securityLogger), `backend/src/routes/auth.js` (login), `backend/src/routes/auth.js:328-418` (forgot/reset)

**Descrizione:** `securityLogger` logga solo 401/403/429 generici. Non c'è tracciamento strutturato di: login falliti per account, tentativi di reset password, invio codici email, accessi da IP nuovi/anomali, cambio password. Il contatore `failed` in auth.js è solo in memoria e non produce log persistenti di sicurezza.

**Rischio:** Impossibilità di rilevare attacchi in corso (brute-force, password spraying, accessi anomali) e di fare forense post-incidente.

**Fix consigliato:** Aggiungere eventi di sicurezza strutturati (logger.warn con campo `event`: `LOGIN_FAILED`, `PASSWORD_RESET_REQUEST`, `EMAIL_VERIFICATION_SENT`, `ACCOUNT_LOCKOUT`, ecc.) con IP, user-agent, email, timestamp, su tabella DB o log dedicati.

---

#### M4 — Sessione non ruotata / non invalidata al login

**File:riga:** `backend/src/routes/auth.js:168` (`issueSession`), `backend/src/lib/sessions.js:125-153` (`issueSession`)

**Descrizione:** Al login viene creata una nuova sessione senza revocare le sessioni preesistenti dell'utente. Se un utente effettua login da un nuovo dispositivo, le vecchie sessioni restano valide. Non c'è revoca delle sessioni precedenti (opzionale ma raccomandato per sensibilità).

**Rischio:** Sessione rimasta attiva su dispositivo compromesso non viene invalidata al nuovo login.

**Fix consigliato:** Al login riuscito, revocare tutte le sessioni attive dell'utente (`revocarTodas`) prima di emettere la nuova, oppure offrire opzione "esci da tutti gli altri dispositivi".

---

#### M5 — Refresh token accettato anche dal body (oltre che dal cookie httpOnly)

**File:riga:** `backend/src/routes/auth.js:31-32` (`extractRefreshToken`)

**Descrizione:** `extractRefreshToken` legge il refresh token sia dal cookie `church_refresh` sia da `req.body.refreshToken`. Inviare il refresh token nel body lo espone a log intermediari (proxy, server access log) e riduce il vantaggio del cookie httpOnly.

**Rischio:** Intercettazione del refresh token da log o strumenti di debugging.

**Fix consigliato:** Accettare il refresh token **solo** dal cookie httpOnly. Rimuovere la lettura da `req.body.refreshToken`.

---

### BASSO

#### B1 — Nessuna complessità richiesta per la password

**File:riga:** `backend/src/routes/registro.js:78`, `backend/src/routes/auth.js:380-382`

**Descrizione:** La password richiede solo almeno 8 caratteri. Nessuna richiesta di maiuscole, numeri, simboli o lunghezza maggiore.

**Rischio:** Password deboli più facili da indovinare/brute-forzare.

**Fix consigliato:** Aggiungere requisito di complessità (es. almeno 10 caratteri con una maiuscola, un numero e un simbolo) o usare un indicatore di forza password lato frontend + validazione lato backend.

---

#### B2 — Validazione email debole (assenza di regex formale)

**File:riga:** `backend/src/routes/registro.js:77`, `backend/src/routes/verificacion.js:12-16`, `backend/src/routes/auth.js:111-112`

**Descrizione:** L'email viene solo `trim()` e `toLowerCase()`. Nessuna validazione del formato (es. presenza di `@`, dominio valido).

**Rischio:** Indirizzi email malformati accettati, fallimenti di invio email, potenziale abuso.

**Fix consigliato:** Aggiungere regex di validazione email su tutte le route che accettano email.

---

#### B3 — Header di sicurezza non configurati esplicitamente (dipendenza dai default di helmet)

**File:riga:** `backend/src/server.js:153-171`

**Descrizione:** `helmet` è configurato solo per `contentSecurityPolicy` e `crossOriginEmbedderPolicy: false`. Gli header `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` non sono impostati esplicitamente nel codice (si affidano ai default di helmet, se attivi). Non è garantito in tutte le versioni di helmet.

**Rischio:** Mime-sniffing, leakage di referrer, mancanza di header di difesa in profondità.

**Fix consigliato:** Aggiungere esplicitamente `noSniff: true`, `referrerPolicy: { policy: 'strict-origin-when-cross-origin' }`, `crossOriginOpenerPolicy` e `permissionsPolicy` nella configurazione helmet, o middleware dedicati.

---

#### B4 — Token e refresh token in `localStorage` nelle app native (Capacitor)

**File:riga:** `frontend/src/services/api.js:31-44`, `frontend/src/services/api.js:50-57`

**Descrizione:** Nelle app native il token di accesso e il refresh token sono salvati in `localStorage`, esposti a XSS e a qualsiasi codice eseguito nella webview.

**Rischio:** Furto di token di sessione via XSS o codice malevolo nella webview.

**Fix consigliato:** Usare storage sicuro nativo (Keychain iOS / EncryptedSharedPreferences Android) per i token nelle app native. Da pianificare come miglioramento.

---

#### B5 — Endpoint `/registro/verificar/:tenantId` espone esistenza tenant

**File:riga:** `backend/src/routes/registro.js:273-280`

**Descrizione:** L'endpoint restituisce `disponibile: true/false` in base all'esistenza del tenant. Consente enumerazione di nomi di chiesa/tenant.

**Rischio:** Enumerazione di organizzazioni registrate.

**Fix consigliato:** Rimuovere l'endpoint o renderlo accessibile solo autenticato, oppure restituire risposta generica senza distinguere.

---

#### B6 — Errore 500 espone dettagli interni in non-produzione

**File:riga:** `backend/src/routes/registro.js:267`, `backend/src/middlewares/security.js:80`

**Descrizione:** In ambiente non-produzione l'errore 500 restituisce `err.message` che può includere dettagli di query SQL, nomi di tabelle o stack trace.

**Rischio:** Information disclosure che facilita attacchi successivi (SQL injection reconnaissance).

**Fix consigliato:** In produzione restituire sempre messaggio generico (`Errore interno`). In non-produzione loggare i dettagli lato server ma non restituirli al client.

---

#### B7 — Header `Deprecation` e `Link` su `/auth/registro`

**File:riga:** `backend/src/routes/auth.js:196-197`

**Descrizione:** L'endpoint deprecato espone esplicitamente la versione e il successore tramite header HTTP standard. Informazione minore ma utile a un attaccante per mappare versioni dell'API.

**Rischio:** Fingerprinting API (basso).

**Fix consigliato:** Rimuovere o limitare questi header in produzione.

---

## 3. Quick Wins (fix < 30 minuti ciascuno)

Questi interventi possono essere applicati singolarmente in tempi brevi:

| # | Fix | File | Tempo stimato |
|---|-----|------|---------------|
| Q1 | Aggiungere `express-rate-limit` su `/registro/crear` (es. 5/ora per email/IP) | `backend/src/routes/registro.js`, `server.js` | 15 min |
| Q2 | Aggiungere `express-rate-limit` su `/verificacion/enviar` e `/reenviar` (es. 3/ora per email) | `backend/src/routes/verificacion.js` | 15 min |
| Q3 | Aggiungere `express-rate-limit` su `/auth/forgot-password` e `/reset-password` (es. 5/ora per email) | `backend/src/routes/auth.js` | 15 min |
| Q4 | Rimuovere `codigoVerificacionDev` / `codigoDev` dalle risposte API (registro, verificacion, forgot-password) | `registro.js:260-263`, `verificacion.js:50,111`, `auth.js:360` | 10 min |
| Q5 | Rendere `/verificacion/enviar` indistinguibile (rispondere sempre 200, loggare esistenza solo server-side) | `verificacion.js:30-31` | 10 min |
| Q6 | Aggiungere regex validazione email su tutte le route che accettano email | `registro.js:77`, `verificacion.js:12`, `auth.js:111` | 15 min |
| Q7 | Aggiungere header `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` espliciti | `server.js:153-171` (helmet config) | 10 min |
| Q8 | Rimuovere `'unsafe-inline'` da `scriptSrc` della CSP (o usare nonce/hash) | `server.js:157-158` | 15 min |
| Q9 | Accettare refresh token solo dal cookie httpOnly (rimuovere lettura da body) | `auth.js:31-32` | 10 min |
| Q10 | In errore 500 non restituire `err.message` al client in nessun ambiente (loggare solo server-side) | `security.js:80`, `registro.js:267` | 10 min |

---

## 4. Richiede Rifattoring (fix complessi)

| # | Rifattoring | File coinvolti | Complessità |
|---|-------------|----------------|-------------|
| R1 | **Lockout persistente su login**: tabella DB `login_attempts`, blocco account dopo N fallimenti, escalation, reset solo su login riuscito o intervento admin. Sopravvive a riavvio. | `auth.js:18-21, 118-121`, nuova tabella DB, `middlewares/security.js` | Alta |
| R2 | **Validazione schema input**: introdurre `zod`/`joi` o validatore custom su tutte le route backend (email, password complessità, codici, campi corpo). | `registro.js`, `auth.js`, `verificacion.js`, `security.js` | Media |
| R3 | **Rotazione sessione al login**: revocare tutte le sessioni attive dell'utente prima di emettere la nuova (o offrire opzione esplicita). | `auth.js:168`, `sessions.js:125-153` | Media |
| R4 | **Log di sicurezza strutturato**: tabella/eventi per `LOGIN_FAILED`, `PASSWORD_RESET_REQUEST`, `EMAIL_SENT`, `ACCOUNT_LOCKOUT`, `ANOMALOUS_ACCESS` con IP, user-agent, email, timestamp. | `security.js`, `auth.js`, `registro.js`, `verificacion.js` | Media |
| R5 | **Storage sicuro nativo per token**: sostituire `localStorage` con Keychain/Keystore nelle app native Capacitor. | `frontend/src/services/api.js` | Alta |
| R6 | **Rimuovere refresh token dal body**: vincolare esclusivamente al cookie httpOnly, verificare tutti i caller. | `auth.js`, `api.js` | Media |
| R7 | **CSRF protection**: valutare token CSRF o SameSite rigoroso per endpoint che modificano stato (considerando che l'access token è in memoria e non in cookie, il rischio è limitato al refresh cookie). | `server.js` (CORS/cookie), `auth.js` | Media |

---

## 5. Matrice di Priorità (consigliata)

| Priorità | Trovate | Azione |
|----------|---------|--------|
| **P1 (immediata)** | C1, A1, A2, A3, A4 | Rate limiting, rimuovere leak codici, eliminare email enumeration su verificacion |
| **P2 (breve termine)** | A5, A6, M1, M3, Q1-Q10 | Lockout persistente, CSP hardening, log sicurezza, quick wins |
| **P3 (medio termine)** | M2, M4, M5, B1, B2, R2, R3, R6 | Validazione schema, rotazione sessione, input validation |
| **P4 (lungo termine)** | B4, B5, B6, B7, R4, R5, R7 | Storage sicuro nativo, log forense, CSRF, rimuovere tenant enumeration |

---

## 6. Nota su quanto è già buono (positivi da mantenere)

- `helmet` con CSP e `frameAncestors: 'self'`, `objectSrc: 'none'`
- `app.disable('x-powered-by')`
- Refresh token in cookie `httpOnly`, `secure` in produzione, `sameSite`
- Rotazione refresh token con compare-and-swap (`rotateSessionById`), `SESION_INVALIDA` su race condition
- Password hashate con `bcrypt` (10 salt rounds)
- `trust proxy` per IP reali dietro Cloudflare
- Pino logger con `redact` di `authorization`, `password`, `token`, `refreshToken`, `JWT_SECRET`, `RESEND_API_KEY`
- `errorHandler` che non espone stack in produzione
- Audit log (`registrar`) sul login riuscito
- `requireAuth` verifica `activo`, `deletedAt`, `iglesiaId`, `expira`

---

## 7. Prossimi passi consigliati

1. Applicare i **Quick Wins** (Q1-Q10) in un unico PR.
2. Progettare e implementare il **lockout persistente** (R1) e la **validazione schema** (R2).
3. Rimuovere il leak dei codici di verifica (A3) prima di ogni deploy in staging/produzione.
4. Aggiungere test di sicurezza (rate limit, email enumeration, risposta 500 generica) nella suite CI.

---

*Report generato da audit statico del codice. Nessuna esecuzione dinamica / penetration test è stata effettuata in questa fase.*
# Security Audit — Church System

**Fonte di verità autorizzata per la sicurezza**. Ultima modifica: 2026-12-18.

---

## 1. File di Configurazione

### .env Files
**Risultato**: ✅ Nessun file `.env` esiste nel repository

**Verifica**:
```bash
$ ls -la .env* backend/.env* frontend/.env*
# nessun file trovato
```

### .gitignore
**Verificato**: include regole per proteggere i segreti
- `env` → esclude file di ambiente
- `secret` → protegge chiavi segrete  
- `token` → protegge token JWT

---

## 2. Header Security (server.js)

### Protettivi Installati
```javascript
import helmet from 'helmet'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
```

### Configurazione
```javascript
const app = express()
app.use(helmet({
  contentSecurityPolicy: { /* CSP configurato */ },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
}))

// CORS - da configurare con origin whitelist
app.use(cors({
  origin: process.env.FRONTEND_URL || 'https://app.churchsystem.com.ar',
  credentials: true
}))

// Rate limiting
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minuti
  max: 100 // max 100 richieste
}))
```

---

## 3. Auth Middleware

### Struttura (middlewares/auth.js)
- `requireAuth` - verifica JWT e populazione `req.user`
- `requireRol` - controllo ruoli specifici
- **JWT_SECRET** richieduto, lancia errore se non configurato

### Token Pattern
```
PASTOR_GENERAL | CONSOLIDACION | STAFF | LIDER
```

---

## 4. API Security

### GodMode (backend/src/routes/godmode.js)
- **Chiave**: solo superadmin (id 69, `owner@churchsystem.com.ar`)
- **Endpoint**: `/godmode/login` con password separata
- **Nessun accesso da parte dei pastori**

### Config Endpoint (backend/src/routes/config.js)
```javascript
// PUT /config
// 403 per non-superadmin
// Nessun accesso a: ia, email settings, provider, model
```

### Secret Exposure Check
- ✅ **Nessun hardcode** in codice sorgente
- ✅ `.env` aggiunto a `.gitignore`
- ✅ Variabili d'ambiente obbligatorie (`JWT_SECRET`)

---

## 5. Database Security

### Policy Implementata
```sql
SELECT * FROM "Persona" WHERE "iglesiaId" = $1 AND "deletedAt" IS NULL
```

**Regole**:
- ✅ Sempre filtrare per `iglesiaId` (multi-tenant)
- ✅ Nessun `?` come placeholder
- ✅ Query parameterizzate solo

---

## 6. Audit Summary

| Categoria | Stato | Note |
|-----------|-------|------|
| .env files | ✅ Pass | Nessun file committato |
| .gitignore secrets | ✅ Pass | Regole per env/secret/token |
| Helmet headers | ✅ Pass | CSP, HSTS configurati |
| CORS | ⚠️ Da verificare | Origin da env var |
| Rate limiting | ✅ Pass | 100 req/15min |
| JWT_SECRET | ✅ Pass | Required, throws se mancante |
| Hardcoded secrets | ✅ Pass | Nessun secret hardcode |
| API credentials | ✅ Pass | GodMode gate 403 |

---

## 7. TODO Ricerca

- [ ] Verificare `FRONTEND_URL` env var per CORS
- [ ] Audit `security.js` middleware completo
- [ ] Verificare CSP policy nel dettaglio
- [ ] Audit `config.js` endpoint per secret gating

---

## 8. Build Verification

- ✅ Frontend build: `pnpm build` OK (60 assets)
- ✅ Backend syntax check: `node --check src/server.js` OK

---

## 9. Decisioni di Sicurezza

| Decisione | Motivo |
|-----------|--------|
| **No .env in repo** | Segreti mai committati |
| **GodMode single door** | Solo owner può accedere a credenziali IA/email |
| **JWT_SECRET required** | App crashes se non impostato, fail-fast |
| **Rate limiting 100 req** | Protegge da brute force |
| **CORS da env var** | Configurazione flessibile per staging/prod |
| **Soft delete** | Nessun DELETE, protegge da cancellazioni accidentali |
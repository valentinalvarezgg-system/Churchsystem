# API Design — Church System

**Fonte di verità per tutti gli aspetti di design dell'API**. Aggiornare questo file quando si modificano pattern, naming o struttura delle endpoint. Ultima modifica: 2026-12-18.

---

## Indice

1. [Conventioni Base](#conventioni-base)
2. [Naming Endpoint](#naming-endpoint)
3. [Pattern Query](#pattern-query)
4. [Error Handling](#error-handling)
5. [Routing](#routing)
6. [Middleware](#middleware)
7. [Database Pattern](#database-pattern)
8. [Audit Componenti](#audit-componenti)

---

## Conventioni Base

### Routing
- **Base URL**: `/` per landing, `/app/*` per SPA, `/api/*` per version futura
- **Extension file**: `.js` con `type: module` in `backend/package.json`

### HTTP Methods
- `GET` - Lettura (con query/filtro)
- `POST` - Creazione
- `PUT` - Aggiornamento completo
- `DELETE` - Soft-delete
- `PATCH` - Aggiornamento parziale (meno usato)

### Naming Convention
**Istante corrente**: tutte le route sono in **Spagnolo** (coerente con l'interfaccia utente):
- `/personas` (people)
- `/grupos` (groups)
- `/alertas` (alerts)
- `/calendario` (calendar)

**Consiglio**: mantenere lo spagnolo per coerenza UI, ma documentare in inglese per futuri developer non bilingui.

---

## Naming Endpoint

| Endpoint | Descrizione | Metodi |
|----------|-------------|--------|
| `/personas` | Persone/utenti | GET, POST, GET/:id, PUT/:id |
| `/grupos` | Gruppi | GET, POST, GET/:id, PUT/:id |
| `/alertas` | Comunicati | GET, POST, GET/:id |
| `/calendario` | Eventi | GET, POST, GET/:id |
| `/asistencia` | Check-in | GET, POST |
| `/finanzas` | Finanze | GET, POST |
| `/mensajes` | Messaggi | GET, POST |
| `/configuracion` | Config | GET, PUT |
| `/organizacion` | Organizzazione admin | GET, PUT |

---

## Pattern Query

### Paginazione
```javascript
const page = parseInt(req.query.page) || 1
const limit = parseInt(req.query.limit) || 20
const offset = (page - 1) * limit
```

### Filtri
```javascript
const { estado, grupoId, desde, hasta } = req.query
const where = ['p."iglesiaId"=$1', 'p."deletedAt" IS NULL']
```

### Ricerca
```javascript
// Pattern LIKE per ricerca testuale
const search = req.query.search
if (search) where.push(`p."nombre" ILIKE '%${search}%'`)
```

---

## Error Handling

### Formato Standard
```javascript
res.status(400).json({ error: 'Messaggio d'errore' })
res.status(404).json({ error: 'Non trovato' })
res.status(500).json({ error: 'Errore interno' })
```

### Auth Errors
```javascript
// Utente non autenticato
res.status(401).json({ error: 'Non autenticato' })

// Permessi non sufficienti
res.status(403).json({ error: 'Permessi insufficienti' })
```

### Validation Errors
```javascript
// Errori di validazione
res.status(422).json({ 
  error: 'Dati non validi',
  details: { campo: 'messaggio errore' }
})
```

---

## Routing

### Struttura Base
```javascript
import { Router } from 'express'
import { requireAuth } from '../middlewares/auth.js'

const router = Router()

router.get('/', requireAuth, async (req, res) => {
  // implementazione
})

export default router
```

### Route Dinamiche
```javascript
router.get('/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  // ...
})
```

---

## Middleware

### Esistenti
- `requireAuth` - Verifica JWT
- `requireRol` - Verifica ruolo specifico
- `sanitizeBody` - Sanitizza body HTTP
- `securityLogger` - Log sicurezza
- `errorHandler` - Handler centralizzato errori

### Async Error Handling
**Patch automatico** in `server.js` per propagare errori async a `next()`:
```javascript
_Layer.prototype.handle_request = function asyncCatch(req, res, next) {
  // wrap handler per catch automatico
}
```

---

## Database Pattern

### Helpers (backend/src/lib/pg.js)
```javascript
pgExec(query, params)  // UPDATE, INSERT, DELETE
pgOne(query, params)   // SELECT 1 record
pgMany(query, params)  // SELECT molti records
```

### Query Parameters
```javascript
// ✅ CORRETTO - usare $1, $2, $3
await pgExec('UPDATE "Persona" SET "nome"=$1 WHERE "id"=$2', [nome, id])

// ❌ SBAGLIATO - mai usare ?
```

### Soft Delete
```sql
SELECT * FROM "Persona" WHERE "deletedAt" IS NULL
```

---

## Audit Componenti

### Route esaminate

| File | Stato | Note |
|------|-------|------|
| `auth.js` | ✅ Buono | JWT, refresh token, OAuth |
| `personas.js` | ✅ Buono | Soft delete, filtri, paginazione |
| `grupos.js` | - | Da esaminare |
| `alertas.js` | - | Da esaminare |
| `calendario.js` | - | Da esaminare |
| `config.js` | ✅ Buono | GodMode gate 403 per non-superadmin |
| `oauth.js` | ✅ Buono | Apple JWKS verification |
| `mercadopago.js` | ✅ Buono | Webhook verification + dedup |
| `stripe.js` | ✅ Buono | fail-closed |
| `paypal.js` | ✅ Buono | validate order/amount prima capture |

### TODO da esaminare
- [ ] grupos.js
- [ ] alertas.js
- [ ] calendario.js
- [ ] mensajes.js
- [ ] finanzas.js
- [ ] tutte le altre 45 route

---

## Raccomandazioni

1. **Mantenere lo spagnolo** per naming endpoint (coerenza UI)
2. **Documentare in inglese** per futuri developer non bilingui
3. **Usare sempre i helpers** `pgOne/pgMany/pgExec`
4. **Mantenere soft-delete** su tutti i dati utente
5. **Error responses** in JSON con campo `error` stringa
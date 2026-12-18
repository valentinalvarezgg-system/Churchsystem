# Database Schema — Church System

**Fonte di verità per lo schema database**. Aggiornare questo file quando si aggiungono/modificano tabelle. Ultima modifica: 2026-12-18.

---

## Indice

1. [Principi Generali](#principi-generali)
2. [Naming Convention](#naming-convention)
3. [Tabelle Principali](#tabelle-principali)
4. [Relazioni](#relazioni)
5. [Policy di Sicurezza](#policy-di-sicurezza)
6. [Migrazioni](#migrazioni)

---

## Principi Generali

### Multi-tenant
Tutte le tabelle rilevanti hanno `iglesiaId` come chiave esterna verso `Iglesia`. Questo permette isolamento logico tra le chiese.

### Soft Delete
```sql
"deletedAt" TIMESTAMPTZ
-- Query standard: WHERE "deletedAt" IS NULL
```

### Timestamp
```sql
"createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
"updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
```

### Capitalizzazione
- **Tabelle**: PascalCase con virgolette (`"Persona"`, `"Iglesia"`)
- **Colonne**: camelCase con virgolette (`"iglesiaId"`, `"deletedAt"`)
- **Enum**: PascalCase senza virgolette (`MinisterioTipo`, `RolMinisterio`)

---

## Naming Convention

### Conventioni usate
```sql
-- Tabelle
CREATE TABLE "Persona" (...)
CREATE TABLE "Iglesia" (...)
CREATE TABLE "User" (...)

-- Enum
CREATE TYPE "MinisterioTipo" AS ENUM ('ALABANZA', 'SONIDO', ...)

-- Constraints
CONSTRAINT "Persona_iglesiaId_fkey" FOREIGN KEY ("iglesiaId") REFERENCES "Iglesia"("id")
```

### Nome tabella consigliato
- **singolare** (es: `"Persona"` non `"Personas"`)
- **spagnolo** (coerenza con UI e API)

---

## Tabelle Principali

### Iglesia (Chiesa)
**Migrazione**: v3 (implicita)

| Colonna | Tipo | Note |
|---------|------|------|
| id | SERIAL PK | |
| nombre | VARCHAR(120) | Nome della chiesa |
| token | VARCHAR(??) | Token di accesso unico (`IGL-XXXX-XXXX`) |
| createdAt | TIMESTAMPTZ | |
| updatedAt | TIMESTAMPTZ | |

### Persona (Persona)
| Colonna | Tipo | Note |
|---------|------|------|
| id | SERIAL PK | |
| iglesiaId | INT FK | Multi-tenant |
| user_id | INT FK | Link a User (opzionale) |
| nombre | VARCHAR | |
| apellido | VARCHAR | |
| email | VARCHAR | Unico per iglesia? |
| telefono | VARCHAR | |
| fotoUrl | TEXT | |
| deletedAt | TIMESTAMPTZ | Soft delete |

### User (Utente sistema)
| Colonna | Tipo | Note |
|---------|------|------|
| id | SERIAL PK | |
| email | VARCHAR | Unico |
| password | VARCHAR | Hash bcrypt |
| rol | VARCHAR | PASTOR_GENERAL, LIDER, etc. |
| iglesiaId | INT FK | |
| refreshToken | VARCHAR | |

### Rol (Ruolo)
| Colonna | Tipo | Note |
|---------|------|------|
| id | SERIAL PK | |
| codigo | VARCHAR | PASTOR_GENERAL, LIDER, STAFF |
| nombre | VARCHAR | Nome leggibile |

### Ministerio (Ministerio)
**Migrazione**: `v3-ministerios.sql`

| Colonna | Tipo | Note |
|---------|------|------|
| id | SERIAL PK | |
| iglesiaId | INT FK | Multi-tenant |
| tipo | MinisterioTipo ENUM | ALABANZA, SONIDO, etc. |
| nombre | VARCHAR(120) | |
| descripcion | TEXT | |
| color | VARCHAR(20) | |
| activo | BOOLEAN | Default TRUE |
| deletedAt | TIMESTAMPTZ | |

### MinisterioMiembro (Membro ministeriale)
| Colonna | Tipo | Note |
|---------|------|------|
| id | SERIAL PK | |
| ministerioId | INT FK | |
| userId | INT FK | |
| personaId | INT FK (SET NULL) | |
| rol | RolMinisterio ENUM | COORDINADOR, LIDER, SERVIDOR |
| activo | BOOLEAN | Default TRUE |

### Evento (Evento/Calendario)
Da esaminare in `cultos.sql` o file simili.

---

## Relazioni

### Diagramma principale

```
Iglesia (1) ←─ (N) Persona
Iglesia (1) ←─ (N) User
Iglesia (1) ←─ (N) Ministerio
Persona (1) ←─ (N) MinisterioMiembro
User (1) ←─ (N) MinisterioMiembro
Ministerio (1) ←─ (N) MinisterioMiembro
Ministerio (1) ←─ (N) MinisterioChecklist
Ministerio (1) ←─ (N) MinisterioCancion
Ministerio (1) ←─ (N) MinisterioSetlist
Evento (1) ←─ (N) MinisterioSetlist
Evento (1) ←─ (N) MinisterioChecklist
```

---

## Policy di Sicurezza

### Rule 01 — Always Filter by iglesiaId
```sql
SELECT * FROM "Persona" WHERE "iglesiaId" = $1 AND "deletedAt" IS NULL
```

### Rule 02 — Parameterized Queries Only
```sql
-- ✅ CORRETTO
await pgExec('UPDATE "Persona" SET "nome"=$1 WHERE "id"=$2', [nome, id])

-- ❌ SBAGLIATO
await pgExec(`UPDATE "Persona" SET "nome"='${nome}' WHERE "id"=${id}`)
```

### Rule 03 — Soft Delete
Mai usare `DELETE`. Usare:
```sql
UPDATE "Persona" SET "deletedAt" = NOW() WHERE "id" = $1
```

---

## Migrazioni

| File | Data | Descrizione |
|------|------|-------------|
| `v3-discipulado-arbol.sql` | 2026 | Tabella DiscipuladoRelacion |
| `v3-ministerios.sql` | 2026 | Modulo Ministeri completo |

### Esempio migrazione
```sql
CREATE TABLE IF NOT EXISTS "TableName" (
  "id" SERIAL PRIMARY KEY,
  "iglesiaId" INT NOT NULL REFERENCES "Iglesia"("id"),
  "deletedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "TableName_iglesiaId_idx" ON "TableName"("iglesiaId");
```

---

## Audit Completo dei File Migra

### Esaminati
- ✅ `v3-discipulado-arbol.sql` - DiscipuladoRelacion con relazioni multiple
- ✅ `v3-ministerios.sql` - 15 tabelle ministeriali + enums

### TODO da esaminare
- [ ] Schema principale User/Persona/Iglesia (da server.js line 547+)
- [ ] Tabella Culto/Cultos
- [ ] Tabella Eventos
- [ ] Tabella Mensajes/Chat
- [ ] Tabella Alertas/Comunicados
- [ ] Tabella Finanzas/Subscriptions
- [ ] Tabella Check-in/Asistencia
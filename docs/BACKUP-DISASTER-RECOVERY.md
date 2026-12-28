# Backup and Disaster Recovery — Church System

Backup and disaster recovery documentation for the production database
on **Neon (PostgreSQL)** and the application environment
(backend + frontend).

---

## 1. Backup strategy

Neon automatically manages database backups. There is no need to
configure your own scheduled `pg_dump` jobs unless an additional external
copy is required.

| Aspect | Neon configuration (standard plan) |
|---------|------------------------------------|
| Automatic backups | Daily, automatic |
| Backup retention | 7 days (free/basic plans), more on paid plans |
| Point-in-time recovery (PITR) | Yes, up to 7 days back (depending on plan) |
| On-demand snapshots | Yes, from the Neon console or CLI |
| Backup storage | Separate storage, managed by Neon |

**Objectives:**
- **RPO (Recovery Point Objective):** ≤ 24 hours (maximum acceptable data loss).
- **RTO (Recovery Time Objective):** ≤ 4 hours to restore the full service.

---

## 2. Manual backup procedure

### Option A: Neon console (recommended)

1. Go to [https://console.neon.tech](https://console.neon.tech).
2. Select the project and the production branch (`main` or the active branch).
3. Go to **Branches** → select the branch → **Backups**.
4. Create a **manual snapshot** (generates an immediate restore point).

### Option B: `pg_dump` from the command line

Requires `DATABASE_URL` with access to the Neon database.

```bash
# Exportar toda la base de datos a un archivo SQL
pg_dump "$DATABASE_URL" > backup-church-system-$(date +%Y%m%d-%H%M%S).sql

# Exportar solo el esquema (sin datos)
pg_dump --schema-only "$DATABASE_URL" > schema-$(date +%Y%m%d).sql

# Exportar solo datos (COPY)
pg_dump --data-only "$DATABASE_URL" > data-$(date +%Y%m%d).sql
```

**Note:** `pg_dump` requires the PostgreSQL client installed (`postgresql-client` on Linux/macOS). The connection to Neon uses SSL by default.

### Option C: Backend backup script

The backend includes a backup script:

```bash
cd backend
pnpm backup:postgres
```

Check `backend/scripts/backup-postgres.sh` for the exact configuration.

---

## 3. Restore procedure

### 3.1 Restore from a Neon automatic backup

1. In the Neon console, go to the production branch.
2. Go to **Backups** and select the desired point in time.
3. Create a **new branch** from that backup (`Branch from backup` / `Restore to point in time`).
4. The new branch generates a different `DATABASE_URL`.
5. Update the backend's `DATABASE_URL` variable to point to the new branch.
6. Restart the backend.

### 3.2 Point-in-time recovery (PITR)

Neon allows restoring to any moment within the retention period:

1. Neon console → Branches → production branch.
2. **Point-in-time restore**: choose the exact date and time.
3. Neon creates a new branch with the data up to that instant.
4. Point `DATABASE_URL` to the new branch and deploy the backend.

### 3.3 Restore from a `pg_dump` file

```bash
# Crear una base de datos vacía en Neon (nueva rama)
# Luego restaurar el dump:
psql "$DATABASE_URL_NUEVA_RAMA" < backup-church-system-YYYYMMDD-HHMMSS.sql
```

**Caution:** `psql` restores into the destination database as is. Make sure the destination schema is empty or compatible.

---

## 4. Disaster Recovery

### 4.1 RTO/RPO objectives

| Metric | Target | Notes |
|---------|----------|-------|
| RPO | ≤ 24 h | Daily automatic Neon backups |
| RTO | ≤ 4 h | Time from incident to operational service |

### 4.2 Steps to restore the service (backend + frontend)

1. **Assess the incident:** determine whether it is data loss (DB), server outage, or both.
2. **Database:**
   - If the Neon DB is affected: restore from an automatic backup or manual snapshot (see section 3.1).
   - Point `DATABASE_URL` to the restored branch.
3. **Backend:**
   - Deploy the backend pointing to the restored `DATABASE_URL`.
   - Verify `/health` → `{ status: "ok" }`.
   - Verify that the environment variables are configured (see section 5).
4. **Frontend:**
   - The frontend is static (Vite build) and is served from the CDN/hosting.
   - If the frontend is down, re-deploy from `frontend/dist` or the repository.
   - Verify that `VITE_API_URL` points to the correct backend.
5. **Post-restore verification:**
   - Run the health check: `GET /health` must respond 200.
   - Test logging in with a known user.
   - Test registering a new user.
   - Verify the count of users and churches in the DB vs. expected.
   - Verify that verification emails arrive (if `RESEND_API_KEY` is active).

### 4.3 Post-restore data integrity verification

```sql
-- Conteo de usuarios por iglesia
SELECT "iglesiaId", COUNT(*) AS total_usuarios
FROM "User"
WHERE "deletedAt" IS NULL
GROUP BY "iglesiaId";

-- Usuarios sin iglesia asignada (huérfanos)
SELECT id, email FROM "User" WHERE "iglesiaId" IS NULL AND "deletedAt" IS NULL;

-- Iglesias sin usuarios
SELECT i.id, i.nombre FROM "Iglesia" i
LEFT JOIN "User" u ON u."iglesiaId" = i.id AND u."deletedAt" IS NULL
WHERE u.id IS NULL;

-- Sesiones activas
SELECT COUNT(*) AS sesiones_activas FROM sesiones_auth WHERE revocado_at IS NULL;
```

---

## 5. Production environment variables

These variables **must** be configured in the production environment (Render, Fly, VPS, etc.):

| Variable | Description | Required | Example |
|----------|-------------|-------------|---------|
| `DATABASE_URL` | Connection to Neon PostgreSQL | Yes | `postgresql://user:pass@host/db?sslmode=require` |
| `JWT_SECRET` | Secret for signing JWT tokens (≥32 chars) | Yes | `openssl rand -hex 32` |
| `RESEND_API_KEY` | Resend API key (transactional emails) | Yes (for real emails) | `re_1234...` |
| `EMAIL_FROM` | Email sender (must be verified in Resend) | Yes | `Church System <no-reply@churchsystem.com.ar>` |
| `FRONTEND_URL` | Frontend URL (for email links) | Yes | `https://churchsystem.com.ar` |
| `PUBLIC_URL` | Public backend URL | Yes | `https://churchsystem.com.ar` |
| `BASE_URL` | Backend base URL | Yes | `https://churchsystem.com.ar` |
| `ALLOWED_ORIGINS` | Origins allowed by CORS | Yes | `https://churchsystem.com.ar,https://www.churchsystem.com.ar` |
| `NODE_ENV` | Execution environment | Yes | `production` |
| `MP_ACCESS_TOKEN` | MercadoPago token (payments) | No (optional) | |
| `TWILIO_*` / `META_*` | WhatsApp (optional) | No | |

**Important:** `JWT_SECRET` must not be a default value or shorter than 32 characters in production. The server refuses to start if `JWT_SECRET` is insecure under `NODE_ENV=production`.

---

## 6. Pre-launch checklist

- [ ] **Working backup:** at least one manual snapshot has been created in Neon and verified to appear in the console.
- [ ] **Restore test:** a backup has been restored into a test branch and the backend connects successfully.
- [ ] **PITR tested:** the database has been restored to a specific point in time (last 24 h).
- [ ] **Health check:** `GET /health` responds `{ "status": "ok" }` with HTTP 200.
- [ ] **User registration:** `POST /registro/crear` creates the user and returns `verificationEmailSent`.
- [ ] **Login:** `POST /auth/login` returns a token and `church_refresh` cookie.
- [ ] **Verification email:** `RESEND_API_KEY` configured and the sender is verified in Resend.
- [ ] **Environment variables:** all variables from section 5 are defined in production.
- [ ] **Frontend deployed:** `VITE_API_URL` points to the production backend and the site loads without errors.
- [ ] **Documentation:** this document is up to date and accessible to the operations team.

---

## 7. Useful commands

```bash
# Verificar conexión a Neon
psql "$DATABASE_URL" -c "SELECT 1 AS status"

# Health check del backend
curl https://api.churchsystem.com.ar/health

# Crear backup manual con pg_dump
pg_dump "$DATABASE_URL" > backup-$(date +%Y%m%d-%H%M%S).sql

# Listar ramas de Neon (requiere neon CLI o consola web)
# neon branches list --project <project-id>
```

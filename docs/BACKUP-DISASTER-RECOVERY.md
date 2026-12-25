# Backup y Disaster Recovery — Church System

Documentación de respaldo y recuperación ante desastres para la base de datos
de producción en **Neon (PostgreSQL)** y el entorno de la aplicación
(backend + frontend).

---

## 1. Estrategia de backup

Neon gestiona automáticamente los backups de la base de datos. No es necesario
configurar trabajos propios de `pg_dump` programado salvo que se requiera una
copia externa adicional.

| Aspecto | Configuración Neon (plan estándar) |
|---------|------------------------------------|
| Backups automáticos | Diarios, automáticos |
| Retención de backups | 7 días (planes gratuitos/básicos), más en planes de pago |
| Point-in-time recovery (PITR) | Sí, hasta 7 días hacia atrás (según plan) |
| Snapshots bajo demanda | Sí, desde consola de Neon o CLI |
| Almacenamiento de backups | Almacenamiento separado, gestionado por Neon |

**Objetivos:**
- **RPO (Recovery Point Objective):** ≤ 24 horas (pérdida máxima aceptable de datos).
- **RTO (Recovery Time Objective):** ≤ 4 horas para restaurar el servicio completo.

---

## 2. Procedimiento de backup manual

### Opción A: Consola de Neon (recomendado)

1. Ingresar a [https://console.neon.tech](https://console.neon.tech).
2. Seleccionar el proyecto y la rama de producción (`main` o la rama activa).
3. Ir a **Branches** → seleccionar la rama → **Backups**.
4. Crear un **snapshot manual** (genera un punto de restauración inmediato).

### Opción B: `pg_dump` desde línea de comandos

Requiere `DATABASE_URL` con acceso a la base de datos de Neon.

```bash
# Exportar toda la base de datos a un archivo SQL
pg_dump "$DATABASE_URL" > backup-church-system-$(date +%Y%m%d-%H%M%S).sql

# Exportar solo el esquema (sin datos)
pg_dump --schema-only "$DATABASE_URL" > schema-$(date +%Y%m%d).sql

# Exportar solo datos (COPY)
pg_dump --data-only "$DATABASE_URL" > data-$(date +%Y%m%d).sql
```

**Nota:** `pg_dump` requiere cliente PostgreSQL instalado (`postgresql-client` en Linux/macOS). La conexión a Neon usa SSL por defecto.

### Opción C: Script de backup del backend

El backend incluye un script de respaldo:

```bash
cd backend
pnpm backup:postgres
```

Verificar `backend/scripts/backup-postgres.sh` para la configuración exacta.

---

## 3. Procedimiento de restore

### 3.1 Restaurar desde un backup automático de Neon

1. En la consola de Neon, ir a la rama de producción.
2. Ir a **Backups** y seleccionar el punto en el tiempo deseado.
3. Crear una **nueva rama** desde ese backup (`Branch from backup` / `Restore to point in time`).
4. La nueva rama genera una `DATABASE_URL` distinta.
5. Actualizar la variable `DATABASE_URL` del backend para apuntar a la nueva rama.
6. Reiniciar el backend.

### 3.2 Point-in-time recovery (PITR)

Neon permite restaurar a cualquier momento dentro del período de retención:

1. Consola de Neon → Branches → rama de producción.
2. **Point-in-time restore**: elegir fecha y hora exactas.
3. Neon crea una nueva rama con los datos hasta ese instante.
4. Apuntar `DATABASE_URL` a la nueva rama y desplegar el backend.

### 3.3 Restaurar desde archivo `pg_dump`

```bash
# Crear una base de datos vacía en Neon (nueva rama)
# Luego restaurar el dump:
psql "$DATABASE_URL_NUEVA_RAMA" < backup-church-system-YYYYMMDD-HHMMSS.sql
```

**Cuidado:** `psql` restaura en la base de datos destino tal cual. Asegurarse de que el esquema destino esté vacío o compatible.

---

## 4. Disaster Recovery

### 4.1 RTO/RPO obiettivi

| Métrica | Objetivo | Notas |
|---------|----------|-------|
| RPO | ≤ 24 h | Backups automáticos diarios de Neon |
| RTO | ≤ 4 h | Tiempo desde el incidente hasta servicio operativo |

### 4.2 Pasos para restaurar el servicio (backend + frontend)

1. **Evaluar el incidente:** determinar si es pérdida de datos (DB), caída de servidor, o ambos.
2. **Base de datos:**
   - Si la DB de Neon está afectada: restaurar desde backup automático o snapshot manual (ver sección 3.1).
   - Apuntar `DATABASE_URL` a la rama restaurada.
3. **Backend:**
   - Desplegar el backend apuntando a la `DATABASE_URL` restaurada.
   - Verificar `/health` → `{ status: "ok" }`.
   - Verificar que las variables de entorno estén configuradas (ver sección 5).
4. **Frontend:**
   - El frontend es estático (Vite build) y se sirve desde CDN/hosting.
   - Si el frontend está caído, re-desplegar desde `frontend/dist` o repositorio.
   - Verificar que `VITE_API_URL` apunte al backend correcto.
5. **Verificación post-restore:**
   - Ejecutar health check: `GET /health` debe responder 200.
   - Probar login de un usuario conocido.
   - Probar registro de un usuario nuevo.
   - Verificar conteo de usuarios e iglesias en DB vs. esperado.
   - Verificar que los emails de verificación lleguen (si `RESEND_API_KEY` está activo).

### 4.3 Verificación de integridad de datos post-restore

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

## 5. Variables de entorno de producción

Estas variables **deben** configurarse en el entorno de producción (Render, Fly, VPS, etc.):

| Variable | Descripción | Obligatoria | Ejemplo |
|----------|-------------|-------------|---------|
| `DATABASE_URL` | Conexión a PostgreSQL de Neon | Sí | `postgresql://user:pass@host/db?sslmode=require` |
| `JWT_SECRET` | Secreto para firmar tokens JWT (≥32 chars) | Sí | `openssl rand -hex 32` |
| `RESEND_API_KEY` | Clave de API de Resend (emails transaccionales) | Sí (para emails reales) | `re_1234...` |
| `EMAIL_FROM` | Remitente de emails (debe estar verificado en Resend) | Sí | `Church System <no-reply@churchsystem.com.ar>` |
| `FRONTEND_URL` | URL del frontend (para enlaces de email) | Sí | `https://churchsystem.com.ar` |
| `PUBLIC_URL` | URL pública del backend | Sí | `https://churchsystem.com.ar` |
| `BASE_URL` | URL base del backend | Sí | `https://churchsystem.com.ar` |
| `ALLOWED_ORIGINS` | Orígenes permitidos por CORS | Sí | `https://churchsystem.com.ar,https://www.churchsystem.com.ar` |
| `NODE_ENV` | Entorno de ejecución | Sí | `production` |
| `MP_ACCESS_TOKEN` | Token de MercadoPago (pagos) | No (opcional) | |
| `TWILIO_*` / `META_*` | WhatsApp (opcional) | No | |

**Importante:** `JWT_SECRET` no debe ser un valor por defecto ni inferior a 32 caracteres en producción. El servidor se niega a arrancar si `JWT_SECRET` es inseguro en `NODE_ENV=production`.

---

## 6. Checklist pre-lanzamiento

- [ ] **Backup funcionante:** se ha creado al menos un snapshot manual en Neon y se ha verificado que aparece en la consola.
- [ ] **Test de restore:** se ha restaurado un backup en una rama de prueba y el backend se conecta correctamente.
- [ ] **PITR probado:** se ha restaurado la base de datos a un punto en el tiempo específico (últimas 24 h).
- [ ] **Health check:** `GET /health` responde `{ "status": "ok" }` con HTTP 200.
- [ ] **Registro de usuario:** `POST /registro/crear` crea el usuario y devuelve `verificationEmailSent`.
- [ ] **Login:** `POST /auth/login` devuelve token y cookie `church_refresh`.
- [ ] **Email de verificación:** `RESEND_API_KEY` configurado y el remitente está verificado en Resend.
- [ ] **Variables de entorno:** todas las variables de la sección 5 están definidas en producción.
- [ ] **Frontend desplegado:** `VITE_API_URL` apunta al backend de producción y el sitio carga sin errores.
- [ ] **Documentación:** este documento está actualizado y accesible al equipo de operaciones.

---

## 7. Comandos útiles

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

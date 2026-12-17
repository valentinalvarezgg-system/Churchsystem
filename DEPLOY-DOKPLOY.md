# Deploy en Dokploy (VPS propia)

El repo ya trae `Dockerfile` (multi-stage) y `docker-compose.yml` (app + Postgres + volúmenes). Dokploy es gratis; el único costo es la VPS (recomendado 4 GB RAM: el build de Vite + Node + Postgres en 2 GB puede ir a OOM).

## Pasos

1. **VPS + Dokploy**: Ubuntu 22.04/24.04 con Docker y Dokploy instalado (según la doc oficial). Apuntar el DNS de `churchsystem.com.ar` (y `www`) al IP de la VPS.
2. **Proyecto Compose**: en Dokploy, crear proyecto → tipo Compose → conectar `valentinalvarezgg-system/Churchsystem` rama `main` (o pegar el `docker-compose.yml`).
3. **Environment**: cargar las variables de `backend/.env` del Mac (mismas claves de `render.yaml`). Como mínimo:
   - `JWT_SECRET` (>= 32 chars), `QR_SECRET`
   - `POSTGRES_PASSWORD` (fuerte; se fija al inicializar el volumen `pgdata`)
   - `RESEND_API_KEY`, `RESEND_INBOUND_SECRET`, y las de pagos/WhatsApp/IA que se quieran activar
   - `LEGAL_HIDE_FINANZAS_ORACION=true` (default en compose)
4. **Dominio**: en el servicio `app`, mapear `churchsystem.com.ar` al puerto `4000` (Traefik + Let's Encrypt). Si el DNS está proxied por Cloudflare, usar SSL Full (strict) o desactivar el proxy; el túnel `cloudflared` del Mac deja de usarse.
5. **Migrar datos desde el Mac**:
   ```bash
   pg_dump -h localhost -U postgres -d church > church.sql
   # copiar al contenedor postgres del stack y restaurar:
   docker exec -i <postgres-container> psql -U church -d church < church.sql
   ```
   El backend aplica los `CREATE TABLE IF NOT EXISTS` y el seed al arrancar. Para las fotos/documentos, copiar `backend/uploads/` al volumen `uploads` en `/app/backend/uploads`.
6. **Verificar**: `https://churchsystem.com.ar/health` → 200 y login de la app.

## Notas técnicas

- `PG_NO_SSL=true` permite que el backend conecte al Postgres interno de compose sin TLS (red privada Docker). Sin esa variable, en producción el backend exige TLS con CA verificada (fail-closed).
- La imagen corre como usuario `node` (no root), con `HEALTHCHECK` a `/health`, y sirve la landing (`/`), la app (`/app`) y `/fotos` con el mismo proceso.
- Backup: el `postgres` de `docker-compose.yml` no trae backup automático del volumen. Programar `pg_dump` (cron en el host / Dokploy Scheduled Tasks) o usar el Postgres gestionado de Dokploy, que sí ofrece backups.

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

## Opción gratis: Oracle Cloud Always Free

Única vía a costo 0 real para Dokploy. Incluye Ampere A1 (ARM64) con 4 OCPU + 24 GB RAM, 200 GB de block storage y tráfico de salida generoso. Pide tarjeta solo para verificar la cuenta (sin cargo si se queda dentro de Always Free). La imagen Docker del repo es multi-arch (`node:20-bookworm-slim` + `postgres:16-alpine`) y el backend no tiene módulos nativos, así que corre sin cambios en ARM64.

### 1. Crear la instancia
- En OCI: Compute → Instances → Create instance.
- Shape: **VM.Standard.A1.Flex** (Ampere, ARM64), 4 OCPU / 24 GB RAM (los máximos Always Free).
- Imagen: **Ubuntu 24.04** (o 22.04) aarch64.
- Asignar **public IPv4** (ephemeral) y guardar la clave SSH.
- Si aparece **“Out of host capacity”**: reintentar más tarde o en otro Availability Domain; es el único obstáculo real de Oracle. Si tras varios intentos no sale, pasar a una VPS paga de ~5 €/mes (misma guía de acá para abajo).

### 2. Abrir puertos 80 y 443 (doble firewall)
- En OCI: VCN → Security List (o NSG de la instancia) → Ingress Rules: permitir TCP 80 y TCP 443 desde `0.0.0.0/0`.
- Dentro del Ubuntu de Oracle hay iptables que bloquea todo menos SSH. Por SSH:
  ```bash
  sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
  sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
  sudo netfilter-persistent save   # si falta: sudo apt install -y iptables-persistent
  sudo iptables -L INPUT -n --line-numbers   # verificar las dos reglas ACCEPT
  ```

### 3. Instalar Dokploy
```bash
curl -sSL https://dokploy.com/install.sh | sh
```
Dokploy instala Docker + Traefik y queda en `http://<IP pública>:3000`; crear el usuario admin ahí. Después seguir los pasos generales de este documento (Compose → Environment → dominio → migración), apuntando el DNS de `churchsystem.com.ar` a la IP pública de la instancia.

### Avisos
- Oracle puede reclamar recursos Always Free inactivos; con la app pública y webhooks el uso es constante, pero es una política del proveedor, no un SLA.
- No salir de los límites Always Free (4 OCPU / 24 GB / 200 GB de storage total): cualquier recurso extra se factura.
- Verificar el estado vigente de las condiciones Always Free en la consola de OCI al crear la cuenta.

# Deploy — Render y Fly.io (ambas opciones preparadas)

El repo puede deployarse en **Render** (hoy: servicio `church-system-s7hp`,
plan free, ver `render.yaml`) o en **Fly.io** (`Dockerfile` + `fly.toml`,
preparado y **todavía no deployado**). Las dos configs conviven sin pisarse:
solo una debe recibir tráfico/DNS a la vez. Ojo: los cron jobs internos del
backend corren en cada instancia — si ambas están activas contra la misma
base, duplicarían tareas (expiración de trials, emails programados, etc.).
Flujo sano: probar la nueva en su subdominio (`*.fly.dev` / `*.onrender.com`),
y al cortar, apagar o dejar en cero la anterior.

## Render (actual)

- Blueprint `render.yaml`, plan free, región ohio, health check `/health`.
- Hostname real del servicio: `church-system-s7hp.onrender.com` (el viejo
  `church-system.onrender.com` era incorrecto; ya corregido en config/scripts).
- Limitaciones del free: spin-down a los 15 min sin tráfico (~1 min de
  arranque), filesystem efímero (los uploads se pierden en redeploy/reinicio),
  750 h/mes por workspace. Documentación oficial: no recomendado para
  producción; sirve como origen alternativo mientras la web pública depende
  del túnel local de Cloudflare.

## Fly.io (preparado, no deployado) — sin Docker local

El build se hace en los builders remotos de Fly (`fly deploy --remote-only`)
o en GitHub Actions: **no hace falta instalar Docker en tu Mac**.

Pasos para activarlo (una sola vez):

1. Crear cuenta en <https://fly.io/> y sumar tarjeta (plan Free: $5/mes de
   uso incluidos; la máquina `shared-cpu-2x` 512MB en `iad` cuesta ~$4,39/mes).
2. Crear la app (si `church-system-arg` está ocupado, elegir otro nombre y
   actualizar `app =` en `fly.toml` y `ALLOWED_ORIGINS`):
   `fly apps create church-system-arg`
3. Crear el volumen de uploads: `fly volumes create church_uploads --region iad --size 1`
4. Cargar secretos (los mismos `sync:false` de `render.yaml`):
   `fly secrets set DATABASE_URL=… JWT_SECRET=… QR_SECRET=… RESEND_API_KEY=…`
   (Postgres sigue en Neon; no hace falta Fly Postgres).
5. Deploy: botón manual en GitHub Actions (*Deploy Fly.io (manual)*, requiere
   el secreto `FLY_API_TOKEN`) o `fly deploy --remote-only` desde una máquina
   con `flyctl`.
6. Probar `https://church-system-arg.fly.dev/health` → `{"status":"ok"}`.
7. Corte de dominio: `fly certs add churchsystem.com.ar` y editar DNS recién
   al final (CNAME según indique Fly; primero DNS-only, después proxy si se
   quiere). Verificar con `pnpm verify:prod` / smoke de módulos antes de dar
   por cerrado el cambio de origen.

Notas de costo/límites: si el uso supera los $5 incluidos, Fly pasa a
*Pay As You Go* y factura el excedente — poner alertas de gasto. Región
`gru` (São Paulo) = ~$7,09/mes para la misma máquina: más cerca, pero fuera
del crédito free.

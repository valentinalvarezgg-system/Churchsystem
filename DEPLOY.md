# Deploy — Render (y túnel local en la Mac de producción)

Producción actual: la Mac del dueño vía túnel de Cloudflare (launchd).
El repo también puede deployarse en **Render** (servicio `church-system-s7hp`,
plan free, ver `render.yaml`, runtime Node). Sin Docker: no hay Dockerfile
ni compose; no reintroducirlos sin decisión explícita (ver BITÁCORA
2026-12-17). Ojo si algún día corren dos instancias contra la misma base:
los cron jobs internos del backend duplicarían tareas (expiración de
trials, emails programados, etc.).

## Render (actual)

- Blueprint `render.yaml`, plan free, región ohio, health check `/health`.
- Hostname real del servicio: `church-system-s7hp.onrender.com` (el viejo
  `church-system.onrender.com` era incorrecto; ya corregido en config/scripts).
- Limitaciones del free: spin-down a los 15 min sin tráfico (~1 min de
  arranque), filesystem efímero (los uploads se pierden en redeploy/reinicio),
  750 h/mes por workspace. Documentación oficial: no recomendado para
  producción; sirve como origen alternativo mientras la web pública depende
  del túnel local de Cloudflare.


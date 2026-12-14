// Pantallas de error con branding para navegaciones del navegador.
// Las APIs siguen recibiendo JSON: solo se sirve HTML si el cliente
// pide explícitamente text/html (navegación directa del navegador).
const PAGES = {
  400: {
    title: 'Revisá los datos',
    message: 'Faltan datos obligatorios o la solicitud no es válida. Volvé a intentarlo.',
  },
  404: {
    title: 'Página no encontrada',
    message: 'La dirección que buscaste no existe o fue movida. Revisá el enlace o volvé al inicio.',
  },
  409: {
    title: 'Conflicto de datos',
    message: 'Ya existe un registro con esos datos. Revisá la información e intentá de nuevo.',
  },
  500: {
    title: 'Algo salió mal',
    message: 'Tuvimos un problema inesperado. Si el problema sigue, contactá al administrador de tu iglesia.',
  },
  503: {
    title: 'Servicio no disponible por el momento',
    message: 'Estamos haciendo ajustes o el servicio se está iniciando. Volvé a intentar en unos minutos.',
  },
}

const LOGO_SVG = `<svg width="64" height="64" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="4" y="4" width="40" height="40" rx="14" fill="#6D4AFF"/><circle cx="24" cy="24" r="13" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-dasharray="63.5 18.2" stroke-dashoffset="-9.1"/><circle cx="24" cy="24" r="5" fill="#FFFFFF"/></svg>`

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function wantsHtml(req) {
  return String(req?.headers?.accept || '').includes('text/html')
}

export function renderErrorPage(status, { retryHref = '/' } = {}) {
  const page = PAGES[status] || PAGES[500]
  const code = Number.isInteger(status) ? status : 500
  const primaryHref = status === 503 ? retryHref : '/app/'
  const primaryLabel = status === 503 ? 'Reintentar' : 'Abrir la plataforma'
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<title>${code} — Church System</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0A0E1A;color:#F1F5F9;font-family:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif;padding:24px;overflow-x:hidden}
  .orb{position:fixed;width:560px;height:560px;border-radius:50%;filter:blur(120px);opacity:.12;pointer-events:none}
  .orb-1{top:-200px;right:-100px;background:#6B5CFF}
  .orb-2{bottom:-220px;left:-180px;background:#06B6D4}
  main{position:relative;z-index:1;text-align:center;max-width:480px;width:100%;background:rgba(30,41,59,.55);border:1px solid rgba(255,255,255,.08);border-radius:24px;padding:48px 36px}
  .logo{margin:0 auto 20px;width:64px;height:64px}
  .brand{font-size:15px;font-weight:600;color:#CBD5E1;margin-bottom:20px}
  .brand strong{font-family:'Sora',system-ui,sans-serif;color:#F1F5F9;font-weight:800}
  .code{font-family:'Sora',system-ui,sans-serif;font-size:88px;font-weight:800;letter-spacing:-.04em;line-height:1;background:linear-gradient(135deg,#8C72FF,#4C66FF);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:14px}
  h1{font-family:'Sora',system-ui,sans-serif;font-size:24px;font-weight:700;letter-spacing:-.02em;margin-bottom:10px}
  p{font-size:15px;line-height:1.65;color:#CBD5E1;margin-bottom:28px}
  .actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
  .btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 22px;border-radius:12px;font-size:15px;font-weight:700;text-decoration:none}
  .btn-primary{background:linear-gradient(135deg,#6B5CFF,#4845D2);color:#fff}
  .btn-ghost{background:rgba(255,255,255,.06);color:#F1F5F9;border:1px solid rgba(255,255,255,.08)}
  footer{position:relative;z-index:1;margin-top:20px;font-size:13px;color:#64748B;text-align:center}
</style>
</head>
<body>
<div class="orb orb-1"></div><div class="orb orb-2"></div>
<div>
  <main>
    <div class="logo">${LOGO_SVG}</div>
    <div class="brand"><strong>Church</strong> System</div>
    <div class="code">${code}</div>
    <h1>${escapeHtml(page.title)}</h1>
    <p>${escapeHtml(page.message)}</p>
    <div class="actions">
      <a class="btn btn-primary" href="${escapeHtml(primaryHref)}">${primaryLabel}</a>
      <a class="btn btn-ghost" href="/">Ir al inicio</a>
    </div>
  </main>
  <footer>Church System · Gestión pastoral inteligente</footer>
</div>
</body>
</html>`
}

export function sendBrandedError(req, res, status, jsonError = 'Ruta no encontrada') {
  if (!wantsHtml(req)) return res.status(status).json({ error: jsonError })
  res.setHeader('Cache-Control', 'no-store')
  if (status === 503) res.setHeader('Retry-After', '120')
  return res.status(status).type('html').send(renderErrorPage(status, { retryHref: req.originalUrl || '/' }))
}

import { Router } from 'express'
import { pgMany, pgOne } from '../lib/pg.js'
import { requireAuth } from '../middlewares/auth.js'
import { verificarAccesoSensible } from '../middlewares/security.js'
import XLSX from '../lib/xlsx-safe.js'
import PDFDocument from 'pdfkit'

const router = Router()

function cleanTel(v) { return String(v || '').replace(/\.0$/, '').trim() }

async function getConfig(iglesiaId) {
  const rows = await pgMany(
    'SELECT "clave","valor" FROM "Configuracion" WHERE "iglesiaId"=$1 OR "iglesiaId" IS NULL ORDER BY "iglesiaId" NULLS FIRST',
    [iglesiaId]
  ).catch(() => [])
  const c = {}
  for (const r of rows) c[r.clave] = r.valor
  return c
}

// Logo de la iglesia (config logo_url): solo http(s), rutas del sitio o
// data:image acotado. Un logo caído/inválido nunca rompe el export.
function safeLogoUrl(cfg) {
  const u = String(cfg?.logo_url || '').trim()
  if (!u) return ''
  if (u.startsWith('data:image/')) return u.length <= 500000 ? u : ''
  if (u.startsWith('/')) return u
  try {
    const parsed = new URL(u)
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : ''
  } catch { return '' }
}

function escAttr(v) {
  return String(v || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

async function fetchLogoBuffer(url) {
  if (!/^https?:\/\//.test(url)) return null
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(3000) })
    if (!r.ok || !(r.headers.get('content-type') || '').startsWith('image/')) return null
    const buf = Buffer.from(await r.arrayBuffer())
    return buf.byteLength <= 2 * 1024 * 1024 ? buf : null
  } catch { return null }
}

function buildPlanilla(personas, cfg, cultoNombre = '', fecha = '', asistenciaMap = null) {
  const nombreIglesia = cfg.nombre_iglesia || 'CULTO'
  const fechaStr = fecha || new Date().toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
  const rows = [
    [cultoNombre || nombreIglesia, '', '', '', `Fecha: ${fechaStr}`, '', '', '', ''],
    ['AVISO: SIEMPRE QUE LLEGUE ALGUIEN QUE NO ESTÉ EN LA LISTA, PEDIR NOMBRE, APELLIDO Y TELÉFONO.', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', ''],
    ['N°', 'APELLIDO', 'NOMBRE', 'Contacto', 'P', '', 'LIDER', 'ÁREA', 'COMENTARIO'],
  ]
  personas.forEach((p, i) => {
    const presente = asistenciaMap ? (asistenciaMap[p.id] ? 1 : 0) : null
    const apellido = presente === 1 ? `OK${p.apellido || ''}` : (p.apellido || '')
    rows.push([
      i + 1,
      apellido,
      p.nombre || '',
      cleanTel(p.telefono),
      presente === 1 ? 'True' : presente === 0 ? 'False' : '',
      '',
      p.liderNombre || '',
      p.grupoNombre || p.area || '',
      p.notas || '',
    ])
  })
  return rows
}

const COLS = [{ wch: 4 }, { wch: 22 }, { wch: 16 }, { wch: 14 }, { wch: 5 }, { wch: 3 }, { wch: 22 }, { wch: 10 }, { wch: 28 }]

router.get('/personas', requireAuth, verificarAccesoSensible, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const { estado, grupoId, cultoDia } = req.query
  const where = [`p."iglesiaId"=$1`, `p."deletedAt" IS NULL`]
  const params = [iglesiaId]
  let idx = 2
  if (estado)   { where.push(`p."estado"=$${idx++}`);   params.push(estado) }
  if (grupoId)  { where.push(`p."grupoId"=$${idx++}`);  params.push(Number(grupoId)) }
  if (cultoDia) { where.push(`p."cultoDia"=$${idx++}`); params.push(cultoDia) }

  const [cfg, personas, stats] = await Promise.all([
    getConfig(iglesiaId),
    pgMany(
      `SELECT p.*, g."nombre" as "grupoNombre", u."nombre" as "liderNombre"
       FROM "Persona" p
       LEFT JOIN "Grupo" g ON p."grupoId"=g."id" AND g."deletedAt" IS NULL
       LEFT JOIN "User" u ON p."asignadoAUserId"=u."id"
       WHERE ${where.join(' AND ')}
       ORDER BY p."apellido", p."nombre"`,
      params
    ),
    pgMany(
      `SELECT "estado", COUNT(*)::int as "total" FROM "Persona" WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL GROUP BY "estado"`,
      [iglesiaId]
    ),
  ])

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet(buildPlanilla(personas, cfg))
  ws['!cols'] = COLS
  XLSX.utils.book_append_sheet(wb, ws, 'MEMBRESÍA')
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    ['RESUMEN', ''], ['Generado:', new Date().toLocaleString('es-AR')],
    ['Total:', personas.length], [''],
    ['Estado', 'Cantidad'], ...stats.map(s => [s.estado, Number(s.total)])
  ]), 'Resumen')

  const buf = await XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', `attachment; filename="membresia-${Date.now()}.xlsx"`)
  res.send(buf)
})

router.get('/asistencia/:cultoId', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const culto = await pgOne(
    'SELECT * FROM "Culto" WHERE "id"=$1 AND "iglesiaId"=$2 AND "deletedAt" IS NULL',
    [Number(req.params.cultoId), iglesiaId]
  )
  if (!culto) return res.status(404).json({ error: 'Culto no encontrado' })

  const [cfg, personas, asistRows] = await Promise.all([
    getConfig(iglesiaId),
    pgMany(
      `SELECT p.*, g."nombre" as "grupoNombre", u."nombre" as "liderNombre"
       FROM "Persona" p
       LEFT JOIN "Grupo" g ON p."grupoId"=g."id" AND g."deletedAt" IS NULL
       LEFT JOIN "User" u ON p."asignadoAUserId"=u."id"
       WHERE p."iglesiaId"=$1 AND p."deletedAt" IS NULL
       ORDER BY p."apellido", p."nombre"`,
      [iglesiaId]
    ),
    pgMany('SELECT "personaId","presente" FROM "Asistencia" WHERE "cultoId"=$1', [culto.id]),
  ])

  const asistMap = {}
  asistRows.forEach(a => { asistMap[a.personaId] = a.presente })

  const presentes = Object.values(asistMap).filter(Boolean).length
  const pct = personas.length > 0 ? Math.round(presentes / personas.length * 100) : 0

  const wb = XLSX.utils.book_new()
  const data = buildPlanilla(personas, cfg, culto.nombre, culto.fecha, asistMap)
  data[0][6] = `Presentes: ${presentes}/${personas.length} (${pct}%)`
  const ws = XLSX.utils.aoa_to_sheet(data)
  ws['!cols'] = COLS
  XLSX.utils.book_append_sheet(wb, ws, culto.nombre.slice(0, 31))

  const buf = await XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', `attachment; filename="asistencia-${culto.fecha}.xlsx"`)
  res.send(buf)
})

router.get('/pdf/:tipo', requireAuth, verificarAccesoSensible, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const { tipo } = req.params
  const { cultoId, estado } = req.query
  const cfg = await getConfig(iglesiaId)
  const iglesia = cfg.nombre_iglesia || 'CULTO'
  const color = cfg.color_primario || '#2563EB'
  const logoUrl = safeLogoUrl(cfg)
  const fechaHoy = new Date().toLocaleDateString('es-AR')

  let titulo = '', personas = [], asistMap = null

  if (tipo === 'membresia') {
    titulo = 'Membresía'
    const where = [`p."iglesiaId"=$1`, `p."deletedAt" IS NULL`]
    const params = [iglesiaId]
    if (estado) { where.push(`p."estado"=$2`); params.push(estado) }
    personas = await pgMany(
      `SELECT p.*, g."nombre" as "grupoNombre", u."nombre" as "liderNombre"
       FROM "Persona" p
       LEFT JOIN "Grupo" g ON p."grupoId"=g."id" AND g."deletedAt" IS NULL
       LEFT JOIN "User" u ON p."asignadoAUserId"=u."id"
       WHERE ${where.join(' AND ')}
       ORDER BY p."apellido", p."nombre"`,
      params
    )
  } else if (tipo === 'asistencia' && cultoId) {
    const culto = await pgOne('SELECT * FROM "Culto" WHERE "id"=$1 AND "iglesiaId"=$2 AND "deletedAt" IS NULL', [Number(cultoId), iglesiaId])
    if (!culto) return res.status(404).send('Culto no encontrado')
    titulo = culto.nombre
    const [ps, ar] = await Promise.all([
      pgMany(
        `SELECT p.*, g."nombre" as "grupoNombre", u."nombre" as "liderNombre"
         FROM "Persona" p
         LEFT JOIN "Grupo" g ON p."grupoId"=g."id" AND g."deletedAt" IS NULL
         LEFT JOIN "User" u ON p."asignadoAUserId"=u."id"
         WHERE p."iglesiaId"=$1 AND p."deletedAt" IS NULL
         ORDER BY p."apellido", p."nombre"`,
        [iglesiaId]
      ),
      pgMany('SELECT "personaId","presente" FROM "Asistencia" WHERE "cultoId"=$1', [culto.id]),
    ])
    personas = ps
    asistMap = {}
    ar.forEach(a => { asistMap[a.personaId] = a.presente })
  }

  const presentes = asistMap ? Object.values(asistMap).filter(Boolean).length : 0
  const pct = personas.length > 0 ? Math.round(presentes / personas.length * 100) : 0

  const filas = personas.map((p, i) => {
    const presente = asistMap ? (asistMap[p.id] ? 1 : 0) : null
    const apellido = presente === 1
      ? `<strong style="color:#16A34A">OK${p.apellido || ''}</strong>`
      : (p.apellido || '')
    return `<tr>
      <td class="num">${i + 1}</td>
      <td>${apellido}</td>
      <td>${p.nombre || ''}</td>
      <td class="tel">${cleanTel(p.telefono)}</td>
      <td class="area">${p.grupoNombre || ''}</td>
      <td>${p.liderNombre || ''}</td>
      <td class="comment">${p.notas || ''}</td>
    </tr>`
  }).join('')

  const html = `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>${iglesia} — ${titulo}</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:-apple-system,'Helvetica Neue',Arial,sans-serif;font-size:11px;color:#1E293B}
  .header{padding:10px 16px 8px;border-bottom:2px solid ${color};display:flex;justify-content:space-between;align-items:flex-end}
  .header h1{font-size:16px;font-weight:800;color:${color}}
  .header h2{font-size:12px;font-weight:600;color:#374151;margin-top:2px}
  .header-r{text-align:right;font-size:11px;color:#64748B}
  .stats{display:flex;gap:16px;padding:6px 16px;background:#F8FAFC;border-bottom:1px solid #E2E8F0}
  .stat{display:flex;align-items:center;gap:6px}
  .sv{font-size:18px;font-weight:800;color:${color}}
  .sl{font-size:10px;color:#64748B;text-transform:uppercase;letter-spacing:.3px}
  table{width:100%;border-collapse:collapse}
  th{padding:5px 8px;background:#F1F5F9;border-bottom:1px solid #CBD5E1;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:#64748B;text-align:left}
  td{padding:4px 8px;border-bottom:1px solid #F1F5F9;vertical-align:middle}
  tr:nth-child(even) td{background:#FAFAFA}
  .num{width:28px;color:#94A3B8;font-size:10px}
  .tel{color:#475569;font-size:10px}
  .area{font-weight:700;color:${color};width:60px}
  .comment{color:#94A3B8;font-style:italic;font-size:10px}
  .footer{padding:6px 16px;border-top:1px solid #E2E8F0;display:flex;justify-content:space-between;font-size:9px;color:#94A3B8;margin-top:4px}
  .print-btn{position:fixed;top:12px;right:12px;padding:8px 16px;background:${color};color:white;border:none;border-radius:4px;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.2)}
  @media print{.print-btn{display:none}td,th{padding:3px 6px}@page{margin:8mm;size:A4}}
</style></head>
<body>
<button class="print-btn" onclick="window.print()"> Imprimir / PDF</button>
<div class="header">
  <div style="display:flex;align-items:center;gap:12px">${logoUrl ? `<img src="${escAttr(logoUrl)}" alt="" style="height:40px;max-width:160px;object-fit:contain">` : ''}<div><h1>${iglesia}</h1><h2>${titulo}</h2></div></div>
  <div class="header-r">${fechaHoy}<br>${personas.length} miembros${tipo === 'asistencia' ? `<br><strong>${presentes} presentes (${pct}%)</strong>` : ''}</div>
</div>
${tipo === 'asistencia' ? `<div class="stats">
  <div class="stat"><span class="sv" style="color:#16A34A">${presentes}</span><span class="sl">Presentes</span></div>
  <div class="stat"><span class="sv" style="color:#DC2626">${personas.length - presentes}</span><span class="sl">Ausentes</span></div>
  <div class="stat"><span class="sv">${pct}%</span><span class="sl">Asistencia</span></div>
</div>` : ''}
<table>
  <thead><tr><th>N°</th><th>Apellido</th><th>Nombre</th><th>Contacto</th><th>Área</th><th>Líder</th><th>Comentario</th></tr></thead>
  <tbody>${filas}</tbody>
</table>
<div class="footer"><span>Church System</span><span>Generado: ${new Date().toLocaleString('es-AR')}</span></div>
<script>if(new URLSearchParams(location.search).get('print')==='1')window.onload=()=>setTimeout(()=>window.print(),400)</script>
</body></html>`

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.send(html)
})

router.get('/seguimientos', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const rows = await pgMany(
    `SELECT p."apellido", p."nombre", s."tipo", s."nota", s."proximoContacto", s."createdAt", u."nombre" as "autor"
     FROM "Seguimiento" s
     JOIN "Persona" p ON s."personaId"=p."id" AND p."deletedAt" IS NULL
     LEFT JOIN "User" u ON s."userId"=u."id"
     WHERE s."iglesiaId"=$1 AND s."deletedAt" IS NULL
     ORDER BY s."createdAt" DESC`,
    [iglesiaId]
  )
  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(rows)
  ws['!cols'] = [{ wch: 16 }, { wch: 14 }, { wch: 12 }, { wch: 50 }, { wch: 14 }, { wch: 18 }, { wch: 20 }]
  XLSX.utils.book_append_sheet(wb, ws, 'Seguimientos')
  const buf = await XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', 'attachment; filename="seguimientos.xlsx"')
  res.send(buf)
})

router.get('/excel/personas', requireAuth, verificarAccesoSensible, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const [cfg, personas] = await Promise.all([
    getConfig(iglesiaId),
    pgMany(
      `SELECT p.*, g."nombre" as "grupoNombre", u."nombre" as "liderNombre"
       FROM "Persona" p
       LEFT JOIN "Grupo" g ON p."grupoId"=g."id" AND g."deletedAt" IS NULL
       LEFT JOIN "User" u ON p."asignadoAUserId"=u."id"
       WHERE p."iglesiaId"=$1 AND p."deletedAt" IS NULL
       ORDER BY p."apellido", p."nombre"`,
      [iglesiaId]
    ),
  ])

  const nombre = cfg.nombre_iglesia || 'Iglesia'
  const wb = XLSX.utils.book_new()
  const sheetData = [
    [nombre, '', '', '', `Fecha: ${new Date().toLocaleDateString('es-AR')}`, '', '', '', ''],
    ['AVISO: SIEMPRE QUE LLEGUE ALGUIEN QUE NO ESTÉ EN LA LISTA, PEDIR NOMBRE, APELLIDO Y TELÉFONO.', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', ''],
    ['N°', 'APELLIDO', 'NOMBRE', 'Contacto', 'P', '', 'LIDER', 'ÁREA', 'COMENTARIO'],
    ...personas.map((p, i) => [i + 1, p.apellido || '', p.nombre || '', cleanTel(p.telefono), '', '', p.liderNombre || '', p.grupoNombre || '', p.notas || ''])
  ]
  const ws = XLSX.utils.aoa_to_sheet(sheetData)
  ws['!cols'] = [{ wch: 4 }, { wch: 22 }, { wch: 16 }, { wch: 14 }, { wch: 5 }, { wch: 3 }, { wch: 22 }, { wch: 10 }, { wch: 28 }]
  XLSX.utils.book_append_sheet(wb, ws, 'MEMBRESÍA')
  const buf = await XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', `attachment; filename="membresia-${new Date().toISOString().slice(0, 10)}.xlsx"`)
  res.send(buf)
})

router.get('/reporte/:tipo', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const { tipo } = req.params
  const { mes } = req.query
  const cfg = await getConfig(iglesiaId)
  const iglesia = cfg.nombre_iglesia || 'Church System'
  const color = cfg.color_primario || '#2563EB'
  const logoUrl = safeLogoUrl(cfg)
  const fechaHoy = new Date().toLocaleDateString('es-AR')

  let desde, hasta, titulo

  if (tipo === 'semanal') {
    const hoy = new Date()
    const lunes = new Date(hoy); lunes.setDate(hoy.getDate() - hoy.getDay() + 1)
    const dom = new Date(lunes); dom.setDate(lunes.getDate() + 6)
    desde = lunes.toISOString().slice(0, 10)
    hasta = dom.toISOString().slice(0, 10)
    const fmtDia = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
    titulo = `Reporte semanal — ${fmtDia(desde)} al ${fmtDia(hasta)}`
  } else {
    const m = mes || new Date().toISOString().slice(0, 7)
    const [y, mo] = m.split('-').map(Number)
    desde = `${m}-01`
    hasta = new Date(y, mo, 0).toISOString().slice(0, 10)
    titulo = `Reporte mensual — ${new Date(y, mo - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}`
  }

  const [nuevasPersonas, cultos, seguimientos, finanzas, totalPersonasRow] = await Promise.all([
    pgMany(
      `SELECT "nombre","apellido","estado","telefono","createdAt"
       FROM "Persona"
       WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL AND "createdAt"::date BETWEEN $2::date AND $3::date
       ORDER BY "createdAt" DESC`,
      [iglesiaId, desde, hasta]
    ),
    pgMany(
      `SELECT c."nombre", c."fecha",
              COUNT(CASE WHEN a."presente"=true THEN 1 END)::int as "presentes",
              COUNT(a."id")::int as "total"
       FROM "Culto" c
       LEFT JOIN "Asistencia" a ON a."cultoId"=c."id"
       WHERE c."iglesiaId"=$1 AND c."fecha" BETWEEN $2 AND $3 AND c."deletedAt" IS NULL
       GROUP BY c."id", c."nombre", c."fecha"
       ORDER BY c."fecha"`,
      [iglesiaId, desde, hasta]
    ),
    pgMany(
      `SELECT "tipo", COUNT(*)::int as "qty"
       FROM "Seguimiento"
       WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL AND "createdAt"::date BETWEEN $2::date AND $3::date
       GROUP BY "tipo"`,
      [iglesiaId, desde, hasta]
    ),
    pgMany(
      `SELECT "tipo", SUM("monto") as "total", COUNT(*)::int as "qty"
       FROM "Finanza"
       WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL AND "fecha" BETWEEN $2 AND $3
       GROUP BY "tipo"`,
      [iglesiaId, desde, hasta]
    ),
    pgOne('SELECT COUNT(*)::int AS c FROM "Persona" WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL', [iglesiaId]),
  ])

  const totalPersonas = Number(totalPersonasRow?.c ?? 0)
  const totalOfrendas = finanzas.reduce((a, b) => a + Number(b.total || 0), 0)
  const totalPresentes = cultos.reduce((a, c) => a + Number(c.presentes), 0)
  const totalCultoAsist = cultos.reduce((a, c) => a + Number(c.total), 0)
  const pctAsist = totalCultoAsist > 0 ? Math.round(totalPresentes / totalCultoAsist * 100) : 0

  // ?format=pdf → PDF real (antes el botón PDF descargaba el HTML con nombre .xlsx)
  if (req.query.format === 'pdf') {
    const safeColor = /^#[0-9a-f]{6}$/i.test(color) ? color : '#2563EB'
    const logoBuf = await fetchLogoBuffer(logoUrl)
    const doc = new PDFDocument({ size: 'A4', margins: { top: 40, left: 40, bottom: 40, right: 40 } })
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="reporte-${tipo}-${desde}.pdf"`)
    doc.pipe(res)

    const pageW = 595.28
    const x0 = 40
    const w = pageW - 80

    doc.rect(x0, 40, w, 64).fill(safeColor)
    const textX = logoBuf ? x0 + 166 : x0 + 16
    const textW = logoBuf ? w - 340 : w - 190
    if (logoBuf) doc.image(logoBuf, x0 + 16, 52, { fit: [140, 40] })
    doc.fillColor('white').font('Helvetica-Bold').fontSize(20).text(iglesia, textX, 52, { width: textW })
    doc.font('Helvetica').fontSize(12).text(titulo, textX, 78, { width: textW })
    doc.fontSize(10).text(`Generado: ${fechaHoy}`, x0 + w - 170, 54, { width: 154, align: 'right' })
    doc.text(`${totalPersonas} miembros en total`, x0 + w - 170, 68, { width: 154, align: 'right' })

    let y = 120
    const cards = [
      ['Nuevas personas', String(nuevasPersonas.length)],
      ['Cultos realizados', String(cultos.length)],
      ['Asistencia promedio', `${pctAsist}%`],
      ['Ofrendas', totalOfrendas > 0 ? `$${Number(totalOfrendas).toLocaleString('es-AR')}` : '$0'],
    ]
    const cardW = (w - 36) / 4
    cards.forEach(([label, value], i) => {
      const x = x0 + i * (cardW + 12)
      doc.roundedRect(x, y, cardW, 58, 8).fillColor('#F8FAFC').fill().strokeColor('#E2E8F0').stroke()
      doc.fillColor(safeColor).font('Helvetica-Bold').fontSize(20).text(value, x + 10, y + 10, { width: cardW - 20 })
      doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8).text(label.toUpperCase(), x + 10, y + 38, { width: cardW - 20 })
    })
    y += 78

    const drawTable = (title, headers, rows) => {
      if (y > 720) { doc.addPage(); y = 40 }
      doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(13).text(title, x0, y)
      y += 20
      const colW = headers.map(h => h.w)
      const drawRow = (cells, bold = false, bg = null) => {
        if (y > 780) { doc.addPage(); y = 40 }
        if (bg) doc.rect(x0, y - 3, w, 18).fillColor(bg).fill()
        let cx = x0
        doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(10)
        cells.forEach((cell, i) => {
          doc.fillColor('#334155').text(String(cell ?? '—'), cx + 4, y, { width: colW[i] - 8, lineBreak: false })
          cx += colW[i]
        })
        y += 18
      }
      if (!rows.length) {
        doc.fillColor('#94A3B8').font('Helvetica').fontSize(11).text('Sin registros en este período', x0, y + 2)
        y += 36
        return
      }
      drawRow(headers.map(h => h.label), true, '#F1F5F9')
      rows.forEach(r => drawRow(r))
      y += 14
    }

    drawTable('Nuevas personas', [
      { label: 'Nombre', w: 190 }, { label: 'Estado', w: 110 }, { label: 'Teléfono', w: 110 }, { label: 'Fecha ingreso', w: 105 },
    ], nuevasPersonas.map(p => [`${p.apellido || ''} ${p.nombre || ''}`.trim() || '—', p.estado || '—', p.telefono || '—', p.createdAt ? new Date(p.createdAt).toLocaleDateString('es-AR') : '—']))

    drawTable('Asistencia por culto', [
      { label: 'Culto', w: 200 }, { label: 'Fecha', w: 95 }, { label: 'Presentes', w: 80 }, { label: 'Total', w: 60 }, { label: '%', w: 80 },
    ], cultos.map(c => {
      const p = c.total > 0 ? Math.round(c.presentes / c.total * 100) : 0
      return [c.nombre || '—', new Date(String(c.fecha).slice(0, 10) + 'T00:00:00').toLocaleDateString('es-AR'), String(c.presentes), String(c.total), `${p}%`]
    }))

    if (seguimientos.length > 0) {
      drawTable('Seguimientos realizados', [
        { label: 'Tipo', w: 340 }, { label: 'Cantidad', w: 175 },
      ], seguimientos.map(s => [s.tipo || '—', String(s.qty)]))
    }

    if (finanzas.length > 0) {
      drawTable('Finanzas del período', [
        { label: 'Tipo', w: 220 }, { label: 'Cantidad', w: 120 }, { label: 'Total', w: 175 },
      ], [
        ...finanzas.map(f => [f.tipo || '—', String(f.qty), `$${Number(f.total || 0).toLocaleString('es-AR')}`]),
        ['TOTAL', '', `$${totalOfrendas.toLocaleString('es-AR')}`],
      ])
    }

    if (y > 740) doc.addPage()
    doc.fillColor('#94A3B8').font('Helvetica').fontSize(9)
      .text(`Church System — Generado el ${new Date().toLocaleString('es-AR')}`, x0, 782, { width: w, align: 'center' })
    doc.end()
    return
  }

  const html = `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>${titulo}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,'Helvetica Neue',Arial,sans-serif;font-size:13px;color:#0F172A;background:#F8FAFC}
.wrap{max-width:860px;margin:0 auto;padding:24px}
.header{background:${color};color:white;padding:20px 28px;border-radius:12px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:flex-end}
.header h1{font-size:22px;font-weight:800;margin-bottom:4px}
.header h2{font-size:14px;opacity:.75}
.header-r{text-align:right;font-size:12px;opacity:.8}
.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px}
.card{background:white;border-radius:10px;padding:16px;border:1px solid #E2E8F0}
.card .v{font-size:28px;font-weight:800;color:${color};line-height:1}
.card .l{font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:#64748B;margin-top:4px}
.sect{background:white;border-radius:10px;padding:18px 20px;margin-bottom:16px;border:1px solid #E2E8F0}
.sect h3{font-size:14px;font-weight:700;margin-bottom:14px;color:${color}}
table{width:100%;border-collapse:collapse;font-size:12px}
th{padding:7px 10px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:#64748B}
td{padding:7px 10px;border-bottom:1px solid #F8FAFC;color:#334155}
.bar{height:5px;background:#E2E8F0;border-radius:3px;overflow:hidden;margin-top:5px}
.fill{height:100%;border-radius:3px;background:${color}}
.empty{text-align:center;color:#94A3B8;padding:20px;font-size:12px}
.badge{display:inline-block;padding:2px 8px;border-radius:10px;font-size:10px;font-weight:600}
.badge-ACTIVO{background:#DCFCE7;color:#15803D}
.badge-VISITANTE{background:#FEF3C7;color:#92400E}
.badge-NUEVO{background:#DBEAFE;color:#1D4ED8}
.badge-INACTIVO{background:#FEE2E2;color:#DC2626}
.footer{text-align:center;font-size:10px;color:#94A3B8;margin-top:20px;padding-top:16px;border-top:1px solid #E2E8F0}
.print-btn{position:fixed;top:16px;right:16px;padding:8px 18px;background:${color};color:white;border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.2)}
@media print{.print-btn{display:none}body{background:white}.wrap{padding:12px}@page{margin:10mm;size:A4}}
</style></head>
<body>
<button class="print-btn" onclick="window.print()"> Imprimir / Guardar PDF</button>
<div class="wrap">
  <div class="header">
    <div style="display:flex;align-items:center;gap:12px">${logoUrl ? `<img src="${escAttr(logoUrl)}" alt="" style="height:44px;max-width:180px;object-fit:contain">` : ''}<div><h1>Cultos ${iglesia}</h1><h2>${titulo}</h2></div></div>
    <div class="header-r">Generado: ${fechaHoy}<br>${totalPersonas} miembros en total</div>
  </div>
  <div class="cards">
    <div class="card"><div class="v">${nuevasPersonas.length}</div><div class="l">Nuevas personas</div></div>
    <div class="card"><div class="v">${cultos.length}</div><div class="l">Cultos realizados</div></div>
    <div class="card"><div class="v" style="color:${pctAsist>=70?'#16A34A':pctAsist>=45?'#D97706':'#DC2626'}">${pctAsist}%</div><div class="l">Asistencia prom.</div></div>
    <div class="card"><div class="v">${totalOfrendas > 0 ? '$'+totalOfrendas.toLocaleString('es-AR') : '—'}</div><div class="l">Ofrendas</div></div>
  </div>
  ${nuevasPersonas.length > 0 ? `<div class="sect"><h3> Nuevas personas (${nuevasPersonas.length})</h3><table><thead><tr><th>Nombre</th><th>Estado</th><th>Teléfono</th><th>Fecha ingreso</th></tr></thead><tbody>${nuevasPersonas.map(p => `<tr><td><strong>${p.apellido || ''} ${p.nombre || ''}</strong></td><td><span class="badge badge-${p.estado}">${p.estado}</span></td><td>${p.telefono || '—'}</td><td>${new Date(p.createdAt).toLocaleDateString('es-AR')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="sect"><h3> Nuevas personas</h3><p class="empty">Sin nuevas personas en este período</p></div>'}
  ${cultos.length > 0 ? `<div class="sect"><h3> Asistencia por culto</h3><table><thead><tr><th>Culto</th><th>Fecha</th><th>Presentes</th><th>Total</th><th>%</th></tr></thead><tbody>${cultos.map(c => { const p = c.total > 0 ? Math.round(c.presentes / c.total * 100) : 0; const col = p>=70?'#16A34A':p>=45?'#D97706':'#DC2626'; return `<tr><td><strong>${c.nombre}</strong></td><td>${c.fecha}</td><td style="color:${col};font-weight:700">${c.presentes}</td><td>${c.total}</td><td><div style="min-width:60px">${p}%<div class="bar"><div class="fill" style="width:${p}%;background:${col}"></div></div></div></td></tr>` }).join('')}</tbody></table></div>` : '<div class="sect"><h3> Cultos</h3><p class="empty">Sin cultos en este período</p></div>'}
  ${seguimientos.length > 0 ? `<div class="sect"><h3> Seguimientos realizados</h3><table><thead><tr><th>Tipo</th><th>Cantidad</th></tr></thead><tbody>${seguimientos.map(s => `<tr><td>${s.tipo}</td><td><strong>${s.qty}</strong></td></tr>`).join('')}</tbody></table></div>` : ''}
  ${finanzas.length > 0 ? `<div class="sect"><h3> Finanzas del período</h3><table><thead><tr><th>Tipo</th><th>Cantidad</th><th>Total</th></tr></thead><tbody>${finanzas.map(f => `<tr><td>${f.tipo}</td><td>${f.qty}</td><td><strong>$${Number(f.total||0).toLocaleString('es-AR')}</strong></td></tr>`).join('')}<tr style="border-top:2px solid #E2E8F0"><td colspan="2"><strong>TOTAL</strong></td><td><strong style="color:${color}">$${totalOfrendas.toLocaleString('es-AR')}</strong></td></tr></tbody></table></div>` : ''}
  <div class="footer">Church System — Generado el ${new Date().toLocaleString('es-AR')}</div>
</div>
<script>if(new URLSearchParams(location.search).get('print')==='1')window.onload=()=>setTimeout(()=>window.print(),500)</script>
</body></html>`

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.send(html)
})

export default router

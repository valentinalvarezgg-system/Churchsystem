import { useEffect, useState } from 'react'
import Icons from '../components/Icons.jsx'
import { useParams } from 'react-router-dom'
import Menu from '../components/Menu.jsx'
import { apiFetch, getApiUrl } from '../services/api.js'
import { toast } from '../components/Toast.jsx'
import QRScannerNativo from '../components/QRScannerNativo.jsx'
import BrandLogo, { BrandMark } from '../components/BrandLogo.jsx'

export function CheckInPublico() {
  const { cultoId, token } = useParams()
  const [culto, setCulto]     = useState(null)
  const [step, setStep]       = useState('form') // form | loading | ok | error
  const [mode, setMode]       = useState('nuevo') // nuevo | existente
  const [form, setForm]       = useState({ nombre:'', apellido:'', email:'', telefono:'' })
  const [resultado, setResult] = useState(null)
  const [err, setErr]         = useState(null)
  const [sugerencias, setSugerencias] = useState([])
  const [buscandoSuger, setBuscandoSuger] = useState(false)
  const [seleccionados, setSeleccionados] = useState([])
  const [familiares, setFamiliares] = useState([])
  const [agregando, setAgregando] = useState({})

  function cargarInfo() {
    const base = getApiUrl()
    fetch(`${base}/checkin/info/${cultoId}/${token}`)
      .then(r => r.json())
      .then(d => { if (d.error) setErr(d.error); else setCulto(d) })
      .catch(() => setErr('Sin conexión con el servidor'))
  }

  useEffect(() => { cargarInfo() }, [cultoId, token])

  // Reinicia el formulario para la próxima persona (uso en puerta, de pie):
  // conserva el modo elegido y refresca el total de registrados.
  function nuevoCheckin() {
    setForm({ nombre: '', apellido: '', email: '', telefono: '' })
    setSeleccionados([]); setSugerencias([]); setFamiliares([]); setAgregando({})
    setResult(null); setStep('form')
    cargarInfo()
  }

  // Selección múltiple de sugerencias (familia con el mismo apellido):
  // tocar una fila la suma/quita; las ya presentes no se pueden seleccionar.
  function toggleSeleccion(p) {
    if (p.presente) return
    setSeleccionados(prev => prev.some(x => x.id === p.id) ? prev.filter(x => x.id !== p.id) : [...prev, p])
  }

  // Sugerencias de personas ya registradas mientras escribe nombre/apellido
  useEffect(() => {
    if (mode !== 'existente') { setSugerencias([]); return }
    const q = `${form.nombre} ${form.apellido}`.trim()
    if (q.length < 2) { setSugerencias([]); return }
    let activo = true
    setBuscandoSuger(true)
    const timer = setTimeout(async () => {
      try {
        const r = await fetch(`${getApiUrl()}/checkin/buscar/${cultoId}/${token}?q=${encodeURIComponent(q)}`).then(x => x.json())
        if (activo) setSugerencias(Array.isArray(r) ? r : [])
      } catch { if (activo) setSugerencias([]) }
      if (activo) setBuscandoSuger(false)
    }, 250)
    return () => { activo = false; clearTimeout(timer) }
  }, [mode, form.nombre, form.apellido, cultoId, token])

  // Tras confirmar, sugerir familiares relacionados para registrarlos también
  useEffect(() => {
    if (step !== 'ok' || mode !== 'existente' || !resultado?.persona?.id) return
    let activo = true
    fetch(`${getApiUrl()}/checkin/familiares/${cultoId}/${token}?personaId=${resultado.persona.id}`)
      .then(r => r.json())
      .then(d => { if (activo) setFamiliares(Array.isArray(d) ? d : []) })
      .catch(() => { if (activo) setFamiliares([]) })
    return () => { activo = false }
  }, [step, mode, resultado, cultoId, token])

  // Quien ya está registrado alcanza con nombre y apellido (ideal: tocando
  // su nombre en las sugerencias); el teléfono solo se pide en el primer registro.
  async function handleSubmit(e) {
    e.preventDefault()
    if (mode === 'nuevo' && !form.telefono.trim()) {
      toast.error('Teléfono obligatorio')
      return
    }
    if (mode === 'nuevo' && (!form.nombre.trim() || !form.apellido.trim())) {
      toast.error('Nombre y apellido son obligatorios para primer registro')
      return
    }
    if (mode === 'existente' && seleccionados.length === 0 && (!form.nombre.trim() || !form.apellido.trim())) {
      toast.error('Tocá tu nombre en las sugerencias o escribí nombre y apellido')
      return
    }
    if (mode === 'visitante' && (!form.nombre.trim() || !form.apellido.trim())) {
      toast.error('Escribí tu nombre y apellido')
      return
    }
    // Grupo familiar: confirmar a cada seleccionado (uno por POST, el mismo
    // endpoint por personaId de la selección simple), con aviso si alguno falla.
    if (mode === 'existente' && seleccionados.length > 0) {
      setStep('loading')
      const confirmadas = []
      const fallidas = []
      for (const p of seleccionados) {
        try {
          const r = await fetch(`${getApiUrl()}/checkin/registrar/${cultoId}/${token}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ modo: 'existente', personaId: p.id }),
          }).then(x => x.json())
          if (r.error) fallidas.push(`${p.nombre} ${p.apellido || ''}`.trim())
          else confirmadas.push(r.persona || p)
        } catch { fallidas.push(`${p.nombre} ${p.apellido || ''}`.trim()) }
      }
      if (confirmadas.length) {
        setResult({ ok: true, persona: confirmadas[0], personas: confirmadas })
        setStep('ok'); cargarInfo()
        if (fallidas.length) toast.error(`No se pudo registrar: ${fallidas.join(', ')}`)
      } else {
        setErr(`No se pudo registrar: ${fallidas.join(', ')}`)
        setStep('error')
      }
      return
    }
    setStep('loading')
    try {
      const base = getApiUrl()
      const r = await fetch(`${base}/checkin/registrar/${cultoId}/${token}`, {
        method: 'POST',
        headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({
          nombre: form.nombre,
          apellido: form.apellido,
          email: mode === 'nuevo' ? form.email : '',
          telefono: (mode === 'nuevo' || mode === 'visitante') ? form.telefono : '',
          modo: mode,
        })
      }).then(r => r.json())
      if (r.error) { setErr(r.error); setStep('error') }
      else          { setResult(r); setStep('ok'); cargarInfo(); window.dispatchEvent(new Event('church:data-changed')) }
    } catch {
      setErr('Error de conexión')
      setStep('error')
    }
  }

  async function agregarFamiliar(fam) {
    setAgregando(prev => ({ ...prev, [fam.id]: true }))
    try {
      const r = await fetch(`${getApiUrl()}/checkin/registrar/${cultoId}/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modo: 'existente', personaId: fam.id }),
      }).then(x => x.json())
      if (r.error) toast.error(r.error)
      else {
        setFamiliares(prev => prev.map(x => x.id === fam.id ? { ...x, presente: true } : x))
        toast.success(`${fam.nombre} ya quedó registrado`)
        window.dispatchEvent(new Event('church:data-changed'))
      }
    } catch { toast.error('Error de conexión') }
    setAgregando(prev => ({ ...prev, [fam.id]: false }))
  }

  // Branding Tahoe (piloto Login/Registro): fondo profundo con brillo
  // violeta de marca, card translúcida con blur y logo Nodo-C. Los colores
  // claros explícitos son los del piloto para pantallas siempre oscuras
  // (BRANDING-RULES §5/§8). Tamaños grandes: se usa de pie, a ~1,5 m.
  const s = {
    page: { minHeight:'100vh', background:'radial-gradient(circle at 50% -20%, rgba(181,204,122,.24), transparent 36%), radial-gradient(circle at 12% 82%, rgba(82,122,77,.10), transparent 28%), linear-gradient(145deg, #0F1F17 0%, #1E3A2E 58%, #0F1F17 100%)', display:'flex', alignItems:'center', justifyContent:'center', padding:'clamp(16px, 3vw, 32px)', position:'relative', overflow:'hidden', fontFamily:'var(--font)', isolation:'isolate' },
    orb1: { position:'fixed', width:560, height:560, borderRadius:'50%', background:'radial-gradient(circle, rgba(181,204,122,.22), rgba(181,204,122,.04) 58%, transparent 70%)', filter:'blur(18px)', opacity:.78, top:-260, right:-150, pointerEvents:'none' },
    orb2: { position:'fixed', width:420, height:420, borderRadius:'50%', background:'radial-gradient(circle, rgba(181,204,122,.12), rgba(181,204,122,.02) 58%, transparent 70%)', filter:'blur(20px)', opacity:.7, bottom:-220, left:-180, pointerEvents:'none' },
    card: { position:'relative', background:'linear-gradient(145deg, rgba(31,35,50,.82), rgba(18,21,33,.76))', backdropFilter:'blur(32px) saturate(145%)', WebkitBackdropFilter:'blur(32px) saturate(145%)', border:'1px solid rgba(255,255,255,.12)', borderRadius:'var(--r-2xl)', padding:'40px 36px', width:'100%', maxWidth:460, boxShadow:'0 28px 80px rgba(0,0,0,.48), inset 0 1px 0 rgba(255,255,255,.07)' },
    label: { fontSize:13, fontWeight:700, textTransform:'uppercase', letterSpacing:.6, color:'#C5CAD7', display:'block', marginBottom:6 },
    input: { width:'100%', padding:'16px 16px', minHeight:56, background:'rgba(8,11,20,.56)', border:'1px solid rgba(255,255,255,.105)', borderRadius:'var(--r-input)', color:'#F7F8FC', fontSize:18, outline:'none', boxSizing:'border-box', fontFamily:'inherit', boxShadow:'inset 0 1px 2px rgba(0,0,0,.16)' },
    btn: { width:'100%', padding:18, background:'var(--gradient)', border:'1px solid rgba(255,255,255,.16)', borderRadius:'var(--r-input)', color:'white', fontSize:19, fontWeight:700, cursor:'pointer', marginTop:8, boxShadow:'var(--shadow-btn)' },
  }
  const orbes = (<><div style={s.orb1} /><div style={s.orb2} /></>)

  // Los ya confirmados en grupo no se vuelven a sugerir como familiares
  const familiaresVisibles = familiares.filter(f => !seleccionados.some(x => x.id === f.id))

  if (err) return (
    <div style={s.page}>{orbes}<div style={{...s.card, textAlign:'center'}}>
      <div style={{display:'flex', justifyContent:'center', marginBottom:18}}><BrandMark size={56} /></div>
      <div style={{marginBottom:12}}><Icons.AlertTriangle size={56} color="#F59E0B" /></div>
      <h2 style={{color:'#F7F8FC', fontSize:24, marginBottom:8, fontFamily:'var(--font-title)'}}>QR inválido</h2>
      <p style={{color:'rgba(255,255,255,0.4)', fontSize:16}}>{err}</p>
    </div></div>
  )

  if (!culto) return (
    <div style={s.page}>{orbes}<div style={{...s.card, textAlign:'center'}}>
      <div style={{display:'flex', justifyContent:'center', marginBottom:12, animation:'pulse 1s infinite'}}><BrandMark size={56} /></div>
      <p style={{color:'rgba(255,255,255,0.4)', fontSize:18}}>Cargando...</p>
    </div></div>
  )

  return (
    <div style={s.page}>
      {orbes}
      <div style={s.card}>
        <div style={{display:'flex', justifyContent:'center', marginBottom:24}}>
          <BrandLogo size={52} textColor="#F7F8FC" subtitleColor="#A8AFBF" />
        </div>
        <div style={{textAlign:'center', marginBottom:32}}>
          <h1 style={{color:'#F7F8FC', fontSize:30, fontWeight:800, marginBottom:6, letterSpacing:-.5, fontFamily:'var(--font-title)'}}>{culto.culto?.nombre}</h1>
          <p style={{color:'rgba(255,255,255,0.5)', fontSize:17}}>{culto.culto?.fecha} · {culto.totalPresentes} registrados</p>
        </div>

        {step === 'ok' ? (
          <div style={{textAlign:'center'}}>
            <div style={{marginBottom:14}}><Icons.CheckCircle size={80} color="#86EFAC" /></div>
            <h2 style={{color:'#F7F8FC', fontSize:32, fontWeight:800, marginBottom:10, fontFamily:'var(--font-title)'}}>
              {resultado?.personas?.length > 1 ? '¡Bienvenidos!' : `¡Bienvenido, ${resultado?.persona?.nombre?.split(' ')[0]}!`}
            </h2>
            <p style={{color:'rgba(255,255,255,0.55)', fontSize:18}}>
              {resultado?.personas?.length > 1 ? resultado.personas.map(p => p.nombre).join(', ') : 'Tu asistencia fue registrada.'}
            </p>
            <div style={{marginTop:22, padding:'14px 18px', background:'rgba(22,163,74,0.15)', borderRadius:10, border:'1px solid rgba(22,163,74,0.3)'}}>
              <p style={{color:'#86EFAC', fontSize:17, fontWeight:700, margin:0}}>
                {resultado?.personas?.length > 1
                  ? `${resultado.personas.length} asistencias confirmadas`
                  : resultado?.persona?.estado === 'VISITANTE' ? 'Registrado como nuevo visitante' : 'OK Asistencia confirmada'}
              </p>
            </div>
            {familiaresVisibles.length > 0 && (
              <div style={{marginTop:20, textAlign:'left'}}>
                <p style={{color:'#F7F8FC', fontSize:17, fontWeight:700, marginBottom:10}}>¿Vino alguien más de tu familia?</p>
                <div style={{display:'flex', flexDirection:'column', gap:8}}>
                  {familiaresVisibles.map(f => (
                    <div key={f.id} style={{display:'flex', alignItems:'center', gap:10, padding:'12px 14px', borderRadius:10, background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.12)'}}>
                      <span style={{flex:1, minWidth:0}}>
                        <span style={{display:'block', color:'#F7F8FC', fontSize:16, fontWeight:600}}>{f.nombre} {f.apellido}</span>
                        <span style={{display:'block', fontSize:13, color:'rgba(255,255,255,0.5)'}}>{f.relacionLabel}</span>
                      </span>
                      {f.presente
                        ? <span style={{fontSize:13, color:'#86EFAC', fontWeight:700}}>Ya registrado ✓</span>
                        : <button type="button" disabled={agregando[f.id]} onClick={() => agregarFamiliar(f)}
                            style={{padding:'11px 16px', borderRadius:9, border:'none', background:'var(--gradient)', color:'#F7F8FC', fontSize:13, fontWeight:700, cursor:'pointer', minHeight:46, opacity: agregando[f.id] ? .6 : 1}}>
                            {agregando[f.id] ? '...' : 'Confirmar también'}
                          </button>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <button type="button" onClick={nuevoCheckin} style={{ ...s.btn, marginTop:24 }}>
              Nuevo check-in
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{display:'flex', flexDirection:'column', gap:18}}>
            <div>
              <label style={s.label}>¿Cómo querés continuar? *</label>
              <div style={{display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:8}}>
                <button type="button" onClick={() => setMode('nuevo')}
                  style={{
                    padding:'15px 10px',
                    borderRadius:8,
                    border: mode === 'nuevo' ? '1px solid rgba(181,204,122,0.65)' : '1px solid rgba(255,255,255,0.12)',
                    background: mode === 'nuevo' ? 'rgba(107,92,255,0.18)' : 'rgba(255,255,255,0.06)',
                    color:'#F7F8FC',
                    fontWeight:700, fontSize:15, cursor:'pointer'
                  }}>
                  Es mi primera vez
                </button>
                <button type="button" onClick={() => setMode('visitante')}
                  style={{
                    padding:'13px 6px',
                    borderRadius:8,
                    border: mode === 'visitante' ? '1px solid rgba(181,204,122,0.65)' : '1px solid rgba(255,255,255,0.12)',
                    background: mode === 'visitante' ? 'rgba(107,92,255,0.18)' : 'rgba(255,255,255,0.06)',
                    color:'#F7F8FC',
                    fontWeight:700, fontSize:13, cursor:'pointer'
                  }}>
                  Visitante
                </button>
                <button type="button" onClick={() => setMode('existente')}
                  style={{
                    padding:'15px 10px',
                    borderRadius:8,
                    border: mode === 'existente' ? '1px solid rgba(181,204,122,0.65)' : '1px solid rgba(255,255,255,0.12)',
                    background: mode === 'existente' ? 'rgba(107,92,255,0.18)' : 'rgba(255,255,255,0.06)',
                    color:'#F7F8FC',
                    fontWeight:700, fontSize:15, cursor:'pointer'
                  }}>
                  Ya estoy registrado/a
                </button>
              </div>
            </div>
            <div>
              <label style={s.label}>Nombre{(mode !== 'existente' || seleccionados.length === 0) ? ' *' : ''}</label>
              <input name="nombre" style={s.input} value={form.nombre}
                onChange={e => setForm(f=>({...f, nombre:e.target.value}))}
                placeholder="Juan" autoComplete="given-name" autoFocus/>
            </div>
            <div>
              <label style={s.label}>Apellido{(mode !== 'existente' || seleccionados.length === 0) ? ' *' : ''}</label>
              <input name="apellido" style={s.input} value={form.apellido}
                onChange={e => setForm(f=>({...f, apellido:e.target.value}))}
                placeholder="Pérez" autoComplete="family-name"/>
            </div>
            {mode === 'existente' && (
              <>
                <p style={{fontSize:13, color:'rgba(255,255,255,0.5)', margin:0}}>Escribí el apellido y tocá el nombre de cada familiar que vino. Después confirmá todo junto.</p>
                {seleccionados.length > 0 && (
                  <div style={{display:'flex', flexDirection:'column', gap:6}}>
                    <p style={{fontSize:13, fontWeight:700, color:'rgba(255,255,255,0.5)', margin:0}}>Seleccionados ({seleccionados.length}):</p>
                    {seleccionados.map(p => (
                      <div key={p.id} style={{display:'flex', alignItems:'center', gap:8, padding:'10px 14px', borderRadius:10, background:'rgba(22,163,74,0.15)', border:'1px solid rgba(22,163,74,0.35)'}}>
                        <span style={{color:'#86EFAC', fontSize:16, fontWeight:700, flex:1}}>✓ {p.nombre} {p.apellido}</span>
                        <button type="button" aria-label="Quitar selección" onClick={() => toggleSeleccion(p)}
                          style={{background:'none', border:'none', color:'rgba(255,255,255,0.6)', fontSize:20, cursor:'pointer', lineHeight:1, padding:2}}>×</button>
                      </div>
                    ))}
                  </div>
                )}
                {(buscandoSuger || sugerencias.length > 0) && (
                  <div style={{display:'flex', flexDirection:'column', gap:6}}>
                    {buscandoSuger && sugerencias.length === 0 && <p style={{fontSize:14, color:'rgba(255,255,255,0.5)', margin:0}}>Buscando…</p>}
                    {sugerencias.map(p => {
                      const sel = seleccionados.some(x => x.id === p.id)
                      return (
                        <button key={p.id} type="button" disabled={p.presente}
                          onClick={() => toggleSeleccion(p)}
                          style={{display:'flex', alignItems:'center', gap:10, width:'100%', textAlign:'left', padding:'14px 14px', borderRadius:10, background: sel ? 'rgba(107,92,255,0.18)' : 'rgba(255,255,255,0.055)', border:`1px solid ${sel ? 'rgba(181,204,122,0.6)' : 'rgba(255,255,255,0.105)'}`, color:'#F7F8FC', cursor: p.presente ? 'default' : 'pointer', fontSize:17, minHeight:54, opacity: p.presente ? .55 : 1}}>
                          <span style={{width:27, height:27, borderRadius:8, flexShrink:0, display:'inline-flex', alignItems:'center', justifyContent:'center', border:'1.5px solid rgba(255,255,255,0.4)', background: sel ? 'var(--primary-fill)' : 'transparent', color:'#fff', fontWeight:800, fontSize:15}}>{sel ? '✓' : ''}</span>
                          <span style={{flex:1, fontWeight:600}}>{p.nombre} {p.apellido}</span>
                          {p.presente
                            ? <span style={{fontSize:13, color:'#86EFAC', fontWeight:700}}>Ya registrado</span>
                            : <span style={{fontSize:13, color:'rgba(255,255,255,0.5)'}}>{String(p.estado || '').toLowerCase()}</span>}
                        </button>
                      )
                    })}
                  </div>
                )}
              </>
            )}
            {mode === 'nuevo' && (
              <>
                <div>
                  <label style={s.label}>Teléfono *</label>
                  <input name="telefono" style={s.input} value={form.telefono}
                    onChange={e => setForm(f=>({...f, telefono:e.target.value}))}
                    placeholder="11 1234-5678" type="tel" autoComplete="tel"/>
                </div>
                <div>
                  <label style={s.label}>Email (opcional, recomendado)</label>
                  <input name="email" style={s.input} value={form.email}
                    onChange={e => setForm(f=>({...f, email:e.target.value}))}
                    placeholder="vos@email.com" type="email" autoComplete="email"/>
                </div>
              </>
            )}
            {mode === 'visitante' && (
              <div>
                <label style={s.label}>Teléfono (opcional)</label>
                <input name="telefono" style={s.input} value={form.telefono}
                  onChange={e => setForm(f=>({...f, telefono:e.target.value}))}
                  placeholder="11 1234-5678" type="tel" autoComplete="tel"/>
              </div>
            )}
            <button type="submit" style={{...s.btn, opacity: step==='loading'?.6:1}} disabled={step==='loading'}>
              {step === 'loading' ? 'Registrando...' : mode === 'nuevo' ? 'Registrarme y confirmar asistencia OK' : mode === 'visitante' ? 'Registrarme como visitante' : seleccionados.length > 0 ? `Confirmar asistencia (${seleccionados.length})` : 'Confirmar asistencia OK'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

const LS_BASE = 'church_qr_base_url'

export default function CheckInAdmin() {
  const [cultos, setCultos]   = useState([])
  const [qrData, setQrData]   = useState(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied]   = useState(false)
  const [baseUrl, setBaseUrl] = useState(() => localStorage.getItem(LS_BASE) || '')
  const [editingBase, setEditingBase] = useState(false)
  const [urlPublica, setUrlPublica] = useState('')

  useEffect(() => {
    apiFetch('/cultos').then(c => setCultos(c||[])).catch(()=>{})
    apiFetch('/config').then(cfg => setUrlPublica(cfg?.url_publica || '')).catch(()=>{})
  }, [])

  function saveBase(val) {
    const v = val.trim().replace(/\/$/, '')
    setBaseUrl(v)
    if (v) localStorage.setItem(LS_BASE, v)
    else localStorage.removeItem(LS_BASE)
    setEditingBase(false)
    setQrData(null)
  }

  async function generarQR(cultoId) {
    setLoading(true); setQrData(null); setCopied(false)
    const qs = baseUrl ? `?baseUrl=${encodeURIComponent(baseUrl)}` : ''
    try { setQrData(await apiFetch(`/checkin/token/${cultoId}${qs}`)) }
    catch(e) { toast.error(e.message) }
    setLoading(false)
  }

  function copiar() {
    navigator.clipboard.writeText(qrData.url)
    setCopied(true)
    setTimeout(()=>setCopied(false), 2500)
  }

  function imprimir() {
    const w = window.open('', '_blank')
    const fechaFmt = qrData.culto?.fecha ? String(qrData.culto.fecha).slice(0, 10).split('-').reverse().join('/') : ''
    w.document.write(`<!DOCTYPE html><html><head><title>QR ${qrData.culto?.nombre}</title>
    <style>
      body { font-family:-apple-system,sans-serif; display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:100vh; margin:0; background:#fff; }
      h1 { font-size:30px; font-weight:800; margin:0 0 8px; color:#1E1B4B; font-family:'Geist',sans-serif; letter-spacing:-.5px; }
      p  { color:#64748B; margin:4px 0; font-size:15px; }
      img { margin:24px 0; border:2px solid #E2E8F0; border-radius:12px; padding:8px; }
      .url { font-size:12px; color:#94A3B8; word-break:break-all; max-width:460px; text-align:center; }
      @media print { button { display:none } }
    </style></head><body>
    <h1>${qrData.culto?.nombre}</h1>
    <p>${fechaFmt}</p>
    <p style="font-size:15px;color:#3E5A3F;font-weight:700">Escaneá para registrar tu asistencia</p>
    <img src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrData.url)}" alt="Código QR de check-in" width="300" height="300"/>
    <p class="url">${qrData.url}</p>
    <button onclick="window.print()" style="margin-top:20px;padding:12px 28px;background:#3E5A3F;color:white;border:none;border-radius:10px;font-size:15px;font-weight:700;cursor:pointer">Imprimir</button>
    </body></html>`)
    w.document.close()
    setTimeout(() => w.print(), 400)
  }

  const QR_SIZE = 220

  return (
    <div className="layout"><Menu />
      <main className="main">
        <div className="page-header">
          <div>
            <h1 className="page-title"><Icons.CheckIn /> Check-in QR</h1>
            <p style={{fontSize:14, color:'var(--text-2)', marginTop:3}}>
              Los miembros escanean el QR y se registran solos desde su celular
            </p>
          </div>
        </div>

        <QRScannerNativo style={{ marginBottom: 16 }} />

        {/* URL base para QR */}
        <div className="card" style={{marginBottom:16, padding:'12px 16px'}}>
          <div style={{display:'flex', alignItems:'center', gap:10, flexWrap:'wrap'}}>
            <span style={{fontSize:12, color:'var(--text-muted)', fontWeight:600, whiteSpace:'nowrap'}}>URL base QR:</span>
            {editingBase ? (
              <>
                <input
                  autoFocus
                  defaultValue={baseUrl}
                  placeholder="https://churchsystem.com.ar"
                  style={{flex:'1 1 260px', padding:'6px 10px', fontSize:13, borderRadius:6, border:'1px solid var(--border)', background:'var(--bg)', color:'var(--text)'}}
                  onKeyDown={e => { if (e.key === 'Enter') saveBase(e.target.value); if (e.key === 'Escape') setEditingBase(false) }}
                  onBlur={e => saveBase(e.target.value)}
                />
                <span style={{fontSize:11, color:'var(--text-muted)'}}>Enter para guardar</span>
              </>
            ) : (
              <>
                <code style={{fontSize:12, fontWeight:600, color: (baseUrl || urlPublica) ? 'var(--c-success)' : 'var(--text-2)', background:'var(--bg-2)', border:'1px solid var(--border)', padding:'4px 9px', borderRadius:6}}>
                  {baseUrl || urlPublica || 'auto-detectar'}
                </code>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditingBase(true)}>
                  {baseUrl ? 'Cambiar' : 'Configurar'}
                </button>
                {baseUrl && <button className="btn btn-ghost btn-sm" style={{color:'var(--c-danger)'}} onClick={() => saveBase('')}>×</button>}
              </>
            )}
          </div>
          {!baseUrl && !urlPublica && (
            <p style={{fontSize:12.5, fontWeight:600, color:'var(--c-warning)', marginTop:8}}>
              Sin URL configurada los QR usan la URL detectada automáticamente (puede ser efímera si usás Cloudflare Tunnel). Configurá <strong>https://churchsystem.com.ar</strong> para QR permanentes.
            </p>
          )}
        </div>

        <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:16, alignItems:'start'}}>

          {/* Lista de cultos */}
          <div className="card">
            <h3 style={{fontSize:13, fontWeight:700, textTransform:'uppercase', letterSpacing:.4, color:'var(--text-muted)', marginBottom:14}}>
              Seleccioná un culto
            </h3>
            {cultos.length === 0
              ? <div className="empty"><div className="empty-icon"><Icons.CheckIn size={28} color="var(--primary)" /></div><p>Sin cultos.<br/>Creá uno en Asistencia.</p></div>
              : cultos.map(c => {
                const esSel = qrData?.culto?.id === c.id
                const fechaFmt = c.fecha ? String(c.fecha).slice(0, 10).split('-').reverse().join('/') : ''
                return (
                <div key={c.id} onClick={() => !loading && generarQR(c.id)} role="button" tabIndex={0} onKeyDown={e => { if (e.target === e.currentTarget && !loading && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); generarQR(c.id) } }}
                  style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:10, padding:'10px 10px', margin:'0 -10px', borderRadius:'var(--r)', cursor:'pointer', border:`1px solid ${esSel ? 'var(--primary)' : 'transparent'}`, background: esSel ? 'var(--primary-soft)' : 'transparent', borderBottom:`1px solid ${esSel ? 'var(--primary)' : 'var(--border)'}`, transition:'background .15s'}}>
                  {/* shortcut: fila con botón interno; role=button + teclado, migrar a <button> si se quita el botón interno */}
                  <div style={{minWidth:0}}>
                    <div style={{fontWeight:700, fontSize:14}}>{c.nombre}</div>
                    <div style={{fontSize:12, color:'var(--text-2)'}}>{fechaFmt} · {c.presentes||0} presentes</div>
                  </div>
                  <button type="button" className="btn btn-primary btn-sm" style={{flexShrink:0}}
                    data-tip="Generar código QR para este culto"
                    onClick={e => { e.stopPropagation(); generarQR(c.id) }}
                    disabled={loading}>
                    {loading && esSel ? '…' : 'Generar QR'}
                  </button>
                </div>
                )
              })
            }
          </div>

          {/* QR generado */}
          {qrData ? (
            <div className="card" style={{textAlign:'center'}}>
              <h3 style={{fontSize:17, fontWeight:800, marginBottom:4, fontFamily:'var(--font-title)'}}>{qrData.culto?.nombre}</h3>
              <p style={{fontSize:13, color:'var(--text-2)', marginBottom:20}}>{qrData.culto?.fecha}</p>

              {/* QR image */}
              <div style={{
                display:'inline-block', background:'var(--surface)', padding:12,
                borderRadius:12, border:'1px solid var(--border)',
                boxShadow:'var(--shadow-md)', marginBottom:16
              }}>
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=${QR_SIZE}x${QR_SIZE}&data=${encodeURIComponent(qrData.url)}&bgcolor=ffffff&color=0F172A&margin=2`}
                  alt="QR Check-in"
                  width={QR_SIZE} height={QR_SIZE}
                  style={{display:'block', borderRadius:4}}
                />
              </div>

              {/* Info de red */}
              {(() => {
                const isTempTunnel = qrData.url?.includes('trycloudflare.com')
                const bg    = qrData.isPublic && !isTempTunnel ? 'rgba(22,163,74,0.08)' : 'var(--c-warning-bg)'
                const bdr   = qrData.isPublic && !isTempTunnel ? 'rgba(22,163,74,0.2)' : 'rgba(217,119,6,0.25)'
                const color = qrData.isPublic && !isTempTunnel ? 'var(--c-success)' : 'var(--c-warning)'
                const label = !qrData.isPublic
                  ? 'Solo WiFi local'
                  : isTempTunnel
                  ? 'URL temporal (Cloudflare)'
                  : 'Acceso público'
                const msg = !qrData.isPublic
                  ? 'Solo funciona en la misma red WiFi. Para acceso público configurá FRONTEND_URL en Render.'
                  : isTempTunnel
                  ? 'Este link expira cuando se cierra el túnel. Regenerá el QR después de cada reinicio, o usá la URL de producción (churchsystem.com.ar).'
                  : 'OK Funciona desde cualquier red y datos móviles'
                return (
                  <div style={{margin:'0 0 16px',padding:'10px 14px',background:bg,borderRadius:'var(--r)',border:`1px solid ${bdr}`,textAlign:'left'}}>
                    <p style={{fontSize:11,fontWeight:700,color,textTransform:'uppercase',letterSpacing:.4,marginBottom:4}}>{label}</p>
                    <p style={{fontSize:12,color:'var(--text-2)',wordBreak:'break-all',fontFamily:'monospace',marginBottom:4}}>{qrData.url}</p>
                    <p style={{fontSize:11,color}}>{msg}</p>
                  </div>
                )
              })()}

              {/* Botones */}
              <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(120px,1fr))', gap:8}}>
                <button className="btn btn-primary btn-sm" onClick={copiar}
                  data-tip="Copiar link para compartir por WhatsApp">
                  {copied ? '¡Copiado!' : 'Copiar link'}
                </button>
                <button className="btn btn-ghost btn-sm" onClick={imprimir}
                  data-tip="Imprimir el QR en papel para el culto">
                   Imprimir
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => window.open(qrData.url, '_blank')}
                  data-tip="Probar el QR en esta misma computadora">
                   Probar
                </button>
              </div>

              <p style={{fontSize:11, color:'var(--text-muted)', marginTop:14, lineHeight:1.6}}>
                Los miembros escanean el QR con la cámara del celular.<br/>
                Los nuevos dejan teléfono; los ya registrados solo confirman con nombre y apellido.
              </p>
            </div>
          ) : (
            <div className="card" style={{display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'44px 24px', textAlign:'center'}}>
              <div style={{width:68, height:68, borderRadius:'50%', background:'var(--primary-soft)', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:16}}>
                <Icons.QrCode size={32} color="var(--primary)" />
              </div>
              <p style={{fontSize:15, fontWeight:600, color:'var(--text-2)', margin:'0 0 6px'}}>Seleccioná un culto para generar el QR</p>
              <p style={{fontSize:13, color:'var(--text-muted)', margin:0}}>Tocá «Generar QR» en un culto de la lista y el código aparece acá.</p>
            </div>
          )}
        </div>

        {/* Instrucciones */}
        <div className="card" style={{marginTop:16}}>
          <h3 style={{fontSize:13, fontWeight:700, marginBottom:14, textTransform:'uppercase', letterSpacing:.4, color:'var(--text-muted)'}}>
            ¿Cómo funciona?
          </h3>
          <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:12}}>
            {[
              ['1', 'Creá el culto', 'En la sección Asistencia'],
              ['2', 'Generá el QR', 'Aparece aquí en pantalla'],
              ['3', 'Mostralo en la entrada', 'Imprimilo o proyectalo'],
              ['4', 'Los miembros escanean', 'Con la app nativa o la cámara del celular'],
            ].map(([num, title, desc]) => (
              <div key={num} style={{textAlign:'center', padding:'16px 10px', background:'var(--bg)', borderRadius:'var(--r)', border:'1px solid var(--border)'}}>
                <div style={{width:34, height:34, margin:'0 auto 8px', borderRadius:'50%', background:'var(--primary-soft)', color:'var(--primary)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:15, fontWeight:800}}>{num}</div>
                <div style={{fontSize:14, fontWeight:700, marginBottom:3}}>{title}</div>
                <div style={{fontSize:12, color:'var(--text-2)'}}>{desc}</div>
              </div>
            ))}
          </div>
        </div>

      </main>

    </div>
  )
}

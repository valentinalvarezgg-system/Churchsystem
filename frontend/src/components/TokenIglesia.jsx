import { useId, useState, useEffect } from 'react'
import { apiFetch, getUser } from '../services/api.js'
import { toast } from './Toast.jsx'
import Icons from './Icons.jsx'

// Brand glyphs (simple-icons paths) in their official colors; mail/SMS use
// the app's lucide icons so the row stays visually consistent.
function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="#25D366" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
    </svg>
  )
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="#229ED9" aria-hidden="true">
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
    </svg>
  )
}

export function TokenIglesiaAdmin() {
  const user = getUser()
  const isAdmin = user?.rol === 'PASTOR_GENERAL'
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [copiado, setCopiado] = useState(false)
  const [confirm, setConfirm] = useState(false)

  useEffect(() => {
    apiFetch('/iglesia/token').then(setData).catch(e => toast.error(e.message)).finally(() => setLoading(false))
  }, [])

  async function regenerar() {
    if (!confirm) { setConfirm(true); return }
    setLoading(true)
    try { const r = await apiFetch('/iglesia/token/regenerar',{method:'POST'}); setData(d=>({...d,token:r.token})); toast.info('Token regenerado.'); setConfirm(false) }
    catch(e) { toast.error(e.message) }
    setLoading(false)
  }
  function copiar() { navigator.clipboard.writeText(data?.token||''); setCopiado(true); toast.success('Token copiado'); setTimeout(()=>setCopiado(false),2500) }

  // Invite channels: each opens the native share/app with the token message
  // prefilled (wa.me / t.me share intents, mailto and sms schemes).
  const inviteUrl = 'https://churchsystem.com.ar/app/registro'
  const inviteMsg = data?.token
    ? `Hola, te invito a unirte a nuestro equipo en Church System. Registrate en ${inviteUrl} y pegá este código: ${data.token}`
    : ''
  const enc = encodeURIComponent(inviteMsg)
  const inviteChannels = data?.token ? [
    { label: 'WhatsApp', href: `https://wa.me/?text=${enc}`, icon: <WhatsAppIcon /> },
    { label: 'Telegram', href: `https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${enc}`, icon: <TelegramIcon /> },
    { label: 'Email', href: `mailto:?subject=${encodeURIComponent('Invitación a Church System')}&body=${enc}`, icon: <Icons.Mail size={17} /> },
    { label: 'Mensajes', href: `sms:?&body=${enc}`, icon: <Icons.Messages size={17} /> },
  ] : []

  if (!isAdmin) return null
  return (
    <div style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:16,padding:24,marginBottom:24}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:16}}>
        <div><h3 style={{fontSize:15,fontWeight:700,margin:0}}>Token de la iglesia</h3>
        <p style={{fontSize:13,color:'var(--text-muted)',margin:'4px 0 0'}}>Compartí este código con tu equipo para que se unan.</p></div>
        {data?.miembros!==undefined&&<span style={{fontSize:12,fontWeight:600,padding:'4px 10px',borderRadius:20,background:'var(--primary-soft)',color:'var(--primary)'}}>{data.miembros} {data.miembros === 1 ? 'miembro' : 'miembros'}</span>}
      </div>
      {loading?<div className="skeleton" style={{height:56,borderRadius:12}}/>:
      <div style={{display:'flex',alignItems:'center',gap:12,background:'var(--bg)',border:'2px solid var(--primary)',borderRadius:12,padding:'12px 16px',fontFamily:'monospace',fontSize:22,fontWeight:800,letterSpacing:4,color:'var(--primary)'}}>
        <span style={{flex:1}}>{data?.token||'—'}</span>
        <button onClick={copiar} className="btn btn-primary btn-sm" style={{fontFamily:'inherit',letterSpacing:0,fontSize:13}}>{copiado?'OK Copiado':'Copiar'}</button>
      </div>}
      <div style={{marginTop:12,display:'flex',justifyContent:'flex-end',gap:8}}>
        <button onClick={regenerar} className="btn btn-ghost btn-sm" style={{fontSize:12,color:confirm?'var(--c-danger)':'var(--text-muted)'}}>{confirm?'Confirmar regenerar':'Regenerar token'}</button>
        {confirm&&<button onClick={()=>setConfirm(false)} className="btn btn-ghost btn-sm" style={{fontSize:12}}>Cancelar</button>}
      </div>
      {inviteChannels.length>0 && (
        <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:14}}>
          <span style={{fontSize:12,fontWeight:700,color:'var(--text-muted)'}}>Invitar con:</span>
          {inviteChannels.map(c=>(
            <a key={c.label} href={c.href} target="_blank" rel="noopener noreferrer"
              aria-label={`Invitar por ${c.label}`} title={c.label}
              style={{width:40,height:40,minWidth:40,borderRadius:'50%',border:'1px solid var(--border)',display:'grid',placeItems:'center',background:'transparent',color:'var(--primary)',transition:'background .2s,border-color .2s'}}
              onMouseEnter={e=>{e.currentTarget.style.background='var(--primary-soft)';e.currentTarget.style.borderColor='var(--primary)'}}
              onMouseLeave={e=>{e.currentTarget.style.background='transparent';e.currentTarget.style.borderColor='var(--border)'}}>
              {c.icon}
            </a>
          ))}
        </div>
      )}
      <p style={{fontSize:12,color:'var(--text-muted)',marginTop:12}}>Al regenerar, el token anterior deja de funcionar. Miembros ya unidos no se afectan.</p>
    </div>
  )
}

export function TokenIglesiaInput({ onSuccess, label='Código de iglesia' }) {
  const inputId = useId()
  const [token, setToken] = useState('')
  const [estado, setEstado] = useState(null)
  const [iglesia, setIglesia] = useState(null)
  const [loading, setLoading] = useState(false)

  async function validar(val) {
    const t = val.trim().toUpperCase(); setToken(t)
    const formatoValido = /^IGL-(?:[A-Z0-9]{4}-[A-Z0-9]{4}|[A-F0-9]{10})$/.test(t)
    if (!formatoValido) {
      setEstado(t.length >= 13 ? 'formato' : null)
      setIglesia(null)
      return
    }
    setEstado('validando')
    try { const r = await apiFetch('/iglesia/validar-token',{method:'POST',body:JSON.stringify({token:t})}); if(r.valido){setEstado('valido');setIglesia(r.iglesia)}else{setEstado('error');setIglesia(null)} }
    catch { setEstado('error'); setIglesia(null) }
  }
  async function unirse() {
    setLoading(true)
    try { const r = await apiFetch('/iglesia/unirse',{method:'POST',body:JSON.stringify({token})}); toast.success(r.mensaje); if(onSuccess) onSuccess(r) }
    catch(e) { toast.error(e.message) }
    setLoading(false)
  }
  const bc = {null:'var(--border)',validando:'var(--primary)',valido:'var(--c-success)',formato:'var(--c-danger)',error:'var(--c-danger)'}[estado]
  return (
    <div>
      <label htmlFor={inputId} style={{display:'block',fontSize:13,fontWeight:600,marginBottom:8,color:'var(--text-2)'}}>{label}</label>
      <div style={{display:'flex',gap:8}}>
        <input id={inputId} type="text" value={token} onChange={e=>validar(e.target.value)} placeholder="IGL-XXXX-XXXX" maxLength={14}
          aria-describedby={`${inputId}-help ${inputId}-status`}
          style={{flex:1,padding:'12px 14px',fontFamily:'monospace',fontSize:16,fontWeight:700,letterSpacing:3,textTransform:'uppercase',border:`2px solid ${bc}`,borderRadius:12,background:'var(--bg)',color:'var(--text)',outline:'none'}}/>
        {estado==='valido'&&<button onClick={unirse} disabled={loading} className="btn btn-primary" style={{whiteSpace:'nowrap'}}>{loading?'Uniéndose...':'Unirse'}</button>}
      </div>
      <p id={`${inputId}-help`} style={{fontSize:12,color:'var(--text-muted)',margin:'6px 0 0'}}>
        Formato: IGL-XXXX-XXXX. Pegá el código completo que te compartió el pastor.
      </p>
      <div id={`${inputId}-status`} aria-live="polite">
        {estado==='validando'&&<p style={{fontSize:12,color:'var(--primary)',marginTop:6}}>Verificando código...</p>}
        {estado==='valido'&&iglesia&&<p style={{fontSize:12,color:'var(--c-success)',marginTop:6,fontWeight:600}}>Iglesia encontrada: {iglesia}</p>}
        {estado==='formato'&&<p style={{fontSize:12,color:'var(--c-danger)',marginTop:6}}>Revisá el formato completo: IGL-XXXX-XXXX.</p>}
        {estado==='error'&&<p style={{fontSize:12,color:'var(--c-danger)',marginTop:6}}>No encontramos una iglesia con ese código. Revisá que esté completo o pedile al pastor un token vigente.</p>}
      </div>
    </div>
  )
}

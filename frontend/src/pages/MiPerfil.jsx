import { useEffect, useRef, useState } from 'react'
import Icons from '../components/Icons.jsx'
import { useNavigate } from 'react-router-dom'
import Menu from '../components/Menu.jsx'
import { apiFetch } from '../services/api.js'
import { ConfirmModal } from '../components/Modal.jsx'
import { toast } from '../components/Toast.jsx'

const ROL_LABELS = {
  PASTOR_GENERAL: 'Pastor General',
  PASTOR_CULTO: 'Pastor de Culto',
  CONSOLIDACION: 'Consolidación',
  STAFF: 'Staff',
  LIDER: 'Líder',
}

const PLAN_LABELS = {
  FREE: 'Free', STARTER: 'Starter', PRO: 'Pro', MAX: 'Max',
  CHURCH_100: 'Church 100', CHURCH_500: 'Church 500', CHURCH_1000: 'Church 1000+',
}

function fileToAvatarJpeg(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) return reject(new Error('Seleccioná una imagen'))
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const SIZE = 400
      const side = Math.min(img.naturalWidth, img.naturalHeight)
      if (!side) { URL.revokeObjectURL(objectUrl); return reject(new Error('Imagen inválida')) }
      const canvas = document.createElement('canvas')
      canvas.width = SIZE
      canvas.height = SIZE
      canvas.getContext('2d').drawImage(
        img,
        (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side,
        0, 0, SIZE, SIZE
      )
      URL.revokeObjectURL(objectUrl)
      resolve(canvas.toDataURL('image/jpeg', 0.9))
    }
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('No se pudo leer la imagen')) }
    img.src = objectUrl
  })
}

export default function MiPerfil() {
  const navigate = useNavigate()
  const fotoInputRef = useRef(null)
  const [perfil, setPerfil]   = useState(null)
  const [subiendoFoto, setSubiendoFoto] = useState(false)
  const [form, setForm]       = useState({nombre:'',passwordActual:'',passwordNuevo:'',passwordConf:'',codigo:''})
  const [msg, setMsg]         = useState(null)
  const [tab, setTab]         = useState('datos')
  const [backupInfo, setBackupInfo] = useState(null)
  const [suscripcion, setSuscripcion] = useState(null)
  const [ultimoPago, setUltimoPago] = useState(null)
  const [awaitingCode, setAwaitingCode] = useState(false)
  const [deleteModal, setDeleteModal] = useState(false)
  const [deletePass, setDeletePass]   = useState('')
  const [deleting, setDeleting]       = useState(false)

  useEffect(()=>{
    apiFetch('/mi-perfil').then(p=>{ setPerfil(p); setForm(f=>({...f,nombre:p.nombre||''})) }).catch(()=>{})
    apiFetch('/backup/info').then(b=>setBackupInfo(b)).catch(()=>{})
    apiFetch('/subscriptions/billing-estado').then(setSuscripcion).catch(()=>{})
    apiFetch('/subscriptions/historial').then(h=>setUltimoPago(h?.historial?.[0] || null)).catch(()=>{})
  },[])

  async function handleFotoChange(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setSubiendoFoto(true)
    try {
      const base64 = await fileToAvatarJpeg(file)
      const r = await apiFetch('/mi-perfil/foto', { method: 'POST', body: JSON.stringify({ base64 }) })
      setPerfil(p => ({ ...p, fotoUrl: r.fotoUrl }))
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      localStorage.setItem('user', JSON.stringify({ ...user, fotoUrl: r.fotoUrl }))
      toast.success('Foto de perfil actualizada')
    } catch (err) {
      toast.error(err.message || 'No se pudo actualizar la foto')
    } finally {
      setSubiendoFoto(false)
    }
  }

  async function handleSave(e) {
    e.preventDefault(); setMsg(null)
    if (form.passwordNuevo && form.passwordNuevo!==form.passwordConf) return setMsg({type:'error',text:'Las contraseñas no coinciden'})
    try {
      const result = await apiFetch('/mi-perfil',{method:'PUT',body:JSON.stringify({
        nombre:form.nombre,
        passwordActual:form.passwordActual||undefined,
        passwordNuevo:form.passwordNuevo||undefined,
        codigo:form.codigo||undefined,
      })})
      if (result.requiresCode) {
        setAwaitingCode(true)
        setMsg({type:'success',text:'Te enviamos un código de 6 dígitos para confirmar el cambio.'})
        return
      }
      setMsg({type:'success',text:'Perfil actualizado'})
      setAwaitingCode(false)
      setForm(f=>({...f,passwordActual:'',passwordNuevo:'',passwordConf:'',codigo:''}))
      const user = JSON.parse(localStorage.getItem('user')||'{}')
      localStorage.setItem('user', JSON.stringify({...user,nombre:form.nombre}))
    } catch(err) { setMsg({type:'error',text:err.message}) }
  }

  if (!perfil) return <div className="layout"><Menu /><main className="main"><div className="empty"><p>Cargando...</p></div></main></div>

  const planActual = suscripcion ? (PLAN_LABELS[suscripcion.planPago || suscripcion.efectivePlan] || suscripcion.planPago || suscripcion.efectivePlan || '—') : '—'
  const estadoSusTxt = !suscripcion ? '' : suscripcion.suscActiva
    ? `Activa · vence ${suscripcion.suscVence || ''}`
    : suscripcion.enGracia ? 'En período de gracia'
    : suscripcion.enTrial ? `Trial · ${suscripcion.diasTrial} días restantes`
    : 'Sin suscripción activa'

  return (
    <div className="layout">
      <Menu />
      <main className="main">
        <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:20}}>
          <button className="btn btn-ghost btn-sm" onClick={()=>navigate(-1)}>← Volver</button>
          <h1 className="page-title" style={{margin:0}}>Mi perfil</h1>
        </div>
        <div className="miperfil-grid">
          <div style={{display:'flex',flexDirection:'column',gap:12}}>
            <div className="card" style={{textAlign:'center'}}>
              <input ref={fotoInputRef} type="file" accept="image/*" onChange={handleFotoChange} style={{display:'none'}} />
              <button
                type="button"
                className="perfil-avatar-btn"
                onClick={()=>fotoInputRef.current?.click()}
                disabled={subiendoFoto}
                aria-label="Cambiar foto de perfil"
                title="Cambiar foto de perfil"
              >
                {perfil.fotoUrl
                  ? <img src={perfil.fotoUrl} alt="" className="perfil-avatar-img" width={72} height={72} />
                  : <span>{(perfil.nombre||perfil.email).slice(0,1).toUpperCase()}</span>}
                <span className="perfil-avatar-overlay" aria-hidden="true">
                  {subiendoFoto ? <span className="perfil-avatar-spinner" /> : <Icons.Edit size={20} />}
                </span>
              </button>
              <h2 style={{fontSize:16,fontWeight:700,margin:'0 0 4px'}}>{perfil.nombre||'Sin nombre'}</h2>
              <p style={{fontSize:12,color:'var(--text-muted)',margin:'0 0 8px'}}>{perfil.email}</p>
              <span className={`rol-badge rol-${perfil.rol}`}>{ROL_LABELS[perfil.rol] || perfil.rol}</span>
            </div>
            {perfil.rol==='PASTOR_GENERAL'&&suscripcion&&(
              <div className="card">
                <h3 style={{fontSize:12,fontWeight:600,marginBottom:10,textTransform:'uppercase',letterSpacing:.4,color:'var(--text-muted)'}}>Suscripción</h3>
                <div style={{display:'flex',gap:12,alignItems:'center',padding:'10px 0',borderBottom:'1px solid var(--border)'}}>
                  <span style={{display:'inline-flex',alignItems:'center',justifyContent:'center',width:38,height:38,borderRadius:10,background:'var(--primary-soft)',flexShrink:0}}><Icons.Premium size={18} color="var(--primary)" /></span>
                  <div>
                    <div style={{fontSize:20,fontWeight:800,color:'var(--primary)',lineHeight:1.1}}>{planActual}</div>
                    <div style={{fontSize:11,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:.3}}>{estadoSusTxt}</div>
                  </div>
                </div>
                {ultimoPago && (
                  <p style={{fontSize:12,color:'var(--text-muted)',margin:'10px 0 0'}}>
                    Último pago: {ultimoPago.fecha ? String(ultimoPago.fecha).slice(0,10) : ''}{ultimoPago.metodo ? ` · ${ultimoPago.metodo}` : ''}
                  </p>
                )}
                <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:12}}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={()=>navigate('/configuracion?sec=suscripcion')}>Cambiar plan</button>
                  {ultimoPago && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={()=>navigate('/comprobante')}>Ver comprobante</button>
                  )}
                </div>
              </div>
            )}
            <div className="card">
              <h3 style={{fontSize:12,fontWeight:600,marginBottom:10,textTransform:'uppercase',letterSpacing:.4,color:'var(--text-muted)'}}>Mi actividad</h3>
              {[[Icons.Users,perfil.stats?.totalPersonas,'Personas a cargo'],[Icons.History,perfil.stats?.totalSeguimientos,'Seguimientos'],[Icons.Mail,perfil.stats?.totalMensajes,'Mensajes']].map(([Icon,v,l])=>(
                <div key={l} style={{display:'flex',gap:12,alignItems:'center',padding:'10px 0',borderBottom:'1px solid var(--border)'}}>
                  <span style={{display:'inline-flex',alignItems:'center',justifyContent:'center',width:38,height:38,borderRadius:10,background:'var(--primary-soft)',flexShrink:0}}><Icon size={18} color="var(--primary)" /></span>
                  <div><div style={{fontSize:20,fontWeight:800,color:'var(--primary)',lineHeight:1.1}}>{v||0}</div><div style={{fontSize:11,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:.3}}>{l}</div></div>
                </div>
              ))}
            </div>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div className="card">
            <div style={{display:'flex',gap:4,marginBottom:20}}>
              {[['datos','Mis datos'],['password','Contraseña']].map(([k,l])=>(
                <button key={k} onClick={()=>{setTab(k);setMsg(null)}} style={{padding:'8px 16px',borderRadius:8,border:'none',cursor:'pointer',fontSize:13,fontWeight:tab===k?600:400,background:tab===k?'var(--primary-fill)':'transparent',color:tab===k?'#fff':'var(--text-muted)'}}>{l}</button>
              ))}
            </div>
            {msg&&<div className={`alert alert-${msg.type}`} style={{marginBottom:16}}>{msg.text}</div>}
            <form onSubmit={handleSave}>
              {tab==='datos'&&(
                <div className="form-grid">
                  <div className="form-group full"><label>Nombre</label><input name="nombre" className="form-input" value={form.nombre} onChange={e=>setForm(f=>({...f,nombre:e.target.value}))}/></div>
                  <div className="form-group full"><label>Email</label><input name="email" className="form-input" value={perfil.email} disabled style={{opacity:.6}}/></div>
                  <div className="form-group full"><label>Rol</label><input name="rol" className="form-input" value={ROL_LABELS[perfil.rol] || perfil.rol} disabled style={{opacity:.6}}/></div>
                </div>
              )}
              {tab==='password'&&(
                <div className="form-grid">
                  <div className="form-group full"><label>Contraseña actual *</label><input name="passwordActual" className="form-input" type="password" value={form.passwordActual} onChange={e=>setForm(f=>({...f,passwordActual:e.target.value}))} required/></div>
                  <div className="form-group"><label>Nueva *</label><input name="passwordNuevo" className="form-input" type="password" value={form.passwordNuevo} onChange={e=>setForm(f=>({...f,passwordNuevo:e.target.value}))} required minLength={6}/></div>
                  <div className="form-group"><label>Confirmar *</label><input name="passwordConf" className="form-input" type="password" value={form.passwordConf} onChange={e=>setForm(f=>({...f,passwordConf:e.target.value}))} required/></div>
                  {awaitingCode&&(
                    <div className="form-group full">
                      <label>Código de 6 dígitos *</label>
                      <input name="codigo" className="form-input" inputMode="numeric" maxLength={6} value={form.codigo} onChange={e=>setForm(f=>({...f,codigo:e.target.value.replace(/\D/g,'').slice(0,6)}))} required/>
                    </div>
                  )}
                </div>
              )}
              <div style={{marginTop:16}}><button type="submit" className="btn btn-primary" data-tip="Guardar la configuración">Guardar cambios</button></div>
            </form>
          </div>

          {perfil.rol==='PASTOR_GENERAL'&&backupInfo&&(
            <div className="card">
              <h3 style={{fontSize:12,fontWeight:600,marginBottom:10,textTransform:'uppercase',letterSpacing:.4,color:'var(--text-muted)'}}> Backup</h3>
              <p style={{fontSize:12,color:'var(--text-muted)',marginBottom:4}}>Motor: <strong>PostgreSQL</strong></p>
              <div style={{fontSize:11,color:'var(--text-muted)',marginBottom:12}}>
                {Object.entries(backupInfo.totales||{}).map(([k,v])=>(
                  <div key={k} style={{display:'flex',justifyContent:'space-between',padding:'2px 0'}}><span>{k}</span><strong>{v}</strong></div>
                ))}
              </div>
              <p style={{fontSize:11,color:'var(--text-muted)',textAlign:'center',margin:0,lineHeight:1.5}}>Respaldos vía <strong>Neon</strong> · <code>pg_dump</code></p>
            </div>
          )}

          {/* Zona de peligro — requerido por Apple App Store guideline 5.1.1 */}
          <div className="card" style={{border:'1px solid var(--c-danger,#DC2626)',borderRadius:'var(--r)'}}>
            <div style={{padding:'14px 18px',borderBottom:'1px solid var(--c-danger,#DC2626)'}}>
              <span style={{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:.4,color:'var(--c-danger,#DC2626)'}}>Zona de peligro</span>
            </div>
            <div style={{padding:'16px 18px',display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
              <div>
                <div style={{fontSize:14,fontWeight:600,color:'var(--text)'}}>Eliminar cuenta</div>
                <div style={{fontSize:12,color:'var(--text-muted)',marginTop:2}}>Esta acción es permanente. Tus datos se eliminarán en 30 días.</div>
              </div>
              <button className="btn btn-sm" style={{flexShrink:0,color:'var(--c-danger,#DC2626)',border:'1px solid var(--c-danger,#DC2626)',background:'transparent'}} onClick={()=>setDeleteModal(true)}>
                Eliminar mi cuenta
              </button>
            </div>
          </div>
          </div>
        </div>
      </main>

      <ConfirmModal
        open={deleteModal}
        onClose={()=>{setDeleteModal(false);setDeletePass('')}}
        onConfirm={async()=>{
          if (!deletePass) return
          setDeleting(true)
          try {
            await apiFetch('/mi-perfil/cuenta',{method:'DELETE',body:JSON.stringify({password:deletePass})})
            localStorage.clear()
            window.location.href='/login'
          } catch(e) { toast.error(e.message) }
          setDeleting(false)
        }}
        title="Eliminar cuenta permanentemente"
        message=""
        confirmLabel={deleting?'Eliminando…':'Eliminar cuenta'}
        cancelLabel="Cancelar"
        danger
        loading={deleting}
      >
        <p style={{fontSize:14,color:'var(--text-2)',marginBottom:12,lineHeight:1.5}}>
          Esta acción <strong>no se puede deshacer</strong>. Tus datos, historial y configuración serán eliminados.
        </p>
        <label style={{fontSize:13,color:'var(--text-muted)',display:'block',marginBottom:6}}>Ingresá tu contraseña para confirmar:</label>
        <input
          className="form-input"
          type="password"
          placeholder="Tu contraseña actual"
          value={deletePass}
          onChange={e=>setDeletePass(e.target.value)}
          autoComplete="current-password"
        />
      </ConfirmModal>
    </div>
  )
}

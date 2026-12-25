import { useEffect, useRef, useState } from 'react'
import Icons from '../components/Icons.jsx'
import { useNavigate } from 'react-router-dom'
import Menu from '../components/Menu.jsx'
import { apiFetch } from '../services/api.js'
import { ConfirmModal } from '../components/Modal.jsx'
import { toast } from '../components/Toast.jsx'
import { makeI18n } from '../lib/i18n.js'

const MP_I18N = {
  es: {
    title:'Mi perfil', back:'← Volver', loading:'Cargando...',
    subscription:'Suscripción', lastPayment:'Último pago', changePlan:'Cambiar plan', viewReceipt:'Ver comprobante',
    role:'Rol', plan:'Suscripción', activity:'Mi actividad',
    people:'Personas a cargo', followups:'Seguimientos', messages:'Mensajes',
    data:'Mis datos', password:'Contraseña', save:'Guardar cambios', cancel:'Cancelar',
    name:'Nombre', email:'Email', currentPass:'Contraseña actual *', newPass:'Nueva *', confirmPass:'Confirmar *',
    code6:'Código de 6 dígitos *', backup:'Backup', motor:'Motor: PostgreSQL',
    backupVia:'Respaldos vía Neon · pg_dump', dangerZone:'Zona de peligro',
    passNoMatch:'Las contraseñas no coinciden', codeSent:'Te enviamos un código de 6 dígitos para confirmar el cambio.', profileUpdated:'Perfil actualizado',
    delAccount:'Eliminar cuenta', delPermanent:'Esta acción es permanente. Tus datos se eliminarán en 30 días.',
    delBtn:'Eliminar mi cuenta', delConfirm:'Eliminar cuenta permanentemente', delMsg:'Esta acción no se puede deshacer. Tus datos, historial y configuración serán eliminados.',
    delPassLabel:'Ingresá tu contraseña para confirmar:', delPassPh:'Tu contraseña actual',
    delConfirmLabel:'Eliminar cuenta', delCancel:'Cancelar', delDeleting:'Eliminando…',
    activated:'Acceso activado. ', canPortal:' puede ingresar en ', portalActivated:'Portal del Miembro',
    portalSub:'Activá el acceso para que ', portalView:' pueda ver su perfil, asistencia y eventos.',
    portalActivate:'Activar acceso', portalTitle:'Activar acceso: ', portalForm:'Configurá el email y contraseña con los que ',
    portalIn:' va a ingresar al portal en ', portalEmail:'Email de acceso', portalPass:'Contraseña inicial',
    portalConfirm:'Confirmar contraseña', portalActivating:'Activando...', portalActivateBtn:'Activar acceso',
    portalOther:'← Usar otro email',
  },
  pt: {
    title:'Meu perfil', back:'← Voltar', loading:'Carregando...',
    subscription:'Assinatura', lastPayment:'Último pagamento', changePlan:'Mudar plano', viewReceipt:'Ver comprovante',
    role:'Função', plan:'Assinatura', activity:'Minha atividade',
    people:'Pessoas a cargo', followups:'Acompanhamentos', messages:'Mensagens',
    data:'Meus dados', password:'Senha', save:'Salvar alterações', cancel:'Cancelar',
    name:'Nome', email:'Email', currentPass:'Senha atual *', newPass:'Nova *', confirmPass:'Confirmar *',
    code6:'Código de 6 dígitos *', backup:'Backup', motor:'Motor: PostgreSQL',
    backupVia:'Backups via Neon · pg_dump', dangerZone:'Zona de perigo',
    passNoMatch:'As senhas não coincidem', codeSent:'Enviamos um código de 6 dígitos para confirmar a alteração.', profileUpdated:'Perfil atualizado',
    delAccount:'Excluir conta', delPermanent:'Esta ação é permanente. Seus dados serão excluídos em 30 dias.',
    delBtn:'Excluir minha conta', delConfirm:'Excluir conta permanentemente', delMsg:'Esta ação não pode ser desfeita. Seus dados, histórico e configuração serão excluídos.',
    delPassLabel:'Insira sua senha para confirmar:', delPassPh:'Sua senha atual',
    delConfirmLabel:'Excluir conta', delCancel:'Cancelar', delDeleting:'Excluindo…',
    activated:'Acesso ativado. ', canPortal:' pode acessar em ', portalActivated:'Portal do Membro',
    portalSub:'Ative o acesso para que ', portalView:' possa ver seu perfil, presença e eventos.',
    portalActivate:'Ativar acesso', portalTitle:'Ativar acesso: ', portalForm:'Configure o email e senha com que ',
    portalIn:' vai acessar o portal em ', portalEmail:'Email de acesso', portalPass:'Senha inicial',
    portalConfirm:'Confirmar senha', portalActivating:'Ativando...', portalActivateBtn:'Ativar acesso',
    portalOther:'← Usar outro email',
  },
  en: {
    title:'My profile', back:'← Back', loading:'Loading...',
    subscription:'Subscription', lastPayment:'Last payment', changePlan:'Change plan', viewReceipt:'View receipt',
    role:'Role', plan:'Subscription', activity:'My activity',
    people:'People in charge', followups:'Follow-ups', messages:'Messages',
    data:'My data', password:'Password', save:'Save changes', cancel:'Cancel',
    name:'Name', email:'Email', currentPass:'Current password *', newPass:'New *', confirmPass:'Confirm *',
    code6:'6-digit code *', backup:'Backup', motor:'Engine: PostgreSQL',
    backupVia:'Backups via Neon · pg_dump', dangerZone:'Danger zone',
    passNoMatch:'Passwords do not match', codeSent:'We sent you a 6-digit code to confirm the change.', profileUpdated:'Profile updated',
    delAccount:'Delete account', delPermanent:'This action is permanent. Your data will be deleted in 30 days.',
    delBtn:'Delete my account', delConfirm:'Delete account permanently', delMsg:'This action cannot be undone. Your data, history and configuration will be deleted.',
    delPassLabel:'Enter your password to confirm:', delPassPh:'Your current password',
    delConfirmLabel:'Delete account', delCancel:'Cancel', delDeleting:'Deleting…',
    activated:'Access activated. ', canPortal:' can access at ', portalActivated:'Member Portal',
    portalSub:'Enable access so that ', portalView:' can view their profile, attendance and events.',
    portalActivate:'Activate access', portalTitle:'Activate access: ', portalForm:'Set the email and password with which ',
    portalIn:' will access the portal at ', portalEmail:'Access email', portalPass:'Initial password',
    portalConfirm:'Confirm password', portalActivating:'Activating...', portalActivateBtn:'Activate access',
    portalOther:'← Use another email',
  },
}

const ROL_LABELS = {
  PASTOR_GENERAL: { es:'Pastor General', pt:'Pastor Geral', en:'Senior Pastor' },
  PASTOR_CULTO: { es:'Pastor de Culto', pt:'Pastor de Culto', en:'Worship Pastor' },
  CONSOLIDACION: { es:'Consolidación', pt:'Consolidação', en:'Follow-up' },
  STAFF: { es:'Staff', pt:'Staff', en:'Staff' },
  LIDER: { es:'Líder', pt:'Líder', en:'Leader' },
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
  const t = makeI18n(MP_I18N)
  const lang = (localStorage.getItem('church_lang') || 'es').slice(0, 2)
  const rolLabel = (rol) => ROL_LABELS[rol]?.[lang] || ROL_LABELS[rol]?.es || rol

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
    if (form.passwordNuevo && form.passwordNuevo!==form.passwordConf) return setMsg({type:'error',text:t('passNoMatch')})
    try {
      const result = await apiFetch('/mi-perfil',{method:'PUT',body:JSON.stringify({
        nombre:form.nombre,
        passwordActual:form.passwordActual||undefined,
        passwordNuevo:form.passwordNuevo||undefined,
        codigo:form.codigo||undefined,
      })})
      if (result.requiresCode) {
        setAwaitingCode(true)
        setMsg({type:'success',text:t('codeSent')})
        return
      }
      setMsg({type:'success',text:t('profileUpdated')})
      setAwaitingCode(false)
      setForm(f=>({...f,passwordActual:'',passwordNuevo:'',passwordConf:'',codigo:''}))
      const user = JSON.parse(localStorage.getItem('user')||'{}')
      localStorage.setItem('user', JSON.stringify({...user,nombre:form.nombre}))
    } catch(err) { setMsg({type:'error',text:err.message}) }
  }

  if (!perfil) return <div className="layout"><Menu /><main className="main"><div className="empty"><p>{t('loading')}</p></div></main></div>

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
          <button className="btn btn-ghost btn-sm" onClick={()=>navigate(-1)}>{t('back')}</button>
          <h1 className="page-title" style={{margin:0}}>{t('title')}</h1>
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
              <span className={`rol-badge rol-${perfil.rol}`}>{rolLabel(perfil.rol)}</span>
            </div>
            {perfil.rol==='PASTOR_GENERAL'&&suscripcion&&(
              <div className="card">
                <h3 style={{fontSize:12,fontWeight:600,marginBottom:10,textTransform:'uppercase',letterSpacing:.4,color:'var(--text-muted)'}}>{t('subscription')}</h3>
                <div style={{display:'flex',gap:12,alignItems:'center',padding:'10px 0',borderBottom:'1px solid var(--border)'}}>
                  <span style={{display:'inline-flex',alignItems:'center',justifyContent:'center',width:38,height:38,borderRadius:10,background:'var(--primary-soft)',flexShrink:0}}><Icons.Premium size={18} color="var(--primary)" /></span>
                  <div>
                    <div style={{fontSize:20,fontWeight:800,color:'var(--primary)',lineHeight:1.1}}>{planActual}</div>
                    <div style={{fontSize:11,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:.3}}>{estadoSusTxt}</div>
                  </div>
                </div>
                {ultimoPago && (
                  <p style={{fontSize:12,color:'var(--text-muted)',margin:'10px 0 0'}}>
                    {t('lastPayment')}: {ultimoPago.fecha ? String(ultimoPago.fecha).slice(0,10) : ''}{ultimoPago.metodo ? ` · ${ultimoPago.metodo}` : ''}
                  </p>
                )}
                <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:12}}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={()=>navigate('/configuracion?sec=suscripcion')}>{t('changePlan')}</button>
                  {ultimoPago && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={()=>navigate('/comprobante')}>{t('viewReceipt')}</button>
                  )}
                </div>
              </div>
            )}
            <div className="card">
              <h3 style={{fontSize:12,fontWeight:600,marginBottom:10,textTransform:'uppercase',letterSpacing:.4,color:'var(--text-muted)'}}>{t('activity')}</h3>
              {[[Icons.Users,perfil.stats?.totalPersonas,t('people')],[Icons.History,perfil.stats?.totalSeguimientos,t('followups')],[Icons.Mail,perfil.stats?.totalMensajes,t('messages')]].map(([Icon,v,l])=>(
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
              {[['datos',t('data')],['password',t('password')]].map(([k,l])=>(
                <button key={k} onClick={()=>{setTab(k);setMsg(null)}} style={{padding:'8px 16px',borderRadius:8,border:'none',cursor:'pointer',fontSize:13,fontWeight:tab===k?600:400,background:tab===k?'var(--primary-fill)':'transparent',color:tab===k?'#fff':'var(--text-muted)'}}>{l}</button>
              ))}
            </div>
            {msg&&<div className={`alert alert-${msg.type}`} style={{marginBottom:16}}>{msg.text}</div>}
            <form onSubmit={handleSave}>
              {tab==='datos'&&(
                <div className="form-grid">
                  <div className="form-group full"><label>{t('name')}</label><input name="nombre" className="form-input" value={form.nombre} onChange={e=>setForm(f=>({...f,nombre:e.target.value}))}/></div>
                  <div className="form-group full"><label>{t('email')}</label><input name="email" className="form-input" value={perfil.email} disabled style={{opacity:.6}}/></div>
                  <div className="form-group full"><label>{t('role')}</label><input name="rol" className="form-input" value={rolLabel(perfil.rol)} disabled style={{opacity:.6}}/></div>
                </div>
              )}
              {tab==='password'&&(
                <div className="form-grid">
                  <div className="form-group full"><label>{t('currentPass')}</label><input name="passwordActual" className="form-input" type="password" value={form.passwordActual} onChange={e=>setForm(f=>({...f,passwordActual:e.target.value}))} required/></div>
                  <div className="form-group"><label>{t('newPass')}</label><input name="passwordNuevo" className="form-input" type="password" value={form.passwordNuevo} onChange={e=>setForm(f=>({...f,passwordNuevo:e.target.value}))} required minLength={6}/></div>
                  <div className="form-group"><label>{t('confirmPass')}</label><input name="passwordConf" className="form-input" type="password" value={form.passwordConf} onChange={e=>setForm(f=>({...f,passwordConf:e.target.value}))} required/></div>
                  {awaitingCode&&(
                    <div className="form-group full">
                      <label>{t('code6')}</label>
                      <input name="codigo" className="form-input" inputMode="numeric" maxLength={6} value={form.codigo} onChange={e=>setForm(f=>({...f,codigo:e.target.value.replace(/\D/g,'').slice(0,6)}))} required/>
                    </div>
                  )}
                </div>
              )}
              <div style={{marginTop:16}}><button type="submit" className="btn btn-primary" data-tip="Guardar la configuración">{t('save')}</button></div>
            </form>
          </div>

          {perfil.rol==='PASTOR_GENERAL'&&backupInfo&&(
            <div className="card">
              <h3 style={{fontSize:12,fontWeight:600,marginBottom:10,textTransform:'uppercase',letterSpacing:.4,color:'var(--text-muted)'}}>{t('backup')}</h3>
              <p style={{fontSize:12,color:'var(--text-muted)',marginBottom:4}}>{t('motor')}: <strong>PostgreSQL</strong></p>
              <div style={{fontSize:11,color:'var(--text-muted)',marginBottom:12}}>
                {Object.entries(backupInfo.totales||{}).map(([k,v])=>(
                  <div key={k} style={{display:'flex',justifyContent:'space-between',padding:'2px 0'}}><span>{k}</span><strong>{v}</strong></div>
                ))}
              </div>
              <p style={{fontSize:11,color:'var(--text-muted)',textAlign:'center',margin:0,lineHeight:1.5}}>{t('backupVia')}</p>
            </div>
          )}

          {/* Zona de peligro — requerido por Apple App Store guideline 5.1.1 */}
          <div className="card" style={{border:'1px solid var(--c-danger,#DC2626)',borderRadius:'var(--r)'}}>
            <div style={{padding:'14px 18px',borderBottom:'1px solid var(--c-danger,#DC2626)'}}>
              <span style={{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:.4,color:'var(--c-danger,#DC2626)'}}>{t('dangerZone')}</span>
            </div>
            <div style={{padding:'16px 18px',display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
              <div>
                <div style={{fontSize:14,fontWeight:600,color:'var(--text)'}}>{t('delAccount')}</div>
                <div style={{fontSize:12,color:'var(--text-muted)',marginTop:2}}>{t('delPermanent')}</div>
              </div>
              <button className="btn btn-sm" style={{flexShrink:0,color:'var(--c-danger,#DC2626)',border:'1px solid var(--c-danger,#DC2626)',background:'transparent'}} onClick={()=>setDeleteModal(true)}>
                {t('delBtn')}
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
        title={t('delConfirm')}
        message={t('delMsg')}
        confirmLabel={deleting? t('delDeleting') : t('delConfirmLabel')}
        cancelLabel={t('delCancel')}
        danger
        loading={deleting}
      >
        <p style={{fontSize:14,color:'var(--text-2)',marginBottom:12,lineHeight:1.5}}>
          {t('delMsg')}
        </p>
        <label style={{fontSize:13,color:'var(--text-muted)',display:'block',marginBottom:6}}>{t('delPassLabel')}</label>
        <input
          className="form-input"
          type="password"
          placeholder={t('delPassPh')}
          value={deletePass}
          onChange={e=>setDeletePass(e.target.value)}
          autoComplete="current-password"
        />
      </ConfirmModal>
    </div>
  )
}

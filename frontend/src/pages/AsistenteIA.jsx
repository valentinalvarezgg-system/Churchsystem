import { useEffect, useRef, useState, useCallback } from 'react'
import Icons from '../components/Icons.jsx'
import Menu from '../components/Menu.jsx'
import { apiFetch } from '../services/api.js'
import { makeI18n } from '../lib/i18n.js'

const SUGERENCIAS = [
  { texto:'¿Cuál es el resumen del estado de la congregación?', tipo:'resumen' },
  { texto:'¿Qué personas necesitan atención urgente?', tipo:'alerta' },
  { texto:'Redactá un mensaje de bienvenida para visitantes', tipo:'mensaje' },
  { texto:'¿Qué grupos necesitan más atención?', tipo:'grupos' },
]

const IA_I18N = {
  es: { title:'Asistente Pastoral IA', sub:'Preguntame sobre tu congregación · solo temas bíblicos y pastorales', activa:'Activa', sinKey:'Sin API key', nueva:'Nueva conversación',
    warn:'Advertencia', warnTxt:'IA no configurada. Andá a Configuración → IA para activarla. Groq es gratis y no necesita tarjeta.',
    ayuda:'¿En qué te puedo ayudar?', acceso:'Tengo acceso a los datos reales de tu congregación.', pensando:'Pensando...',
    cfgPlaceholder:'Configurá un proveedor de IA en Configuración para usar el asistente', inputPlaceholder:'Preguntá... (Enter para enviar)',
    enviar:'Enviar' },
  pt: { title:'Assistente Pastoral IA', sub:'Pergunte sobre sua congregação · apenas temas bíblicos e pastorais', activa:'Ativa', sinKey:'Sem API key', nova:'Nova conversa',
    warn:'Aviso', warnTxt:'IA não configurada. Vá em Configuração → IA para ativar. O Groq é grátis e não precisa de cartão.',
    ajuda:'Em que posso ajudar?', acesso:'Tenho acesso aos dados reais da sua congregação.', pensando:'Pensando...',
    cfgPlaceholder:'Configure um provedor de IA nas Configurações para usar o assistente', inputPlaceholder:'Pergunte... (Enter para enviar)',
    enviar:'Enviar' },
  en: { title:'Pastoral AI Assistant', sub:'Ask me about your congregation · biblical and pastoral topics only', activa:'Active', sinKey:'No API key', nueva:'New conversation',
    warn:'Warning', warnTxt:'AI not configured. Go to Settings → AI to activate it. Groq is free and needs no card.',
    ajuda:'How can I help?', acesso:'I have access to your congregation\'s real data.', pensando:'Thinking...',
    cfgPlaceholder:'Configure an AI provider in Settings to use the assistant', inputPlaceholder:'Ask... (Enter to send)',
    enviar:'Send' },
}

export default function AsistenteIA() {
  const [mensajes, setMensajes]     = useState([])
  const [input, setInput]           = useState('')
  const [loading, setLoading]       = useState(false)
  const [sugerencias, setSugerencias] = useState(SUGERENCIAS)
  const [iaConfig, setIaConfig]     = useState(null)
  const bottomRef = useRef(null)
  const inputRef  = useRef(null)
  const t = makeI18n(IA_I18N)

  useEffect(()=>{
    apiFetch('/ia/sugerencias').then(s=>setSugerencias(s||SUGERENCIAS)).catch(()=>{})
    apiFetch('/config').then(c=>setIaConfig(c)).catch(()=>{})
  },[])

  useEffect(()=>{ bottomRef.current?.scrollIntoView({behavior:'smooth'}) },[mensajes])

  async function enviar(texto) {
    const q = texto||input.trim(); if (!q||loading||sinKey) return
    setInput('')
    const nuevos = [...mensajes,{role:'user',content:q}]
    setMensajes(nuevos); setLoading(true)
    try {
      const res = await apiFetch('/ia/chat',{method:'POST',body:JSON.stringify({pregunta:q,historial:nuevos.slice(-6,-1).map(m=>({role:m.role,content:m.content}))})})
      setMensajes(p=>[...p,{role:'assistant',content:res.respuesta}])
    } catch(e) { setMensajes(p=>[...p,{role:'assistant',content:`Error ${e.message}`}]) }
    setLoading(false); inputRef.current?.focus()
  }

  const sinKey = iaConfig && !iaConfig.ia_configurada

  return (
    <div className="layout">
      <Menu />
      <main className="main" style={{display:'flex',flexDirection:'column',height:'calc(100vh - 0px)',padding:0}}>
        <div style={{padding:'16px 24px',borderBottom:'1px solid var(--border)',background:'var(--surface)',display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <div style={{width:40,height:40,borderRadius:10,background:'var(--sidebar-bg)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:20}}><Icons.AI /></div>
            <div><h1 style={{margin:0,fontSize:17,fontWeight:700}}>{t('title')}</h1><p style={{margin:0,fontSize:12,color:'var(--text-muted)'}}>{t('sub')}</p></div>
          </div>
          <div style={{display:'flex', gap:8, alignItems:'center', flexWrap:'wrap'}}>
            {iaConfig&&<span style={{fontSize:12,padding:'3px 10px',borderRadius:20,fontWeight:600,background:iaConfig.ia_configurada?'var(--c-success-bg)':'var(--c-danger-bg)',color:iaConfig.ia_configurada?'var(--c-success)':'var(--c-danger)'}}>{iaConfig.ia_configurada?t('activa'):t('sinKey')}</span>}
            {mensajes.length>0&&<button className="btn btn-ghost btn-sm" onClick={()=>setMensajes([])}>{t('nueva')}</button>}
          </div>
        </div>
        {sinKey&&<div className="alert alert-warning" style={{margin:'16px 24px 0'}}>Advertencia <strong>IA no configurada.</strong> Andá a <a href="configuracion" style={{color:'var(--c-warning)',fontWeight:600}}>Configuración → IA</a> para activarla. Groq es gratis y no necesita tarjeta.</div>}
        <div style={{flex:1,overflowY:'auto',padding:'20px 24px'}}>
          {mensajes.length===0 ? (
            <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'100%',gap:24}}>
              <div style={{textAlign:'center'}}><div style={{display:'inline-flex',alignItems:'center',justifyContent:'center',width:64,height:64,borderRadius:18,background:'var(--primary-soft)',marginBottom:12}}><Icons.AI size={32} color="var(--primary)" /></div><h2 style={{fontSize:20,fontWeight:700,margin:'0 0 8px'}}>{t('ayuda')}</h2><p style={{fontSize:14,color:'var(--text-muted)',margin:0}}>{t('acceso')}</p></div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:10,maxWidth:560,width:'100%'}}>
                {sugerencias.map((s,i)=>(
                  <button key={i} onClick={()=>enviar(s.texto)} disabled={!!sinKey} style={{padding:'12px 14px',borderRadius:10,border:'1px solid var(--border)',background:'var(--surface)',cursor:sinKey?'not-allowed':'pointer',textAlign:'left',fontSize:13,lineHeight:1.4,color:'var(--text)',fontWeight:500,opacity:sinKey?0.55:1}}>
                    {s.texto}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              {mensajes.map((m,i)=>(
                <div key={i} style={{display:'flex',gap:10,alignItems:'flex-start',flexDirection:m.role==='assistant'?'row':'row-reverse',marginBottom:16}}>
                  <div style={{width:32,height:32,borderRadius:'50%',flexShrink:0,background:m.role==='assistant'?'var(--sidebar-bg)':'var(--primary-fill)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16}}>{m.role==='assistant'?'IA':<Icons.User size={16} color="#fff" />}</div>
                  <div style={{maxWidth:'75%',padding:'12px 16px',borderRadius:m.role==='assistant'?'4px 14px 14px 14px':'14px 4px 14px 14px',background:m.role==='assistant'?'var(--surface)':'var(--primary-fill)',color:m.role==='assistant'?'var(--text)':'#fff',border:m.role==='assistant'?'1px solid var(--border)':'none',fontSize:14,lineHeight:1.6,whiteSpace:'pre-wrap'}}>{m.content}</div>
                </div>
              ))}
              {loading&&(
                <div style={{display:'flex',gap:10,alignItems:'flex-start',marginBottom:16}}>
                  <div style={{width:32,height:32,borderRadius:'50%',background:'var(--sidebar-bg)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16}}><Icons.AI /></div>
                  <div style={{padding:'12px 16px',borderRadius:'4px 14px 14px 14px',background:'var(--surface)',border:'1px solid var(--border)'}}>
                    <span style={{color:'var(--text-muted)'}}>{t('pensando')}</span>
                  </div>
                </div>
              )}
              <div ref={bottomRef}/>
            </div>
          )}
        </div>
        <div style={{padding:'16px 24px',borderTop:'1px solid var(--border)',background:'var(--surface)',flexShrink:0}}>
          <div style={{display:'flex',gap:10,alignItems:'flex-end',maxWidth:800,margin:'0 auto'}}>
            <textarea name="t" ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();enviar()}}} placeholder={sinKey ? t('cfgPlaceholder') : t('inputPlaceholder')} disabled={loading||!!sinKey}
              style={{flex:1,padding:'12px 14px',border:'1px solid var(--border)',borderRadius:10,fontSize:14,resize:'none',minHeight:46,maxHeight:120,outline:'none',fontFamily:'inherit',color:'var(--text)',background:'var(--surface)'}} rows={1} maxLength={2000}/>
            <button onClick={()=>enviar()} disabled={!input.trim()||loading||!!sinKey}
              style={{display:'inline-flex',alignItems:'center',justifyContent:'center',padding:'12px 20px',background:input.trim()&&!loading&&!sinKey?'var(--primary-fill)':'var(--bg-2)',color:input.trim()&&!loading&&!sinKey?'#fff':'var(--text-muted)',border:'none',borderRadius:10,cursor:input.trim()&&!loading&&!sinKey?'pointer':'not-allowed',fontSize:14,fontWeight:600,height:46,flexShrink:0}}>
              <Icons.ArrowUp size={18} />
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

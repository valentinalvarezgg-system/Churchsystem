import { useState, useRef, useEffect } from 'react'
import { apiFetch } from '../services/api.js'
import { toast } from './Toast.jsx'

export default function EmailVerificacion({ email, nombre, onVerificado, initialDevCode = '', initialRequestAlreadySent = false }) {
  const [codigos, setCodigos] = useState(['','','','','',''])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [timer, setTimer] = useState(60)
  const inputs = useRef([])
  const bootstrappedRef = useRef(false)

  useEffect(() => {
    if (bootstrappedRef.current) return
    bootstrappedRef.current = true

    if (initialDevCode) {
      setCodigos(String(initialDevCode).split('').slice(0, 6))
      toast.info(`Código de prueba: ${initialDevCode}`)
    }

    if (initialRequestAlreadySent) {
      setTimer(60)
      return
    }

    enviarCodigo({ mode: 'enviar', silentSuccess: true })
  }, [initialDevCode, initialRequestAlreadySent])
  useEffect(() => { if(timer<=0)return; const t=setTimeout(()=>setTimer(t=>t-1),1000); return()=>clearTimeout(t) }, [timer])

  async function enviarCodigo({ mode = 'reenviar', silentSuccess = false } = {}) {
    try {
      setError('')
      const endpoint = mode === 'enviar' ? '/verificacion/enviar' : '/verificacion/reenviar'
      const payload = mode === 'enviar' ? { email, nombre } : { email }
      const r = await apiFetch(endpoint, { method:'POST', body:JSON.stringify(payload) })
      setTimer(60)
      if (!silentSuccess) {
        toast.success(r?.yaVerificado ? 'Tu cuenta ya estaba verificada.' : 'Te enviamos un nuevo código.')
      }
      if (r.codigoDev) {
        setCodigos(String(r.codigoDev).split('').slice(0, 6))
        toast.info(`Código de prueba: ${r.codigoDev}`)
      }
    } catch(e) { setError(e.message) }
  }
  function handleDigit(i,val) {
    const v=val.replace(/\D/g,'').slice(-1); const next=[...codigos]; next[i]=v; setCodigos(next)
    if(v&&i<5) inputs.current[i+1]?.focus()
    if(v&&i===5) { const c=[...next].join(''); if(c.length===6) verificar(c) }
  }
  function handleKeyDown(i,e) { if(e.key==='Backspace'&&!codigos[i]&&i>0)inputs.current[i-1]?.focus() }
  function handlePaste(e) { e.preventDefault(); const t=e.clipboardData.getData('text').replace(/\D/g,'').slice(0,6); if(t.length===6){setCodigos(t.split(''));inputs.current[5]?.focus();verificar(t)} }
  async function verificar(codigo) {
    setLoading(true); setError('')
    try { await apiFetch('/verificacion/verificar',{method:'POST',body:JSON.stringify({email,codigo})}); toast.success('Email verificado correctamente.'); onVerificado() }
    catch(e) { setError(e.message); setCodigos(['','','','','','']); inputs.current[0]?.focus() }
    setLoading(false)
  }
  const completo = codigos.every(d=>d!=='')
  return (
    <div style={{textAlign:'center'}}>
      <h2 style={{fontSize:20,fontWeight:800,color:'#F1F5F9',margin:'0 0 8px'}}>Verificá tu email</h2>
      <p style={{fontSize:13,color:'var(--text-muted)',margin:'0 0 28px'}}>Código de 6 dígitos enviado a <strong style={{color:'var(--text-2)'}}>{email}</strong></p>
      <form onSubmit={e=>{e.preventDefault();if(completo)verificar(codigos.join(''))}}>
        <div style={{display:'flex',gap:10,justifyContent:'center',marginBottom:24}}>
          {codigos.map((d,i)=><input key={i} ref={el=>inputs.current[i]=el} type="text" inputMode="numeric" pattern="[0-9]*" autoComplete={i===0?'one-time-code':'off'} enterKeyHint={i===5?'done':'next'} maxLength={1} value={d}
            onChange={e=>handleDigit(i,e.target.value)} onKeyDown={e=>handleKeyDown(i,e)} onPaste={i===0?handlePaste:undefined} disabled={loading}
            style={{width:48,height:56,textAlign:'center',fontSize:24,fontWeight:800,fontFamily:'monospace',background:d?'color-mix(in srgb, var(--primary) 18%, transparent)':'var(--bg-2)',border:`2px solid ${d?'var(--primary)':error?'var(--c-danger)':'color-mix(in srgb, #fff 10%, transparent)'}`,borderRadius:12,color:'var(--text)',outline:'none'}}/>)}
        </div>
        {error&&<p style={{fontSize:13,color:'var(--c-danger)',marginBottom:16}}>{error}</p>}
        <button type="submit" disabled={loading||!completo} style={{width:'100%',padding:'14px',fontSize:15,fontWeight:700,background:completo?'var(--gradient)':'color-mix(in srgb, var(--primary) 30%, transparent)',color:'var(--surface-raised)',border:'none',borderRadius:12,cursor:completo?'pointer':'not-allowed',marginBottom:20}}>
          {loading?'Verificando...':'Verificar cuenta'}</button>
      </form>
      <div style={{borderTop:'1px solid color-mix(in srgb, #fff 6%, transparent)',paddingTop:20}}>
        {timer>0?<p style={{fontSize:13,color:'var(--text-muted)'}}>Reenviar en <strong>{timer}s</strong></p>:
        <button onClick={() => enviarCodigo({ mode: 'reenviar' })} style={{background:'none',border:'none',cursor:'pointer',fontSize:13,color:'var(--primary)',fontWeight:600,textDecoration:'underline'}}>Reenviar código</button>}
      </div>
    </div>
  )
}

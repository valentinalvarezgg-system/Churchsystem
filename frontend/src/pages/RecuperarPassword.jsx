import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { apiFetch } from '../services/api.js'
import { toast } from '../components/Toast.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import { makeI18n } from '../lib/i18n.js'

const RP_I18N = {
  es: {
    title:'Recuperar contraseña', sub:'Ingresá tu email y te enviamos un código de 6 dígitos para restablecerla.',
    emailRequired:'Ingresá tu email', sub2a:'Revisá tu email', sub2b:'y pegá el código. Expira en 15 minutos.',
    email:'Email', placeholder:'vos@iglesia.com', send:'Enviar código', sending:'Enviando...',
    success:'Si el email está registrado, te enviamos un código',
    step2:'Ingresá el código', sub2:'Revisá tu email y pegá el código. Expira en 15 minutos.',
    code:'Código de 6 dígitos', newPass:'Nueva contraseña', confirmPass:'Repetir contraseña',
    placeholderNew:'Mínimo 8 caracteres', placeholderConfirm:'Repetí la contraseña',
    change:'Cambiar contraseña', changing:'Cambiando...', updated:'Contraseña actualizada. Ya podés iniciar sesión.',
    err6:'El código tiene 6 dígitos', err8:'La contraseña debe tener al menos 8 caracteres',
    errMatch:'Las contraseñas no coinciden', errGeneric:'Código incorrecto o expirado',
    otherEmail:'← Usar otro email', backLogin:'Volver al inicio de sesión',
    noAccountErr:'Error de conexión. Verificá tu red.',
  },
  pt: {
    title:'Recuperar senha', sub:'Insira seu email e enviaremos um código de 6 dígitos para redefini-lo.',
    emailRequired:'Insira seu email', sub2a:'Verifique seu email', sub2b:'e cole o código. Expira em 15 minutos.',
    email:'Email', placeholder:'seu@igreja.com', send:'Enviar código', sending:'Enviando...',
    success:'Se o email estiver cadastrado, enviaremos um código',
    step2:'Insira o código', sub2:'Verifique seu email e cole o código. Expira em 15 minutos.',
    code:'Código de 6 dígitos', newPass:'Nova senha', confirmPass:'Repetir senha',
    placeholderNew:'Mínimo de 8 caracteres', placeholderConfirm:'Repita a senha',
    change:'Alterar senha', changing:'Alterando...', updated:'Senha atualizada. Já pode fazer login.',
    err6:'O código tem 6 dígitos', err8:'A senha deve ter pelo menos 8 caracteres',
    errMatch:'As senhas não coincidem', errGeneric:'Código incorreto ou expirado',
    otherEmail:'← Usar outro email', backLogin:'Voltar ao login',
    noAccountErr:'Erro de conexão. Verifique sua rede.',
  },
  en: {
    title:'Recover password', sub:'Enter your email and we will send you a 6-digit code to reset it.',
    emailRequired:'Enter your email', sub2a:'Check your email', sub2b:'and paste the code. Expires in 15 minutes.',
    email:'Email', placeholder:'you@church.com', send:'Send code', sending:'Sending...',
    success:'If the email is registered, we will send you a code',
    step2:'Enter the code', sub2:'Check your email and paste the code. Expires in 15 minutes.',
    code:'6-digit code', newPass:'New password', confirmPass:'Repeat password',
    placeholderNew:'Minimum 8 characters', placeholderConfirm:'Repeat the password',
    change:'Change password', changing:'Changing...', updated:'Password updated. You can now log in.',
    err6:'The code has 6 digits', err8:'The password must have at least 8 characters',
    errMatch:'Passwords do not match', errGeneric:'Incorrect or expired code',
    otherEmail:'← Use another email', backLogin:'Back to login',
    noAccountErr:'Connection error. Check your network.',
  },
}

const S = {
  bg: { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
    background:'#0A0E1A', padding:'20px', fontFamily:"'Geist','Geist',sans-serif" },
  card: { width:'100%', maxWidth:420, background:'#0F1629', border:'1px solid #1E293B',
    borderRadius:20, padding:'36px 32px' },
  h1: { fontSize:22, fontWeight:800, color:'#F1F5F9', textAlign:'center', margin:'0 0 6px' },
  sub: { fontSize:14, color:'#94A3B8', textAlign:'center', margin:'0 0 24px', lineHeight:1.5 },
  label: { fontSize:12, fontWeight:600, color:'#94A3B8', textTransform:'uppercase',
    letterSpacing:'.04em', display:'block', marginBottom:6 },
  input: { width:'100%', padding:'12px 14px', fontSize:15, background:'#0A0E1A',
    border:'1px solid #1E293B', borderRadius:10, color:'#F1F5F9', outline:'none',
    boxSizing:'border-box', marginBottom:16 },
  inputCode: { width:'100%', padding:'14px', fontSize:24, letterSpacing:'8px',
    textAlign:'center', background:'#0A0E1A', border:'1px solid #1E293B', borderRadius:10,
    color:'#F1F5F9', outline:'none', boxSizing:'border-box', marginBottom:16, fontWeight:700 },
  btn: { width:'100%', padding:'14px', fontSize:15, fontWeight:700, border:'none',
    borderRadius:12, cursor:'pointer', background:'linear-gradient(135deg,#6B5CFF,#4845D2)',
    color:'#fff', marginBottom:12 },
  link: { color:'#A78BFA', textDecoration:'none', fontSize:14, cursor:'pointer' },
  back: { textAlign:'center', marginTop:8 },
}

export default function RecuperarPassword() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const t = makeI18n(RP_I18N)
  const [paso, setPaso] = useState(1)        // 1 = pedir email, 2 = código + nueva pass
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const prefillEmail = String(searchParams.get('email') || '').trim().toLowerCase()
    if (prefillEmail) setEmail(prefillEmail)
  }, [searchParams])

  async function pedirCodigo(e) {
    e?.preventDefault()
    if (!email.trim()) return toast.error(t('emailRequired'))
    setLoading(true)
    try {
      await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
        skipAuthRedirect: true,
      })
      toast.success(t('success'))
      setPaso(2)
    } catch {
      // Respuesta neutra igual: avanzamos al paso 2 para no revelar si existe
      toast.success(t('success'))
      setPaso(2)
    } finally {
      setLoading(false)
    }
  }

  async function resetear(e) {
    e?.preventDefault()
    if (codigo.trim().length !== 6) return toast.error(t('err6'))
    if (password.length < 8) return toast.error(t('err8'))
    if (password !== password2) return toast.error(t('errMatch'))
    setLoading(true)
    try {
      const res = await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), codigo: codigo.trim(), password }),
        skipAuthRedirect: true,
      })
      if (res?.ok) {
        toast.success(t('updated'))
        setTimeout(() => navigate('/login'), 1200)
      } else {
        toast.error(res?.error || t('errGeneric'))
      }
    } catch (err) {
      toast.error(err?.message || t('errGeneric'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={S.bg}>
      <div style={S.card}>
        <div style={{ display:'flex', justifyContent:'center', marginBottom:16 }}>
          <BrandLogo variant="dark" size={64} wordmark={false} />
        </div>

        {paso === 1 ? (
          <>
            <h1 style={S.h1}>{t('title')}</h1>
            <p style={S.sub}>{t('sub')}</p>
            <form onSubmit={pedirCodigo} autoComplete="on">
              <label style={S.label}>{t('email')}</label>
              <input
                type="email"
                name="email"
                autoComplete="username"
                autoCorrect="off"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="send"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder={t('placeholder')} style={S.input} autoFocus />
              <button type="submit" disabled={loading} style={{...S.btn, opacity: loading ? .7 : 1}}>
                {loading ? t('sending') : t('send')}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 style={S.h1}>{t('step2')}</h1>
            <p style={S.sub}>{t('sub2a')} <strong style={{color:'#CBD5E1'}}>{email}</strong> {t('sub2b')}</p>
            <form onSubmit={resetear} autoComplete="on">
              <label style={S.label}>{t('code')}</label>
              <input type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" enterKeyHint="next" maxLength={6} value={codigo}
                onChange={e => setCodigo(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••" style={S.inputCode} autoFocus />
              <label style={S.label}>{t('newPass')}</label>
              <input type="password" name="password" autoComplete="new-password" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="next" value={password} onChange={e => setPassword(e.target.value)}
                placeholder={t('placeholderNew')} style={S.input} />
              <label style={S.label}>{t('confirmPass')}</label>
              <input type="password" name="passwordConfirm" autoComplete="new-password" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done" value={password2} onChange={e => setPassword2(e.target.value)}
                placeholder={t('placeholderConfirm')} style={S.input} />
              <button type="submit" disabled={loading} style={{...S.btn, opacity: loading ? .7 : 1}}>
                {loading ? t('changing') : t('change')}
              </button>
            </form>
            <p style={S.back}>
              <button type="button" style={{...S.link, background:'none', border:'none', font:'inherit', padding:0}} onClick={() => setPaso(1)}>{t('otherEmail')}</button>
            </p>
          </>
        )}

        <p style={S.back}>
          <a href="login" style={S.link}>{t('backLogin')}</a>
        </p>
      </div>
    </div>
  )
}

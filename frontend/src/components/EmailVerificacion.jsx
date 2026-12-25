import { useState, useRef, useEffect } from 'react'
import { apiFetch } from '../services/api.js'
import { toast } from './Toast.jsx'

const COPY = {
  es: {
    title: 'Verificá tu email',
    sentTo: 'Enviamos un código de 6 dígitos a:',
    instructions: 'Revisá tu bandeja de entrada y spam. El código vence en 15 minutos.',
    initialSendFailed: 'No pudimos enviar el código. Revisá tu conexión e intentá reenviarlo.',
    sendFailed: 'No pudimos enviar el código. Intentá nuevamente.',
    sending: 'Enviando código...',
    resendWait: 'Podés pedir otro código en',
    resend: 'Reenviar código',
    verify: 'Verificar cuenta',
    verifying: 'Verificando...',
    verified: 'Email verificado correctamente.',
    alreadyVerified: 'Tu cuenta ya estaba verificada.',
    resendSuccess: 'Te enviamos un nuevo código.',
    verifyFailed: 'No pudimos verificar el código. Revisalo e intentá otra vez.',
    codeDigit: 'Dígito del código',
    skip: 'Continuar sin verificar por ahora',
  },
  pt: {
    title: 'Confirme seu email',
    sentTo: 'Enviamos um código de 6 dígitos para:',
    instructions: 'Confira sua caixa de entrada e o spam. O código expira em 15 minutos.',
    initialSendFailed: 'Não foi possível enviar o código. Confira sua conexão e tente reenviar.',
    sendFailed: 'Não foi possível enviar o código. Tente novamente.',
    sending: 'Enviando código...',
    resendWait: 'Você poderá solicitar outro código em',
    resend: 'Reenviar código',
    verify: 'Verificar conta',
    verifying: 'Verificando...',
    verified: 'Email verificado com sucesso.',
    alreadyVerified: 'Sua conta já estava verificada.',
    resendSuccess: 'Enviamos um novo código.',
    verifyFailed: 'Não foi possível verificar o código. Confira e tente novamente.',
    codeDigit: 'Dígito do código',
    skip: 'Continuar sem verificar por enquanto',
  },
  en: {
    title: 'Verify your email',
    sentTo: 'We sent a 6-digit code to:',
    instructions: 'Check your inbox and spam folder. The code expires in 15 minutes.',
    initialSendFailed: 'We could not send the code. Check your connection and try resending.',
    sendFailed: 'We could not send the code. Please try again.',
    sending: 'Sending code...',
    resendWait: 'You can request another code in',
    resend: 'Resend code',
    verify: 'Verify account',
    verifying: 'Verifying...',
    verified: 'Email verified successfully.',
    alreadyVerified: 'Your account was already verified.',
    resendSuccess: 'We sent you a new code.',
    verifyFailed: 'We could not verify the code. Check it and try again.',
    codeDigit: 'Code digit',
    skip: 'Continue without verifying for now',
  },
}

const DEFAULT_THEME = {
  text: '#F9FAFB',
  textSecondary: '#D5D9E3',
  muted: '#A6AFBF',
  primary: '#8B7CFF',
  primaryFill: '#6D4AFF',
  gradient: 'linear-gradient(135deg,#6D4AFF,#5A3AEF)',
  background: '#171127',
  border: 'rgba(255,255,255,.10)',
}

export default function EmailVerificacion({
  email,
  nombre,
  lang = 'es',
  theme = {},
  onVerificado,
  onSaltar,
  initialDevCode = '',
  initialRequestAlreadySent = false,
  initialDeliveryFailed = false,
}) {
  const [codigos, setCodigos] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [timer, setTimer] = useState(0)
  const inputs = useRef([])
  const bootstrappedRef = useRef(false)
  const sendingRef = useRef(false)
  const verifyingRef = useRef(false)
  const copy = COPY[lang] || COPY.es
  const colors = { ...DEFAULT_THEME, ...theme }

  useEffect(() => {
    if (bootstrappedRef.current) return
    bootstrappedRef.current = true

    if (initialDevCode) {
      setCodigos(String(initialDevCode).split('').slice(0, 6))
      toast.info(`Código de prueba: ${initialDevCode}`)
    }

    if (initialRequestAlreadySent) {
      if (initialDeliveryFailed) {
        setError(copy.initialSendFailed)
        setTimer(0)
      } else {
        setTimer(60)
      }
      return
    }

    enviarCodigo({ mode: 'enviar', silentSuccess: true })
  }, [initialDevCode, initialRequestAlreadySent, initialDeliveryFailed])

  useEffect(() => {
    if (timer <= 0) return
    const timeout = setTimeout(() => setTimer(value => value - 1), 1000)
    return () => clearTimeout(timeout)
  }, [timer])

  async function enviarCodigo({ mode = 'reenviar', silentSuccess = false } = {}) {
    if (sendingRef.current) return
    sendingRef.current = true
    setSending(true)
    setError('')
    try {
      const endpoint = mode === 'enviar' ? '/verificacion/enviar' : '/verificacion/reenviar'
      const payload = mode === 'enviar' ? { email, nombre } : { email }
      const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(payload) })
      if (response?.yaVerificado) {
        toast.success(copy.alreadyVerified)
        onVerificado()
        return
      }
      setTimer(60)
      if (!silentSuccess) toast.success(copy.resendSuccess)
      if (response.codigoDev) {
        setCodigos(String(response.codigoDev).split('').slice(0, 6))
        toast.info(`Código de prueba: ${response.codigoDev}`)
      }
    } catch (requestError) {
      setTimer(0)
      setError(requestError.message || copy.sendFailed)
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  function handleDigit(index, value) {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...codigos]
    next[index] = digit
    setCodigos(next)
    if (digit && index < 5) inputs.current[index + 1]?.focus()
    if (digit && index === 5) {
      const code = next.join('')
      if (code.length === 6) verificar(code)
    }
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace' && !codigos[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  function handlePaste(event) {
    event.preventDefault()
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted.length !== 6) return
    setCodigos(pasted.split(''))
    inputs.current[5]?.focus()
    verificar(pasted)
  }

  async function verificar(codigo) {
    if (verifyingRef.current) return
    verifyingRef.current = true
    setLoading(true)
    setError('')
    try {
      const response = await apiFetch('/verificacion/verificar', {
        method: 'POST',
        body: JSON.stringify({ email, codigo }),
      })
      toast.success(response?.yaVerificado ? copy.alreadyVerified : copy.verified)
      onVerificado()
    } catch (requestError) {
      setError(requestError.message || copy.verifyFailed)
      setCodigos(['', '', '', '', '', ''])
      inputs.current[0]?.focus()
    } finally {
      verifyingRef.current = false
      setLoading(false)
    }
  }

  const completo = codigos.every(digit => digit !== '')

  return (
    <div style={{ textAlign: 'center' }}>
      <h2 style={{ fontSize: 20, fontWeight: 800, color: colors.text, margin: '0 0 8px' }}>
        {copy.title}
      </h2>
      <p style={{ fontSize: 14, color: colors.textSecondary, margin: '0 0 8px' }}>
        {copy.sentTo}
      </p>
      <strong style={{
        display: 'block',
        overflowWrap: 'anywhere',
        color: colors.text,
        background: 'rgba(255,255,255,.06)',
        border: `1px solid ${colors.border}`,
        borderRadius: 10,
        padding: '10px 12px',
        fontSize: 15,
        marginBottom: 10,
      }}>
        {email}
      </strong>
      <p style={{ fontSize: 13, lineHeight: 1.5, color: colors.muted, margin: '0 0 24px' }}>
        {copy.instructions}
      </p>
      <form onSubmit={event => {
        event.preventDefault()
        if (completo) verificar(codigos.join(''))
      }}>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 20 }}>
          {codigos.map((digit, index) => (
            <input
              key={index}
              ref={element => { inputs.current[index] = element }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              enterKeyHint={index === 5 ? 'done' : 'next'}
              aria-label={`${copy.codeDigit} ${index + 1}`}
              maxLength={1}
              value={digit}
              onChange={event => handleDigit(index, event.target.value)}
              onKeyDown={event => handleKeyDown(index, event)}
              onPaste={index === 0 ? handlePaste : undefined}
              disabled={loading}
              style={{
                width: 48,
                height: 56,
                textAlign: 'center',
                fontSize: 24,
                fontWeight: 800,
                fontFamily: 'monospace',
                background: digit ? 'rgba(139,124,255,.18)' : colors.background,
                border: `2px solid ${digit ? colors.primary : error ? '#ef4444' : colors.border}`,
                borderRadius: 12,
                color: colors.text,
                outline: 'none',
              }}
            />
          ))}
        </div>
        {error && (
          <p role="alert" style={{ fontSize: 13, lineHeight: 1.5, color: '#fca5a5', marginBottom: 16 }}>
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading || !completo}
          style={{
            width: '100%',
            minHeight: 48,
            padding: 14,
            fontSize: 15,
            fontWeight: 700,
            background: completo ? colors.gradient : 'rgba(139,124,255,.28)',
            color: completo ? '#fff' : colors.muted,
            border: 'none',
            borderRadius: 12,
            cursor: completo && !loading ? 'pointer' : 'not-allowed',
            marginBottom: 20,
          }}
        >
          {loading ? copy.verifying : copy.verify}
        </button>
      </form>
      <div style={{ borderTop: `1px solid ${colors.border}`, paddingTop: 16 }}>
        {sending ? (
          <p role="status" style={{ fontSize: 13, color: colors.muted, margin: 0 }}>{copy.sending}</p>
        ) : timer > 0 ? (
          <p style={{ fontSize: 13, color: colors.muted, margin: 0 }}>
            {copy.resendWait} <strong style={{ color: colors.text }}>{timer}s</strong>
          </p>
        ) : (
          <button
            type="button"
            onClick={() => enviarCodigo({ mode: 'reenviar' })}
            disabled={sending}
            style={{
              background: 'none',
              border: 'none',
              cursor: sending ? 'wait' : 'pointer',
              fontSize: 14,
              color: colors.primary,
              fontWeight: 700,
              textDecoration: 'underline',
              minHeight: 44,
              padding: '8px 12px',
            }}
          >
            {copy.resend}
          </button>
        )}
        {onSaltar && (
          <button
            type="button"
            onClick={onSaltar}
            style={{
              display: 'block',
              width: '100%',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
              color: colors.muted,
              fontWeight: 600,
              textDecoration: 'underline',
              minHeight: 44,
              padding: '8px 12px',
              marginTop: 4,
            }}
          >
            {copy.skip}
          </button>
        )}
      </div>
    </div>
  )
}

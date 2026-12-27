import { Router } from 'express'
import {
  VerificationError, sendCode, verifyCode, resendCode,
} from '../lib/services/verificationService.js'
import { verificacionLimiter } from '../middlewares/rateLimiters.js'

const router = Router()
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

router.post('/enviar', verificacionLimiter, wrap(async (req, res) => {
  try {
    const result = await sendCode({ email: req.body?.email, nombre: req.body?.nombre })
    return res.json(result)
  } catch (err) {
    if (err instanceof VerificationError) return res.status(err.status).json({ error: err.error })
    throw err
  }
}))

router.post('/verificar', wrap(async (req, res) => {
  try {
    const result = await verifyCode({ email: req.body?.email, codigo: req.body?.codigo })
    return res.json(result)
  } catch (err) {
    if (err instanceof VerificationError) return res.status(err.status).json({ error: err.error })
    throw err
  }
}))

router.post('/reenviar', verificacionLimiter, wrap(async (req, res) => {
  try {
    const result = await resendCode({ email: req.body?.email })
    return res.json(result)
  } catch (err) {
    if (err instanceof VerificationError) return res.status(err.status).json({ error: err.error })
    throw err
  }
}))

export default router

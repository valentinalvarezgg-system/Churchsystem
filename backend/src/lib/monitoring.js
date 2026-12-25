import pino from 'pino'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { dirname, fileURLToPath } from 'url'

const logger = pino({ level: process.env.LOG_LEVEL || 'info' })
const __dirname = dirname(fileURLToPath(import.meta.url))

let Sentry = null
let initialized = false

function readPackageVersion() {
  try {
    const pkg = JSON.parse(readFileSync(resolve(__dirname, '../package.json'), 'utf8'))
    return String(pkg.version || '')
  } catch {
    return ''
  }
}

// Inizializza Sentry solo se SENTRY_DSN è definito e il pacchetto è installato.
// Altrimenti è un no-op sicuro: il backend arranca e funziona senza Sentry.
export async function initSentry(app) {
  if (initialized) return
  initialized = true

  if (!process.env.SENTRY_DSN) {
    logger.info('Sentry: SENTRY_DSN non definito, error tracking disattivato')
    return
  }

  try {
    // eslint-disable-next-line no-undef
    const mod = await import('@sentry/node')
    Sentry = mod
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV || 'development',
      release: process.env.SENTRY_RELEASE || readPackageVersion() || undefined,
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
      integrations: [
        ...(app ? [new Sentry.Integrations.Express({ app })] : []),
        new Sentry.Integrations.Http(),
      ],
    })
    logger.info(
      { environment: process.env.NODE_ENV, release: process.env.SENTRY_RELEASE || readPackageVersion() },
      'Sentry inizializzato'
    )
  } catch (err) {
    Sentry = null
    logger.warn({ err: err.message }, 'Sentry non disponibile (pacchetto non installato o init fallito)')
  }
}

export function captureException(err, context = {}) {
  if (Sentry) {
    if (context.userId) Sentry.setUser({ id: context.userId })
    if (context.igrejaId) Sentry.setTag('igrejaId', context.igrejaId)
    if (context.url || context.method) {
      Sentry.setContext('request', { url: context.url, method: context.method })
    }
    Sentry.captureException(err)
    return
  }
  logger.error({ err: err.message, stack: err.stack, ...context }, 'Errore (Sentry non inizializzato)')
}

export function captureMessage(message, level = 'info') {
  if (Sentry) {
    Sentry.captureMessage(message, level)
    return
  }
  const log = level === 'error' ? logger.error : level === 'warn' ? logger.warn : logger.info
  log({ message }, 'Messaggio (Sentry non inizializzato)')
}

export function setUserContext(user = {}) {
  if (Sentry) {
    Sentry.setUser({
      id: user.id,
      email: user.email,
      ...(user.ruolo ? { ruolo: user.ruolo } : {}),
    })
  }
}

export function setTag(key, value) {
  if (Sentry) {
    Sentry.setTag(key, value)
  }
}

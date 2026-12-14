import { app, BrowserWindow, dialog, Menu, shell } from 'electron'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const packaged = app.isPackaged
const payload = packaged
  ? path.join(process.resourcesPath, 'app-payload')
  : path.resolve(__dirname, '..', 'payload', 'mac-intel', 'Church-System-Trial')
const backendDir = path.join(payload, 'app', 'backend')
const nodeBinary = path.join(payload, 'runtime', 'node', 'darwin', 'bin', 'node')
const launcher = path.join(backendDir, 'launcher.mjs')

// Google OAuth en edición local: cliente "Desktop app" con PKCE. Google
// exige client_secret en el intercambio incluso con PKCE; en clientes
// Desktop ese valor no es confidencial por diseño, pero NO va en el repo
// (GitHub Push Protection lo bloquea): vive en oauth.local.json (ignorado
// por git, ver oauth.local.example.json) o en variables de entorno.
function cargarOAuthLocal() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'oauth.local.json'), 'utf8')) } catch { return {} }
}
const oauthLocal = cargarOAuthLocal()
const GOOGLE_CLIENT_ID_EMBEDDED = process.env.GOOGLE_CLIENT_ID || oauthLocal.clientId || ''
const GOOGLE_CLIENT_SECRET_EMBEDDED = process.env.GOOGLE_CLIENT_SECRET || oauthLocal.clientSecret || ''
let backend = null
let mainWindow = null
let currentURL = ''
let shuttingDown = false
let allowQuit = false
let outputBuffer = ''

function log (message) {
  console.log(`[Church System] ${message}`)
  outputBuffer = `${outputBuffer}${message}\n`.slice(-16000)
}

function isGoogleAuthUrl (url) {
  try { return new URL(url).host === 'accounts.google.com' } catch { return false }
}

function portAvailable (port) {
  // Nota: un bind-probe non è affidabile su macOS (SO_REUSEADDR permette
  // di legarsi a 127.0.0.1 anche se un altro processo è in ascolto su *:port).
  // Il connect-probe invece risponde in modo corretto.
  return new Promise(resolve => {
    const probe = net.createConnection({ port, host: '127.0.0.1' })
    probe.setTimeout(900)
    probe.once('connect', () => {
      probe.destroy()
      resolve(false)
    })
    probe.once('timeout', () => {
      probe.destroy()
      resolve(false)
    })
    probe.once('error', () => {
      probe.destroy()
      resolve(true)
    })
  })
}

function getFreePort () {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })
}

async function preferredPort (envName, preferred) {
  if (process.env[envName]) return Number(process.env[envName])
  return (await portAvailable(preferred)) ? preferred : getFreePort()
}

function localNetworkURLs () {
  const addresses = []
  for (const list of Object.values(os.networkInterfaces())) {
    for (const nic of list || []) {
      if ((nic.family === 'IPv4' || nic.family === 4) && !nic.internal && nic.address) {
        addresses.push(`http://${nic.address}:${new URL(currentURL).port}/app/`)
      }
    }
  }
  return [...new Set(addresses)]
}

function setApplicationMenu () {
  const networkURLs = localNetworkURLs()
  const details = networkURLs.length
    ? `Desde otro dispositivo conectado a la misma red, abrí una de estas direcciones:\n\n${networkURLs.join('\n')}\n\nLa computadora principal debe permanecer encendida. El acceso de prueba usa HTTP; algunas funciones requieren HTTPS.`
    : 'No se detectó una dirección IP de red. Conectá esta computadora a la red local y volvé a iniciar Church System.'
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: app.name,
      submenu: [
        { role: 'about', label: 'Acerca de Church System Local' },
        { type: 'separator' },
        { label: 'Mostrar acceso desde otros dispositivos…', click: () => dialog.showMessageBox(mainWindow, { type: 'info', title: 'Acceso en la red local', message: 'Church System está disponible en la red local', detail: details, buttons: ['OK'] }) },
        { label: 'Abrir en el navegador', click: () => shell.openExternal(`${currentURL}/app/`) },
        { type: 'separator' },
        { role: 'quit', label: 'Salir de Church System' },
      ],
    },
    { label: 'Editar', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'Ventana', submenu: [{ role: 'minimize' }, { role: 'close' }] },
  ]))
}

async function waitForHealth (timeoutMs = 120000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (backend?.exitCode !== null && backend?.exitCode !== undefined) {
      throw new Error(`El servicio local terminó inesperadamente.\n\n${outputBuffer}`)
    }
    try {
      const response = await fetch(`${currentURL}/health`, { signal: AbortSignal.timeout(1800) })
      if (response.ok) return
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  throw new Error(`El servicio no respondió dentro del tiempo esperado.\n\n${outputBuffer}`)
}

async function createWindow () {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    title: 'Church System Local',
    backgroundColor: '#0A0E1A',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  mainWindow.once('ready-to-show', () => mainWindow?.show())
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isGoogleAuthUrl(url)) {
      shell.openExternal(url)
      return { action: 'deny' }
    }
    try {
      const parsed = new URL(url)
      if (parsed.protocol === 'https:' || parsed.protocol === 'mailto:') shell.openExternal(url)
    } catch {}
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (event, url) => {
    // Google no permite OAuth en webviews incorporadas: el inicio de sesión
    // con Google se abre siempre en el navegador del sistema.
    if (isGoogleAuthUrl(url)) {
      event.preventDefault()
      shell.openExternal(url)
      return
    }
    if (url !== currentURL && !url.startsWith(`${currentURL}/`)) event.preventDefault()
  })
  mainWindow.on('closed', () => { mainWindow = null })
  const url = `${currentURL}/app/`
  let lastError
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      await mainWindow.loadURL(url)
      return
    } catch (error) {
      lastError = error
      await new Promise(resolve => setTimeout(resolve, 700))
    }
  }
  throw new Error(`No se pudo cargar la interfaz en ${url}: ${lastError?.message || 'error de red'}`)
}

async function startBackend () {
  if (!packaged) log('Ejecutando versión de desarrollo.')
  const appPort = await preferredPort('CHURCH_APP_PORT', 4000)
  const pgPort = await preferredPort('CHURCH_PG_PORT', 55432)
  currentURL = `http://127.0.0.1:${appPort}`
  const dataPath = process.env.CHURCH_DATA_DIR || path.join(app.getPath('userData'), 'data')

  backend = spawn(nodeBinary, [launcher, '--no-open'], {
    cwd: backendDir,
    env: {
      ...process.env,
      CHURCH_APP_PORT: String(appPort),
      CHURCH_PG_PORT: String(pgPort),
      CHURCH_DATA_DIR: dataPath,
      GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID_EMBEDDED || '',
      GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || GOOGLE_CLIENT_SECRET_EMBEDDED || '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })
  backend.stdout.on('data', chunk => log(chunk.toString().trimEnd()))
  backend.stderr.on('data', chunk => log(chunk.toString().trimEnd()))
  backend.on('error', error => log(`No se pudo ejecutar el backend: ${error.message}`))
  backend.on('exit', (code, signal) => {
    if (shuttingDown) return
    log(`El servicio se cerró (código ${code ?? 'n/a'}, señal ${signal ?? 'n/a'}).`)
    if (mainWindow) {
      dialog.showErrorBox('Church System se detuvo', `El servicio local se detuvo.\n\n${outputBuffer}`)
      app.quit()
    }
  })
  await waitForHealth()
}

async function stopBackend () {
  if (!backend || backend.exitCode !== null) return
  shuttingDown = true
  const child = backend
  await new Promise(resolve => {
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL') } catch {}
      resolve()
    }, 5000)
    child.once('exit', () => {
      clearTimeout(timer)
      resolve()
    })
    try { child.kill('SIGTERM') } catch { clearTimeout(timer); resolve() }
  })
}

const gotSingleInstanceLock = app.requestSingleInstanceLock()
if (!gotSingleInstanceLock) {
  app.quit()
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
  }
})

app.whenReady().then(async () => {
  if (!gotSingleInstanceLock) return
  try {
    if (!fs.existsSync(nodeBinary) || !fs.existsSync(launcher)) {
      throw new Error(`Faltan componentes de la aplicación local.\n\nRuntime: ${nodeBinary}\nLanzador: ${launcher}`)
    }
    await startBackend()
    await createWindow()
    setApplicationMenu()
  } catch (error) {
    dialog.showErrorBox('No se pudo iniciar Church System', error.message || String(error))
    await stopBackend()
    allowQuit = true
    app.quit()
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && currentURL) createWindow().catch(error => log(error.message))
})

app.on('before-quit', event => {
  if (!backend || allowQuit) return
  event.preventDefault()
  if (shuttingDown) return
  stopBackend().finally(() => {
    allowQuit = true
    app.quit()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

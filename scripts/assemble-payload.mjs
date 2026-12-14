#!/usr/bin/env node
// Ensambla un payload desktop completo desde las fuentes del repo (para CI):
//
//   node scripts/assemble-payload.mjs <stageRoot> [--reuse-local-runtime]
//
// Crea:
//   <stageRoot>/payload/{mac-arm,mac-intel,windows}/Church-System-Trial/
//       app/frontend/dist  (desde frontend/dist — compilar antes)
//       app/backend/{src,package.json,node_modules} (npm install --omit=dev)
//       app/landing/index.html
//       runtime/node/<plataforma>  (Node 22.24.0 descargado u local reutilizado)
//       runtime/pgsql              (PostgreSQL 16.16 de Zonky/Maven o local)
//       start.command / start.bat / README.txt (desktop/payload-template)
//   <stageRoot>/desktop/  (fuente Electron del repo, versión = package.json
//       raíz, + Electron darwin-arm64 descargado en build/electron-arm64-dl)
//
// Con --reuse-local-runtime copia runtime/ desde ../local-edition/payload
// (útil para probar este script en local sin descargar ~700 MB).
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const stageRoot = path.resolve(process.argv[2] || '.desktop-stage')
const reuseLocal = process.argv.includes('--reuse-local-runtime')
const localEdition = path.resolve(repoRoot, '..', 'local-edition')
const NODE_VER = 'v22.24.0'
const PG_VER = '16.16.0'

function sh(cmd, cwd) { execSync(cmd, { cwd, stdio: 'inherit' }) }
function rm(p) { fs.rmSync(p, { recursive: true, force: true }) }
function cp(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true })
  fs.cpSync(src, dst, { recursive: true })
}
async function download(url, dest) {
  console.log('descargando', url)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} al descargar ${url}`)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()))
}
function walk(dir, pred, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, pred, out)
    else if (pred(p)) out.push(p)
  }
  return out
}

const tmp = path.join(stageRoot, '.tmp')
rm(stageRoot)
fs.mkdirSync(tmp, { recursive: true })
const rootPkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'))

// ── Backend con dependencias (una vez; es JS puro, vale para las 3 targets) ──
const backendBuild = path.join(tmp, 'backend')
fs.mkdirSync(path.join(backendBuild, 'src'), { recursive: true })
cp(path.join(repoRoot, 'backend/src'), path.join(backendBuild, 'src'))
fs.copyFileSync(path.join(repoRoot, 'backend/package.json'), path.join(backendBuild, 'package.json'))
console.log('instalando dependencias de producción del backend...')
sh('npm install --omit=dev --ignore-scripts --no-audit --no-fund', backendBuild)

const TARGETS = [
  {
    id: 'mac-arm', dir: 'payload/mac-arm/Church-System-Trial',
    nodeUrl: `https://nodejs.org/dist/${NODE_VER}/node-${NODE_VER}-darwin-arm64.tar.xz`,
    nodeKind: 'tarxz', nodeDest: 'runtime/node/darwin',
    pgArtifact: 'darwin-arm64v8', localRuntime: 'payload/mac-arm/Church-System-Trial/runtime',
  },
  {
    id: 'mac-intel', dir: 'payload/mac-intel/Church-System-Trial',
    nodeUrl: `https://nodejs.org/dist/${NODE_VER}/node-${NODE_VER}-darwin-x64.tar.xz`,
    nodeKind: 'tarxz', nodeDest: 'runtime/node/darwin',
    pgArtifact: 'darwin-amd64', localRuntime: 'payload/mac-intel/Church-System-Trial/runtime',
  },
  {
    id: 'windows', dir: 'payload/windows/Church-System-Trial',
    nodeUrl: `https://nodejs.org/dist/${NODE_VER}/node-${NODE_VER}-win-x64.zip`,
    nodeKind: 'zip', nodeDest: 'runtime/node/win-x64',
    pgArtifact: 'windows-amd64', localRuntime: 'payload/windows/Church-System-Trial/runtime',
  },
]

for (const t of TARGETS) {
  const base = path.join(stageRoot, t.dir)
  cp(path.join(repoRoot, 'frontend/dist'), path.join(base, 'app/frontend/dist'))
  cp(backendBuild, path.join(base, 'app/backend'))
  const landingSrc = path.join(repoRoot, 'landing/index.html')
  if (fs.existsSync(landingSrc)) cp(landingSrc, path.join(base, 'app/landing/index.html'))
  for (const f of ['start.command', 'start.bat', 'README.txt']) {
    cp(path.join(repoRoot, 'desktop/payload-template', f), path.join(base, f))
  }

  const localRuntime = path.join(localEdition, t.localRuntime)
  if (reuseLocal && fs.existsSync(localRuntime)) {
    cp(localRuntime, path.join(base, 'runtime'))
    console.log(t.id, 'runtime reutilizado desde local-edition')
  } else {
    // Node
    const nodeFile = path.join(tmp, `node-${t.id}.${t.nodeKind === 'tarxz' ? 'tar.xz' : 'zip'}`)
    await download(t.nodeUrl, nodeFile)
    const nodeExtract = path.join(tmp, `node-${t.id}`)
    fs.mkdirSync(nodeExtract, { recursive: true })
    if (t.nodeKind === 'tarxz') sh(`tar -xJf "${nodeFile}" -C "${nodeExtract}" --strip-components=1`)
    else {
      sh(`unzip -q -o "${nodeFile}" -d "${nodeExtract}"`)
      const sub = fs.readdirSync(nodeExtract).map(n => path.join(nodeExtract, n)).find(p => fs.existsSync(path.join(p, 'node.exe')))
      if (sub) { const inner = path.join(tmp, `node-flat-${t.id}`); fs.mkdirSync(inner, { recursive: true }); cp(sub, inner); rm(nodeExtract); fs.renameSync(inner, nodeExtract) }
    }
    cp(nodeExtract, path.join(base, t.nodeDest))

    // PostgreSQL embebido (Zonky/Maven Central): jar → .txz → bin/lib/share
    const jarUrl = `https://repo1.maven.org/maven2/io/zonky/test/postgres/embedded-postgres-binaries-${t.pgArtifact}/${PG_VER}/embedded-postgres-binaries-${t.pgArtifact}-${PG_VER}.jar`
    const jarFile = path.join(tmp, `pg-${t.id}.jar`)
    await download(jarUrl, jarFile)
    const jarDir = path.join(tmp, `pgjar-${t.id}`)
    fs.mkdirSync(jarDir, { recursive: true })
    sh(`unzip -q -o "${jarFile}" -d "${jarDir}"`)
    const txz = walk(jarDir, p => p.endsWith('.txz'))[0]
    if (!txz) throw new Error(`sin .txz dentro del jar de Postgres (${t.id})`)
    const pgExtract = path.join(tmp, `pg-${t.id}`)
    fs.mkdirSync(pgExtract, { recursive: true })
    sh(`tar -xJf "${txz}" -C "${pgExtract}"`)
    cp(pgExtract, path.join(base, 'runtime/pgsql'))
    console.log(t.id, 'runtime descargado (node + postgres ' + PG_VER + ')')
  }
}

// ── Fuente Electron (stage/desktop) ──
const deskStage = path.join(stageRoot, 'desktop')
fs.mkdirSync(path.join(deskStage, 'build'), { recursive: true })
for (const f of ['main.mjs', 'electron-builder.arm.json']) {
  fs.copyFileSync(path.join(repoRoot, 'desktop', f), path.join(deskStage, f))
}
fs.copyFileSync(path.join(repoRoot, 'desktop/build/church-system.icns'), path.join(deskStage, 'build/church-system.icns'))
cp(path.join(repoRoot, 'desktop/build/church-system.iconset'), path.join(deskStage, 'build/church-system.iconset'))
const deskPkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'desktop/package.json'), 'utf8'))
deskPkg.version = rootPkg.version
fs.writeFileSync(path.join(deskStage, 'package.json'), JSON.stringify(deskPkg, null, 2) + '\n')
// OAuth local: nunca en el repo — en CI sale de los secrets del workflow
// (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET); sin ellos el login con Google
// queda deshabilitado en ese build (el resto de la app no se afecta).
fs.writeFileSync(
  path.join(deskStage, 'oauth.local.json'),
  JSON.stringify({ clientId: process.env.GOOGLE_CLIENT_ID || '', clientSecret: process.env.GOOGLE_CLIENT_SECRET || '' }, null, 2) + '\n',
)

// Distribución de Electron darwin-arm64 para electron-builder.arm.json:
// el config apunta a `electronDist: "electron-dist-arm64"` (raíz del desktop,
// con Electron.app adentro), igual que en el workspace local.
const electronVer = '45.7.0'
const electronDistDir = path.join(deskStage, 'electron-dist-arm64')
const localDist = path.join(localEdition, 'desktop/electron-dist-arm64')
if (reuseLocal && fs.existsSync(path.join(localDist, 'Electron.app'))) {
  cp(localDist, electronDistDir)
  console.log('electron-dist-arm64 reutilizado desde local-edition')
} else {
  const ezip = path.join(tmp, `electron-v${electronVer}-darwin-arm64.zip`)
  await download(`https://github.com/electron/electron/releases/download/v${electronVer}/electron-v${electronVer}-darwin-arm64.zip`, ezip)
  fs.mkdirSync(electronDistDir, { recursive: true })
  sh(`unzip -q -o "${ezip}" -d "${electronDistDir}"`)
}

rm(tmp)
console.log('OK — stage listo en', stageRoot)

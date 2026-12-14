#!/usr/bin/env node
// Sincroniza los payloads de la edición local (../local-edition) desde este
// repo: frontend/dist + backend/src + backend/package.json + landing en cada
// payload, y la fuente Electron (desktop/) con la versión del package.json
// raíz. Preserva runtime/, node_modules y electron-dist-arm64 (descargado).
//
// Uso: node scripts/sync-desktop-payloads.mjs
// Correr antes de cada build desktop (lo hace build-desktop-local.sh)
// para que los paquetes nunca queden atrás respecto del código del repo.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const localEdition = path.resolve(repoRoot, '..', 'local-edition')
if (!fs.existsSync(path.join(localEdition, 'payload'))) {
  console.error('No se encontró ../local-edition — este script es para el workspace local.')
  process.exit(1)
}

const targets = [
  'template',
  'payload/mac-arm/Church-System-Trial',
  'payload/mac-intel/Church-System-Trial',
  'payload/windows/Church-System-Trial',
]

function replaceDir(src, dst) {
  fs.rmSync(dst, { recursive: true, force: true })
  fs.mkdirSync(path.dirname(dst), { recursive: true })
  fs.cpSync(src, dst, { recursive: true })
}
function copyFile(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true })
  fs.copyFileSync(src, dst)
}

for (const t of targets) {
  const base = path.join(localEdition, t)
  replaceDir(path.join(repoRoot, 'frontend/dist'), path.join(base, 'app/frontend/dist'))
  replaceDir(path.join(repoRoot, 'backend/src'), path.join(base, 'app/backend/src'))
  copyFile(path.join(repoRoot, 'backend/package.json'), path.join(base, 'app/backend/package.json'))
  const landingSrc = path.join(repoRoot, 'landing/index.html')
  if (fs.existsSync(landingSrc)) copyFile(landingSrc, path.join(base, 'app/landing/index.html'))
  for (const f of ['start.command', 'start.bat', 'README.txt']) {
    const srcf = path.join(repoRoot, 'desktop/payload-template', f)
    if (fs.existsSync(srcf)) copyFile(srcf, path.join(base, f))
  }
  console.log('sincronizado:', t)
}

// Desktop: fuente canónica en ./desktop del repo → local-edition/desktop
const desktopSrc = path.join(repoRoot, 'desktop')
const desktopDst = path.join(localEdition, 'desktop')
for (const f of ['main.mjs', 'electron-builder.arm.json']) {
  copyFile(path.join(desktopSrc, f), path.join(desktopDst, f))
}
// Solo iconos: build/electron-arm64-dl (distribución local de Electron)
// se preserva en el destino a propósito.
copyFile(path.join(desktopSrc, 'build/church-system.icns'), path.join(desktopDst, 'build/church-system.icns'))
replaceDir(path.join(desktopSrc, 'build/church-system.iconset'), path.join(desktopDst, 'build/church-system.iconset'))

const rootPkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'))
const deskPkg = JSON.parse(fs.readFileSync(path.join(desktopSrc, 'package.json'), 'utf8'))
deskPkg.version = rootPkg.version
fs.writeFileSync(path.join(desktopDst, 'package.json'), JSON.stringify(deskPkg, null, 2) + '\n')
console.log('desktop sincronizado, version', rootPkg.version)
console.log('OK — payloads al día con el repo. Ahora: scripts/build-desktop-local.sh')

#!/usr/bin/env bash
# Build desktop local completo: sincroniza payloads desde el repo, compila
# DMG arm64 + Intel, arma los ZIP portátiles (macOS/Windows), corre smoke
# test del DMG nativo de esta máquina y refresca pacchetti-test/ con checksums.
# Los artefactos quedan en ../local-edition/dist/ y pacchetti-test/.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LE="$ROOT/../local-edition"
VERSION="$(node -p "require('$ROOT/package.json').version")"

echo "== Sync payloads (v$VERSION) =="
node "$ROOT/scripts/sync-desktop-payloads.mjs"

# Fuera artefactos de builds anteriores (evita montar un DMG viejo por error)
mkdir -p "$LE/dist/installers" "$LE/dist/installers-arm"
rm -f "$LE/dist/installers"/*.dmg "$LE/dist/installers"/*.blockmap "$LE/dist/installers-arm"/*.dmg "$LE/dist/installers-arm"/*.blockmap
for v in /Volumes/Church\ System\ Local*; do
  [ -d "$v" ] && hdiutil detach "$v" -force >/dev/null 2>&1 || true
done

echo "== Build DMG Apple Silicon =="
cd "$LE/desktop"
./node_modules/.bin/electron-builder -c electron-builder.arm.json --mac dmg --arm64
echo "== Build DMG Intel =="
./node_modules/.bin/electron-builder --mac dmg --x64

echo "== ZIPs portátiles =="
cd "$LE"
rm -f dist/*.zip
ditto -c -k --sequesterRsrc --keepParent "payload/mac-arm/Church-System-Trial" "dist/Church-System-Trial-macOS-AppleSilicon.zip"
ditto -c -k --sequesterRsrc --keepParent "payload/mac-intel/Church-System-Trial" "dist/Church-System-Trial-macOS-Intel.zip"
(cd payload/windows && zip -qr "$LE/dist/Church-System-Trial-Windows-x64.zip" Church-System-Trial -x "*.DS_Store")

# ── Verificaciones por arquitectura ──────────────────────────────────────
DMG_ARM="$(ls -t dist/installers-arm/*.dmg | head -1)"
DMG_INTEL="$(ls -t dist/installers/*.dmg | head -1)"
echo "DMG ARM:   $DMG_ARM"
echo "DMG INTEL: $DMG_INTEL"

mount_dmg() {
  hdiutil attach -nobrowse -readonly "$1" | grep -o '/Volumes/.*' | tail -1
}
MOUNT_ARM="$(mount_dmg "$DMG_ARM")"
APP_ARM="$MOUNT_ARM/Church System Local.app"
file "$APP_ARM/Contents/MacOS/Church System Local" | grep -q "arm64" && echo "OK binario ARM64 en el DMG" || { echo "ERROR: el DMG ARM no contiene binario arm64"; hdiutil detach "$MOUNT_ARM"; exit 1; }
hdiutil detach "$MOUNT_ARM" >/dev/null

# Smoke real solo en la arquitectura nativa de esta Mac (Intel acá):
# se monta el DMG de esa arquitectura, se abre la app en puertos aislados
# y se exige respuesta de /health. En Apple Silicon usar el DMG ARM.
ARCH="$(uname -m)"
if [ "$ARCH" = "x86_64" ]; then
  SMOKE_DMG="$DMG_INTEL"
else
  SMOKE_DMG="$DMG_ARM"
fi
MOUNT_SMOKE="$(mount_dmg "$SMOKE_DMG")"
APP_PATH="$MOUNT_SMOKE/Church System Local.app"
APP_BIN="$APP_PATH/Contents/MacOS/Church System Local"
echo "== Smoke test ($ARCH): $APP_PATH =="
# Vía LaunchServices (`open`): la ejecución directa del binario desde una
# shell sin GUI no arranca Electron (sin log ni /health). Las variables de
# puerto van por launchctl para que la app GUI las herede.
launchctl setenv CHURCH_APP_PORT 4021
launchctl setenv CHURCH_PG_PORT 55499
# Una instancia anterior (helpers incluidos) bloquearía el lanzamiento
# por single-instance lock: se cierran todas las de la app antes de abrir.
pkill -f "Church System Local.app" 2>/dev/null || true
sleep 1
for p in 4021 55499; do
  for pid in $(lsof -tiTCP:$p -sTCP:LISTEN 2>/dev/null); do kill "$pid" 2>/dev/null || true; done
done
open "$APP_PATH"
HEALTH_OK=""
for i in $(seq 1 120); do
  if curl -fs http://127.0.0.1:4021/health >/dev/null 2>&1; then HEALTH_OK="si"; echo "OK smoke: /health respondió en intento $i"; break; fi
  if [ $((i % 20)) -eq 0 ]; then echo "  ...esperando a la app (${i}s)"; fi
  sleep 1
done
pkill -f "Church System Local.app" 2>/dev/null || true
sleep 2
launchctl unsetenv CHURCH_APP_PORT
launchctl unsetenv CHURCH_PG_PORT
for p in 4021 55499; do
  for pid in $(lsof -tiTCP:$p -sTCP:LISTEN 2>/dev/null); do kill "$pid" 2>/dev/null || true; done
done
hdiutil detach "$MOUNT_SMOKE" -force >/dev/null 2>&1 || true
if [ -z "$HEALTH_OK" ]; then
  echo "ERROR: la app no respondió /health en 120s"; exit 1
fi

# ── Refrescar pacchetti-test (set de distribución) ──
PT="$LE/pacchetti-test"
cp "$DMG_ARM"   "$PT/01-macOS-Apple-Silicon-DMG/"
cp "$DMG_INTEL" "$PT/02-macOS-Intel-DMG/"
cp dist/Church-System-Trial-macOS-AppleSilicon.zip dist/Church-System-Trial-macOS-Intel.zip "$PT/03-macOS-portatili-ZIP/"
cp dist/Church-System-Trial-Windows-x64.zip "$PT/04-Windows-x64-ZIP/"
find "$PT" -name "*0.1.0*" -delete
find "$PT" -name "*.txt" -exec sed -i '' "s/0\.1\.0/$VERSION/g" {} +
for d in "$PT"/*/; do
  (cd "$d" && rm -f SHA256SUMS.txt && find . -maxdepth 1 \( -name '*.dmg' -o -name '*.zip' \) -exec shasum -a 256 {} + > SHA256SUMS.txt)
done

echo "LISTO v$VERSION"
ls -lh dist/installers-arm/*.dmg dist/installers/*.dmg dist/*.zip
echo "Set de distribución actualizado en: $PT"

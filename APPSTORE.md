# App Store Guide — Church System

> Complete process to publish to the Apple App Store.
> Last update: 2026-05-30

---

## Current code status

| App Store requirement | Status |
|---|---|
| `capacitor.config.ts` configured | ✅ ready |
| `manifest.json` with `start_url: "/app/"` | ✅ ready |
| In-app account deletion (guideline 5.1.1) | ✅ ready |
| Native QR scanning with camera (guideline 4.2.2) | ✅ ready |
| `NSCameraUsageDescription` in Info.plist | ⚠️ configure in Xcode |
| 1024×1024 icon without transparency | ⚠️ pending (see step 4) |
| Privacy Policy URL | ⚠️ pending |

---

## Step 1 — Register as an Apple Developer

1. Go to https://developer.apple.com/programs/enroll/
2. Sign in with your Apple ID
3. Choose **Individual** (not company) → pay **USD 99/year**
4. Wait for approval by email: **24–48 business hours**

> You can't generate certificates or upload to the App Store until the account is approved.

---

## Step 2 — Install local tools

These dependencies **are only needed on your Mac**. The code is already ready in the repo.

```bash
# 1. Instalar Xcode desde la Mac App Store (gratuito, ~7 GB)
# Abrir Xcode una vez para aceptar licencias

# 2. Instalar Xcode Command Line Tools
xcode-select --install

# 3. Node.js (si no lo tenés)
# https://nodejs.org → descargar v20 LTS

# 4. pnpm (si no lo tenés)
npm install -g pnpm
```

---

## Step 3 — Prepare the Capacitor project on your Mac

```bash
# Clonar el repo en tu Mac
git clone https://github.com/valentinalvarezgg-system/churchsystem.git
cd churchsystem/frontend

# Instalar dependencias (incluye @capacitor/core y @capacitor-mlkit/barcode-scanning)
pnpm install

# Construir la app web
pnpm run build

# Inicializar Capacitor (solo la primera vez)
npx cap init "Church System" "ar.com.churchsystem.app" --web-dir dist

# Agregar la plataforma iOS
npx cap add ios

# Sincronizar archivos web con Xcode
npx cap sync ios

# Abrir en Xcode
npx cap open ios
```

---

## Step 4 — Configure Xcode

### 4.1 Code signing (Signing)

1. In Xcode: select the **App** target
2. **Signing & Capabilities** tab
3. Check **Automatically manage signing**
4. Team: select your Apple Developer account
5. Bundle Identifier: `ar.com.churchsystem.app`

### 4.2 App icon

Apple requires a **1024×1024 px** icon, PNG format, **without transparency** (solid background).

- Use the same Church System logo design
- Tool to generate all sizes: https://appicon.co
- Drag the generated icons into `ios/App/App/Assets.xcassets/AppIcon.appiconset/`

### 4.3 Camera permissions (Info.plist)

The app uses the camera to scan check-in QR codes. Apple requires a description:

1. In Xcode, open `ios/App/App/Info.plist`
2. Add the key:

```xml
<key>NSCameraUsageDescription</key>
<string>Church System usa la cámara para escanear códigos QR de registro de asistencia.</string>
```

3. Also add for the MLKit plugin:

```xml
<key>NSPhotoLibraryUsageDescription</key>
<string>Acceso a fotos para el perfil de usuario.</string>
```

### 4.4 Orientation

Already configured in `capacitor.config.ts`:
- `orientation: any` (supports portrait and landscape)

---

## Step 5 — TestFlight (test before publishing)

```bash
# Asegurarse de que el build web esté actualizado
cd frontend
pnpm run build
npx cap sync ios

# Abrir Xcode
npx cap open ios
```

In Xcode:
1. Select **Any iOS Device (arm64)** as the destination
2. **Product → Archive**
3. **Organizer** window → select the archive → **Distribute App**
4. Choose **App Store Connect**
5. Follow the wizard → upload

In App Store Connect (https://appstoreconnect.apple.com):
1. Build appears in the **TestFlight** tab in ~15 minutes
2. Add internal testers (up to 25 Apple IDs)
3. Testers download the app from the TestFlight app on their iPhone

---

## Step 6 — Information for App Store Connect

### Required data

| Field | Value |
|---|---|
| Name | Church System |
| Subtitle | Pastoral management for churches |
| Bundle ID | ar.com.churchsystem.app |
| Category | Productivity |
| Language | Spanish |
| Age Rating | 4+ |

### Description (in Spanish)

```
Church System es la plataforma de gestión pastoral diseñada para iglesias.

Funciones principales:
• Registro y seguimiento de miembros y visitantes
• Check-in QR nativo con la cámara del celular
• Comunicados y mensajes a la congregación
• Control de asistencia a cultos
• Grupos y discipulado
• Finanzas y eventos

La app permite que los miembros registren su asistencia escaneando el código QR 
del culto directamente desde la cámara nativa del celular.

Eliminar tu cuenta: en Mi Perfil → Zona de peligro → Eliminar mi cuenta.
```

### Keywords

```
iglesia, pastor, congregación, asistencia, check-in, discipulado, QR, grupos, miembros
```

### Privacy Policy URL

Create a privacy policy page before publishing. Apple requires it.
Free service: https://www.privacypolicygenerator.info

---

## Step 7 — Screenshots

Apple requires screenshots for:
- iPhone 6.9" (iPhone 16 Pro Max): 1320×2868 px
- iPhone 6.7" (iPhone 14 Plus): 1242×2778 px

Use a real iPhone or the Xcode simulator:
1. Xcode → Simulator → choose iPhone 16 Pro Max
2. Run the app → take screenshots with `Cmd+S`
3. Screenshots are saved to the desktop

---

## Quick reference commands

```bash
# Actualizar la app tras cambios en el código
cd frontend && pnpm run build && npx cap sync ios

# Abrir Xcode
npx cap open ios

# Script shortcut (definido en package.json)
pnpm run ios
```

---

## Versioning

| Version | Build Number | Notes |
|---|---|---|
| 1.0.0 | 1 | First App Store version |

Increment the **Build Number** in Xcode every time you upload a new build to App Store Connect.

---

## Support contact (required by Apple)

Apple requires a support email visible on the App Store:

- **Email**: soporte@churchsystem.com.ar
- **Support URL**: https://churchsystem.com.ar

---

## Final checklist before submitting for review

- [ ] Apple Developer account approved
- [ ] Bundle ID `ar.com.churchsystem.app` created in Certificates, Identifiers & Profiles
- [ ] App ID with **Push Notifications** capability enabled
- [ ] 1024×1024 icon without transparency uploaded
- [ ] `NSCameraUsageDescription` in Info.plist
- [ ] Privacy Policy URL live
- [ ] TestFlight tested on a real iPhone
- [ ] Screenshots uploaded to App Store Connect
- [ ] Description, keywords, and category completed
- [ ] Account deletion functionality verified (My Profile → Danger Zone)
- [ ] Native QR scanner tested on a real iPhone (not on the simulator)

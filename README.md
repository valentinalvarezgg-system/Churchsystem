# Church System — v3.3.0

Sistema integral de gestión pastoral para iglesias evangélicas.  
Multi-tenant · SaaS · Mobile-first · Productivo en `churchsystem.com.ar`

> **v3.3.0:** correcciones de QA del registro (precios que no cargaban por respuestas 304, botón «?» superpuesto en móvil, verificación de email con reintento y confirmación), textos legales y de facturación alineados con el comportamiento real (trial, baja a Free y eliminación de cuenta), y cuentas QA masivas documentadas. Detalle en [Novedades v3.3.0](#novedades-v330).

---

## Stack técnico

| Capa | Tecnología |
|------|-----------|
| Backend | Node.js 20 + Express (ESM) |
| Base de datos | PostgreSQL via [Neon](https://neon.tech) |
| Frontend | React 18 + Vite 5 |
| Deploy | Cloudflare Tunnel local activo / Render pendiente |
| Email | Resend (salida + inbound) |
| Pagos | Mercado Pago |
| IA | Groq — `openai/gpt-oss-20b` (gratis, único proveedor configurado) |
| CSS | Vanilla CSS · sistema Tahoe con tokens light/dark (mobile-first) |
| Notificaciones | Web Push (VAPID) |
| Build | pnpm |

---

## Inicio rápido (desarrollo local)

```bash
git clone git@github.com:valentinalvarezgg-system/Churchsystem.git
cd Churchsystem

# Backend
cd backend
cp .env.example .env   # completar variables
pnpm install
node src/server.js

# Frontend (otra terminal)
cd ../frontend
pnpm install
pnpm dev
```

**Backend:** `http://localhost:4000`  
**Frontend dev:** `http://localhost:5173`  
**Admin seed (solo dev):** `admin@iglesia.com` / `admin123`

---

## Variables de entorno (backend `.env`)

```env
# Obligatorias — el servidor no arranca sin estas
JWT_SECRET=min32chars_aleatorio
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require

# Email
RESEND_API_KEY=re_xxxxx
EMAIL_FROM=Church System <no-reply@send.churchsystem.com.ar>
RESEND_INBOUND_SECRET=secreto_webhook_resend

# URLs
BASE_URL=https://churchsystem.com.ar
FRONTEND_URL=https://churchsystem.com.ar
PUBLIC_URL=https://churchsystem.com.ar

# QR Check-in (si no se setea, los QR se invalidan en cada redeploy)
QR_SECRET=aleatorio_estable_32chars

# Pagos
MP_ACCESS_TOKEN=APP_USR-xxxxx

# IA — único proveedor configurado: Groq (gratis, sin tarjeta)
GROQ_API_KEY=gsk_xxxxx

# Push notifications (VAPID)
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:soporte@churchsystem.com.ar

# OAuth (opcional)
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxx
# Apple Sign In — obtener en developer.apple.com → Certificates, Identifiers & Profiles
# Convertir .p8 a una línea: cat AuthKey_XXX.p8 | awk 'NF {printf "%s\\n", $0}'
APPLE_CLIENT_ID=com.churchsystem.web       # Services ID identifier
APPLE_TEAM_ID=XXXXXXXXXX                   # 10 chars, en Membership
APPLE_KEY_ID=XXXXXXXXXX                    # ID de la Key con Sign In with Apple
APPLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
APPLE_REDIRECT_URI=https://churchsystem.com.ar/oauth/apple/callback

# WhatsApp Cloud API (Meta oficial)
META_APP_ID=
META_APP_SECRET=
META_SYSTEM_TOKEN=           # Token permanente de System User en Meta Business Manager
META_PHONE_NUMBER_ID=        # ID del número en Getting Started
META_WABA_ID=                # WhatsApp Business Account ID
META_VERIFY_TOKEN=           # String secreto para verificación de webhook
META_GRAPH_VERSION=v23.0

# CORS adicional (opcional)
CORS_ORIGINS=https://app.example.com
```

---

## Estructura del proyecto

```
Churchsystem/
├── backend/
│   └── src/
│       ├── server.js              # Entry point — rutas, CORS, rate-limit, seed
│       ├── routes/                # 30 endpoints REST
│       │   ├── auth.js            # Login, register, verify email, OAuth
│       │   ├── personas.js        # CRUD personas
│       │   ├── grupos.js          # Grupos + miembros
│       │   ├── cultos.js          # Cultos y horarios
│       │   ├── checkin.js         # QR check-in (público + admin)
│       │   ├── mensajes.js        # Mensajería interna
│       │   ├── alertas.js         # Alertas pastorales push
│       │   ├── notificaciones.js  # Push subscriptions + envío diario
│       │   ├── reportes.js        # Reportes de asistencia (semanal→anual)
│       │   ├── export.js          # Export Excel/PDF de personas
│       │   ├── import.js          # Import Excel de personas
│       │   ├── excel_ia.js        # IA sobre hojas Excel cargadas
│       │   ├── ia.js              # Chat IA pastoral (Groq, único proveedor)
│       │   ├── eventos.js         # Calendario de eventos
│       │   ├── comunicados.js     # Comunicados internos
│       │   ├── consolidacion.js   # Flujo de consolidación
│       │   ├── discipulado.js     # Discipulado / seguimiento espiritual
│       │   ├── seguimiento.js     # Historial de seguimientos
│       │   ├── historial.js       # Log de auditoría de acciones
│       │   ├── stats.js           # KPIs dashboard
│       │   ├── config.js          # Config iglesia + diagnóstico comercial
│       │   ├── iglesia.js         # Token y gestión de iglesia
│       │   ├── plan.js            # Planes y módulos habilitados
│       │   ├── mercadopago.js     # Checkout + webhook de pago
│       │   ├── registro.js        # Registro de nueva iglesia
│       │   ├── verificacion.js    # Verificación de email
│       │   ├── oauth.js           # Google + Apple OAuth
│       │   ├── permisos.js        # Gestión de permisos por rol
│       │   ├── users.js           # Gestión de usuarios de la iglesia
│       │   ├── perfil_usuario.js  # Mi perfil (usuario actual)
│       │   ├── persona_perfil.js  # Perfil de persona (foto, ficha)
│       │   ├── backup.js          # Export backup general
│       │   ├── busqueda.js        # Búsqueda global
│       │   ├── godmode.js         # Panel dueño SaaS (GODMODE)
│       │   ├── promo-codes.js     # Códigos promocionales (GODMODE)
│       │   ├── bug-report.js      # Reporte de bugs vía email
│       │   ├── resend-inbound.js  # Webhook correos entrantes
│       │   ├── invitaciones.js    # Invitaciones por link (CRUD + verificar token)
│       │   ├── sesiones.js        # Gestión de sesiones activas por dispositivo
│       │   ├── whatsapp.js        # WhatsApp Cloud API (Meta oficial)
│       │   ├── oracion.js         # [bloqueado — decisión legal]
│       │   └── finanzas.js        # [bloqueado — decisión legal]
│       ├── middlewares/
│       │   ├── auth.js            # requireAuth, requireRol
│       │   ├── plan.js            # requirePlan, PLANES
│       │   ├── security.js        # sanitizeBody, errorHandler
│       │   └── tenant.js          # iglesiaId en req.user
│       ├── lib/
│       │   ├── pg.js              # pgOne / pgMany / pgExec
│       │   ├── billing.js         # Planes, precios, países, promo
│       │   ├── email.js           # Resend helpers
│       │   ├── env.js             # audit de entorno al arranque
│       │   ├── logger.js          # pino logger
│       │   ├── xlsx-safe.js       # XLSX wrapper
│       │   ├── core-sync.js       # Migración legado SQLite→PG (no-op en prod)
│       │   └── db.js              # SQLite legado [bloqueado en prod]
│       └── utils/
│           └── auditoria.js       # Log de auditoría por acción
│
├── frontend/
│   └── src/
│       ├── main.jsx               # Entry point React (basename="/app")
│       ├── App.jsx                # Router principal + lazy loading + ErrorBoundary
│       ├── index.css              # Estilos globales dark + responsive
│       ├── theme.css              # Variables CSS / design tokens
│       ├── pages/                 # Páginas lazy-loaded (las de hub se montan como tabs)
│       │   ├── Login.jsx          # Login + OAuth
│       │   ├── Registro.jsx       # Onboarding nueva iglesia
│       │   ├── SetupWizard.jsx    # Wizard inicial (incl. requisitos de discipulado)
│       │   ├── Dashboard.jsx      # Hub: Resumen + tabs Analytics y Vista Ejecutiva
│       │   ├── Analytics.jsx      # Analytics (tab del Dashboard)
│       │   ├── DashboardPremium.jsx # Vista Ejecutiva (tab del Dashboard)
│       │   ├── Personas.jsx       # Lista + ficha rápida de personas
│       │   ├── Perfil.jsx         # Perfil completo de persona
│       │   ├── Grupos.jsx         # Hub: Grupos + tabs Discipulado, Árbol y Liderazgo
│       │   ├── MapaGrupos.jsx     # Árbol genealógico + vista Red (tab de Grupos)
│       │   ├── Liderazgo.jsx      # Pipeline de liderazgo (tab de Grupos)
│       │   ├── Asistencia.jsx     # Cultos + lista de asistencia
│       │   ├── CheckIn.jsx        # QR check-in admin + página pública
│       │   ├── Calendario.jsx     # Calendario + eventos unificados
│       │   ├── Checkout.jsx       # Checkout dedicado (Billing)
│       │   ├── Mensajes.jsx       # Mensajería interna
│       │   ├── Alertas.jsx        # Alertas pastorales
│       │   ├── Reportes.jsx       # Reportes de asistencia con export
│       │   ├── Comunicados.jsx    # Comunicados al equipo
│       │   ├── Discipulado.jsx    # Discipulado: lista, materiales personalizables y relaciones (tab de Grupos; rutas /discipulado y /consolidacion)
│       │   ├── AsistenteIA.jsx    # Chat IA pastoral
│       │   ├── ExcelIA.jsx        # Análisis de Excel con IA
│       │   ├── Configuracion.jsx  # Config iglesia + notificaciones
│       │   ├── GestionPermisos.jsx # Permisos por rol (legacy)
│       │   ├── ConfiguracionOrganizacion.jsx # Organización estilo Clerk — Miembros/Roles/Invitaciones/Sesiones
│       │   ├── Users.jsx          # Gestión de usuarios
│       │   ├── MiPerfil.jsx       # Mi perfil de usuario
│       │   ├── Historial.jsx      # Log de auditoría
│       │   ├── GodMode.jsx        # Panel dueño SaaS
│       │   ├── GodModeLogin.jsx   # Login GODMODE (/vault-login)
│       │   ├── PromoCodes.jsx     # Admin códigos promo
│       │   ├── Terminos.jsx       # Términos y condiciones
│       │   ├── Privacidad.jsx     # Política de privacidad
│       │   └── FAQ.jsx            # Preguntas frecuentes
│       ├── components/
│       │   ├── Layout.jsx         # Sidebar + mobile header + bottom nav + rail
│       │   ├── Menu.jsx           # Navegación + i18n (es/pt/en)
│       │   ├── Toast.jsx          # Notificaciones toast (global)
│       │   ├── Modal.jsx          # Modales reutilizables
│       │   ├── ProtectedRoute.jsx # Guard de autenticación y roles
│       │   ├── UpgradeGate.jsx    # Guard de plan/módulo
│       │   ├── BannerNotificaciones.jsx # Banner push opt-in
│       │   ├── BtnNotificaciones.jsx    # Switch iOS push
│       │   ├── BugReporter.jsx    # Botón flotante ? de reporte
│       │   ├── BusquedaGlobal.jsx # Búsqueda global
│       │   ├── CamaraFoto.jsx     # Captura de foto con cámara
│       │   ├── EmailVerificacion.jsx # Flujo verificación de email
│       │   ├── Icons.jsx          # Iconos SVG inline
│       │   ├── QRScannerNativo.jsx # Scanner QR (Capacitor)
│       │   └── TokenIglesia.jsx   # Input y admin de token de iglesia
│       ├── hooks/
│       │   ├── useNotificaciones.js  # Push subscription + test
│       │   ├── useOrientation.js     # Detección portrait/landscape
│       │   ├── usePlan.js            # Plan activo + módulos habilitados
│       │   └── useRealtimeQuery.js   # Polling con retry
│       ├── services/
│       │   └── api.js             # getApiUrl(), apiFetch(), getUser(), auth
│       └── utils/
│           ├── i18n-auth.js       # Traducciones auth (es/pt/en)
│           └── legal.js           # Emails, textos legales, versión
│
├── landing/
│   └── index.html                 # Landing pública (ruta /)
│
├── render.yaml                    # Config deploy Render
├── CLAUDE.md                      # Instrucciones de trabajo para IA
└── BITACORA.md                    # Estado real del proyecto (leer primero)
```

---

## Módulos del sistema

| Módulo | Ruta | Plan mínimo | Estado |
|--------|------|------------|--------|
| Dashboard (hub Resumen/Analytics/Vista Ejecutiva) | `/` | GENERAL | ✅ |
| Vista Ejecutiva (tab del Dashboard) | `/premium` → tab | GENERAL (admin) | ✅ |
| Personas | `/personas` | GENERAL | ✅ |
| Grupos (hub Discipulado/Árbol/Liderazgo) | `/grupos` | GENERAL | ✅ |
| Asistencia | `/asistencia` | CULTO | ✅ |
| QR Check-in | `/checkin` | CULTO | ✅ |
| Calendario | `/calendario` | CULTO | ✅ |
| Eventos | `/eventos` → `/calendario?vista=lista` | CULTO | ✅ redirect |
| Mensajes | `/mensajes` | ADMINISTRACION | ✅ |
| Alertas | `/alertas` | CONSOLIDACION | ✅ |
| Analytics (tab del Dashboard) | `/analytics` → tab | GENERAL | ✅ |
| Reportes | `/reportes` | CONSOLIDACION | ✅ |
| Consolidación | `/consolidacion` → Grupos tab Discipulado | CONSOLIDACION | ✅ |
| **Discipulado + Árbol + Red** | `/discipulado` `/mapa-grupos` → tabs de Grupos | CONSOLIDACION | ✅ |
| Comunicados | `/comunicados` | GENERAL | ✅ |
| Asistente IA | `/asistente-ia` | PREMIUM | ✅ |
| Excel + IA | `/excel-ia` | ADMINISTRACION | ✅ |
| Historial | `/historial` | ADMINISTRACION | ✅ |
| Ministerios | `/ministerios` | GENERAL | ✅ |
| Configuración | `/configuracion` | admin rol | ✅ |
| Permisos | `/permisos` | admin rol | ✅ |
| Usuarios | `/users` | admin rol | ✅ |
| Mi perfil | `/mi-perfil` | todos | ✅ |
| GodMode | `/vault` | GODMODE | ✅ |
| Finanzas | — | — | 🔒 oculto |
| Oración | — | — | 🔒 oculto |

---

## Roles

| Rol | Acceso |
|-----|--------|
| `PASTOR_GENERAL` | Admin completo de la iglesia |
| `PASTOR_CULTO` | Personas, grupos, asistencia, mensajes |
| `CONSOLIDACION` | Seguimientos, alertas, reportes, historial |
| `STAFF` | Operaciones diarias (personas, grupos, mensajes) |
| `LIDER` | Dashboard y vistas de solo lectura |
| `GODMODE` | Panel dueño SaaS (cross-tenant, solo dueño del producto) |

---

## Deploy

### Modo actual: Mac + Cloudflare Tunnel (`MODO_CLOUDFLARE_LOCAL`)

El backend corre en la Mac gestionado por **launchd** y Cloudflare Tunnel expone `localhost:4000` como `churchsystem.com.ar`.

**launchd** garantiza reinicio automático:
- Si el proceso Node cae → se levanta solo en 10 segundos.
- Si la Mac se reinicia → arranca automáticamente al loguear.
- Plist: `~/Library/LaunchAgents/com.churchsystem.backend.plist`
- El plist del backend no debe contener secretos: usa `scripts/run-backend-launchd.sh`, que carga `backend/.env` con permisos `600`.
- Cloudflare Tunnel también debe quedar bajo `launchd`: `pnpm setup:cloudflared`.
- El watchdog local revisa salud local y pública; si cae el backend reinicia `com.churchsystem.backend`, y si cae el túnel reinicia `com.churchsystem.cloudflared`.

```bash
# Instalar/reparar backend como LaunchAgent sin secretos en el plist
pnpm setup:backend

# Reiniciar el backend manualmente si fuera necesario
launchctl kickstart -k gui/$(id -u)/com.churchsystem.backend

# Instalar/reparar Cloudflare Tunnel como LaunchAgent
pnpm setup:cloudflared

# Reiniciar Cloudflare Tunnel manualmente si fuera necesario
launchctl kickstart -k gui/$(id -u)/com.churchsystem.cloudflared

# Ver logs en vivo
tail -f /tmp/church-back.log
tail -f /tmp/church-back-err.log
tail -f /tmp/church-cloudflared.log
tail -f /tmp/church-cloudflared-err.log
```

### Migrar a Render

La rama `master` se auto-despliega en Render cuando se hace push, pero el corte a Render solo se considera completo cuando `pnpm verify:prod:render` pasa sin errores.

**Regla crítica:** `frontend/dist/` está commiteado en git. Render sirve esos archivos directamente. Después de cada cambio de frontend:

```bash
cd frontend && pnpm build
cd ..
git add frontend/dist/
git add -A
git commit -m "tipo(scope): descripción"
git push origin master
```

Checklist de corte:
1. Crear/seleccionar el servicio `church-system` en Render.
2. Abrir el Blueprint: `pnpm render:blueprint-link` y entrar al link generado.
3. Copiar todas las variables `sync: false` de `render.yaml` desde el entorno anterior o gestor de secretos.
4. No fijar `PORT` manualmente en Render: el Web Service lo inyecta automáticamente.
5. Ejecutar un deploy manual y verificar logs hasta ver `GET /health` OK.
6. Ejecutar `RENDER_EXTERNAL_URL=https://<servicio>.onrender.com pnpm cutover:preflight`.
7. Configurar DNS en Cloudflare: `@` y `www` → `<servicio>.onrender.com` con proxy ON.
8. Ejecutar `pnpm verify:prod:render`.
9. Recién después, desactivar el túnel local como origen principal.

Rollback rápido:
- Restaurar en Cloudflare el CNAME hacia el túnel existente si Render falla.
- Confirmar que `cloudflared tunnel run church-system` está activo.
- Ejecutar `pnpm verify:prod` y revisar `/tmp/church-back-err.log`.

### Diagnóstico rápido de 502

```bash
pnpm diagnostico        # backend local, launchd, Cloudflare Tunnel y dominio
pnpm migration:env      # inventario seguro de variables para Render
pnpm render:diagnose    # estado puntual del candidato .onrender.com
pnpm render:blueprint-link # genera deeplink al Blueprint de Render
pnpm render:validate    # validación local de campos críticos de render.yaml
pnpm cutover:preflight  # valida candidato Render antes de tocar DNS
pnpm verify:prod        # salud pública actual
pnpm verify:prod:render # falla hasta completar el corte a Render
```

### Reset controlado para probar onboarding desde cero

El reset de cuentas es destructivo y por defecto corre en `dry-run`; preserva catálogos globales (`Rol`, `_prisma_migrations`, `promo_codes`, `subscription_plans`) y trunca datos tenant/cuentas/sesiones.

```bash
pnpm reset:accounts

# Ejecutar solo cuando se quiera borrar la data de cuentas de la DB configurada:
pnpm reset:accounts -- --execute --confirm RESET_ACCOUNT_DATA --allow-production

# Flujo completo de fábrica + QA (requiere QA_TEST_PASSWORD en el entorno):
QA_TEST_PASSWORD="tu-clave-qa" pnpm reset:factory:qa

# Smoke no destructivo: health + catálogo de planes/tarjetas
pnpm smoke:signup -- --dry-run

# Smoke completo: crea una iglesia/usuario de prueba y valida trial + billing + onboarding
pnpm smoke:signup
```

Después de un reset completo, ingresar por `/registro`, crear la primera cuenta y, si hace falta GodMode, volver a habilitar el dueño con `node scripts/make-superadmin.mjs <email>`.

### Cuentas QA / GodMode

El seeder crea cuentas de prueba por rol y por plan, sin guardar la contraseña en Git. Si no se pasa `--password`, genera una clave temporal y la imprime una sola vez.

```bash
pnpm seed:test-users
pnpm seed:test-users -- --password "clave-temporal-segura"

# Verificar logins QA + aliases + GodMode overview
QA_TEST_PASSWORD="clave-temporal-segura" pnpm verify:qa-access

# Auditoría objetiva completa con chequeo estricto de contraseña QA
QA_TEST_PASSWORD="clave-temporal-segura" pnpm audit:objective:qa

# Dar GodMode a un usuario existente con su contraseña actual
pnpm godmode:grant -- pastor@tuiglesia.com
```

Emails generados: `qa.godmode@churchsystem.test`, `qa.pastor.general@churchsystem.test`, `qa.pastor.culto@churchsystem.test`, `qa.consolidacion@churchsystem.test`, `qa.staff@churchsystem.test`, `qa.lider@churchsystem.test` y `qa.plan.*@churchsystem.test`.

---

## Convenciones de código

### Backend

```js
// Multi-tenant siempre + soft-delete
WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL

// Tablas: "PascalCase" | Columnas: "camelCase" | Params: $1 $2 $3

// Helpers
await pgOne(sql, params)   // → fila | null
await pgMany(sql, params)  // → array
await pgExec(sql, params)  // → void
```

### Frontend

```js
import { apiFetch } from '../services/api.js'   // nunca localhost:4000
import { toast }    from '../components/Toast.jsx' // nunca alert()
// Mobile-first: inputs ≥44px, cards en móvil, tablas en desktop
```

---

## QR Check-in

1. Admin genera QR desde `/checkin` para un culto
2. QR apunta a `/app/checkin/:cultoId/:token` — página pública separada, **sin login** para cualquier persona
3. Token = SHA-256(`QR_SECRET` + cultoId); token inválido → 403
4. Tres caminos en la pantalla pública:
   - **Ya estoy registrado/a**: solo nombre y apellido, con sugerencias de personas registradas y selección múltiple para familias (mismo apellido) confirmada de una vez
   - **Visitante**: solo nombre y apellido (teléfono opcional); crea la persona como `VISITANTE` si no existe
   - **Es mi primera vez**: nuevo integrante, con teléfono obligatorio
5. Tras confirmar: sugerencia de familiares relacionados (tabla `Familiar`) para registrarlos también, y botón **«Nuevo check-in»** para la siguiente persona (uso en puerta, tipografías grandes)
6. Para URL pública permanente: configurar `FRONTEND_URL` o la base URL en el panel de Check-in

---

## Desktop (edición local) — paquetes descargables

La app Electron (`desktop/` en este repo, payload en `../local-edition/`)
se distribuye como **Release de GitHub** (`v3.2.1-beta` en adelante), no por
GitHub Packages (pensado para npm/Docker, no para instaladores de usuario).

**Regla anti-arretraso:** el código fuente vive solo en este repo
(`frontend/`, `backend/`, `desktop/`). Los payloads de `../local-edition`
son artefactos generados: nunca se editan a mano.

```bash
# Sincroniza payloads + fuente desktop + versión (lee root package.json)
node scripts/sync-desktop-payloads.mjs

# Build completo: DMG Apple Silicon + Intel, ZIPs portátiles (macOS/Windows),
# smoke test real del DMG nativo (/health) y refresco de pacchetti-test/
# con SHA256SUMS.txt
scripts/build-desktop-local.sh
```

**En CI:** al pushear un tag `v*` a `valentinalvarezgg-system/Churchsystem`,
el workflow `desktop-release.yml` ensambla los payloads desde el repo
(`scripts/assemble-payload.mjs`: frontend compilado, backend con
dependencias de producción, Node 22.24.0 y PostgreSQL 16.16 descargados),
compila ambos DMG y publica los assets en la Release del tag.

> Los DMG no están firmados (identidad `null`): macOS puede pedir abrir con
> clic derecho → Abrir la primera vez. Los payloads no incluyen `.env`
> ni secretos (la primera ejecución crea la cuenta admin local).

---

## Alertas push

El servidor programa automáticamente `enviarAlertas()` a las 8:30 AM. Notifica:
- Cumpleaños del día
- Seguimientos vencidos
- Visitantes sin consolidar

---

## Backups

- **Neon:** backups automáticos nativos (activar retención ≥ 14 días)
- **Backup diario:** dump local en la Mac (`scripts/backup-local.sh`, launchd 06:00, retención 14 días) + copia automática a Cloudflare R2; restore verificado. El workflow `db-backup.yml` de GitHub quedó solo-dispatch para cuando la DB vuelva a ser remota (con guardia anti-localhost)

---

## Novedades v3.3.0

Correcciones de QA previas al lanzamiento:

- **Precios del registro siempre visibles**: `/mp/planes`, `/mp/catalogo` y `/plan/lista` salen con `Cache-Control: no-store` y las APIs ya no generan ETag (Express devolvía `304 Not Modified` y el fetch lo trataba como error). El registro pide sin caché, con timeout y 3 intentos automáticos, y mantiene el botón manual «Reintentar».
- **Registro**: campo de confirmación de email, código de verificación con aviso de fallo de envío y reintento, mensaje de error de precios con CTA deshabilitado hasta tener catálogo válido, ocultamiento del wizard y del botón «?» en rutas públicas (sin superposición a 375px).
- **Legales y facturación claros**: trial de 30 días y qué pasa al terminar sin pago (pasa a Free sin borrar datos), precios mensuales por país, pagos por MercadoPago/PayPal/Stripe/transferencia, baja a Free inmediata desde Configuración, cancelación de cobros recurrentes por soporte y eliminación de cuenta (desactivación inmediata, datos en 30 días, backups locales 14 días). Se corrigió la afirmación de «90 días» de Billing.

---

## Novedades v3.2.1-beta

Endurecimiento post-audit completo (Fases 0–3), sesión renovada y app nativa real en iOS/Android:

- **Seguridad**: check-in sin match por nombre (ya no sobrescribe datos de otra persona), QR con vencimiento por día de culto, refresh atómico anti-race, fuera las sesiones legacy en texto plano, webhook MP con monto verificado y fail-closed, CSP en enforce, y `NODE_ENV=production` en el runner (setup/devs cerrados en prod).
- **Sesión**: token de acceso solo en memoria (web) con refresh silencioso — sin cortes cada 15 minutos — y opción «Mantener sesión iniciada» (30 días vs 1). Logout con revocación en servidor.
- **Rendimiento**: caché de stats 30s, rate limits por usuario (nada de bloquear iglesias enteras por IP compartida), polling pausado con la tab oculta.
- **Respaldo real**: dump diario en la Mac (launchd) + copia a Cloudflare R2; restore verificado (la DB de producción es Postgres local: el backup de CI apuntaba a otra base).
- **App nativa**: iOS verificada en simulador e instalada en iPhone real (firma gratuita), Android con APK de firma estable; status bar/splash/iconos del sistema, háptics y build nativo con assets relativos. Vista Ejecutiva fusionada en Analytics con deltas correctos.
- **Tema claro** suavizado (menos brillo) y toggle sol/luna en el menú.

---

## Novedades v3.2.0-beta

### Nueva estructura (menos páginas, todo conectado)

- **Dashboard = hub único**: tabs **Resumen · Analytics · Vista Ejecutiva**. Las rutas `/analytics` y `/premium` abren su tab; el menú quedó solo con Dashboard.
- **Grupos = hub único**: tabs **Grupos · Discipulado · Árbol genealógico · Liderazgo**. Las rutas `/discipulado`, `/consolidacion`, `/mapa-grupos` y `/liderazgo` abren el tab correcto conservando sus roles/gates.
- **Datos unificados**: el mentor del pipeline crea la relación en el Árbol, el grupo del pipeline asigna membresía real, y «Ver en el árbol» abre el Árbol con la persona preseleccionada.
- **Vista Red**: grafo único de personas + grupos (arcos de discipulado, membresía y liderazgo) con zoom/pan/drag; clic en un nodo abre el CV/resumen de la persona o del grupo.
- **Calendario único** (Eventos redirige) y **Billing único** (Planes redirige a Billing/Checkout).
- **IA con un solo proveedor**: Groq gratis (`openai/gpt-oss-20b`), ya configurado en Configuración → IA con la clave de la iglesia.
- **Requisitos de discipulado personalizables**: se eligen en el paso 5 del wizard inicial y se modifican en Configuración → Pastoral → Discipulado (renombrar, reordenar, agregar, quitar).

### Check-in QR

- Página pública pulida con branding Tahoe (logo Nodo-C, tamaños grandes para leer de pie a ~1,5 m) y botón **«Nuevo check-in»** inmediato tras registrar.
- Opción **Visitante** rápida (solo nombre y apellido) junto a nuevo integrante y registrado con selección múltiple familiar.
- Un visitante nuevo se refleja al instante en el Dashboard (Visitantes y «+N este mes»).

### Correcciones de bugs y defectos

- **Scan QR caía en el login**: el redirect global ante 401 (sesión vencida) secuestraba la ruta pública; ahora `/checkin/…` está exenta.
- **Perfil «No encontrada»**: la columna `Persona.fotoUrl` no existía y rompía el perfil entero (500 disfrazado de no-encontrada); ahora se crea al primer uso y el front distingue error de carga.
- **WhatsApp en Alertas daba «Error»**: sin proveedor activo, el botón temporal abre el chat `wa.me` con el mensaje escrito (temporal hasta activar Meta/Twilio).
- **«Crear» no creaba el culto**: el nombre arrancaba vacío y el `required` HTML bloqueaba en silencio; además `GET /cultos` ignoraba el trial PRO y ocultaba los cultos creados.
- **Token de WhatsApp imposible de guardar** desde el panel (el form nunca lo enviaba) y campos `wa_*` que no cargaban; banner de estado ilegible en dark.
- **Trial ignorado** en `/plan/me` (el wizard reaparecía; `'1'` volvía como número por `JSON.parse`).
- **Calendario en carga infinita** (parámetro SQL salteado) y **Calendario/Eventos duplicados** ya unificados.
- **Excel IA**: detección de encabezados con filas de aviso, sinónimos y acentos, preview alineada con la importación, y limpieza de personas basura importadas.
- **Reportes**: el botón PDF descargaba HTML renombrado `.xlsx` — ahora PDF real (`pdfkit`), y la impresión ya no pierde los CSS de la app.
- **Dashboard/Organización/Check-in** migrados al sistema de tokens Tahoe: cero hex hardcodeados en esas páginas, iconos del sistema en vez de emoji, y contraste legible en claro/oscuro.
- **Donut de Estadísticas cortado** fuera del modal (grid sin `min-width:0`) y botones **−/+ del zoom invertidos** en la Red.
- **«Turno 0»** corregido a Turno 1 (solo etiqueta; los valores guardados no cambian).
- **Búsqueda global (⌘K) rompía la página** con `Icons is not defined` (import faltante); auditado todo el frontend para que no queden casos.
- **Tiles de OpenStreetMap bloqueadas (403)** en el mapa: reemplazadas (y luego la vista geográfica dio paso a la Red).

---

## Estado

**Versión:** 3.3.0
**Rama activa:** `master`  
**Producción:** `https://churchsystem.com.ar` vía Cloudflare Tunnel local (`MODO_CLOUDFLARE_LOCAL`)  
**Fuente de verdad del estado:** `/BITACORA.md`

---

## Licencia

Privado — Todos los derechos reservados  
© 2024-2026 Church System

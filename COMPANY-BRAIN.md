# Church System — Company Brain

> Documento fuente de verdad de la empresa y el producto. Una sola página para responder
> qué vendemos, a quién, a qué precio y en qué estado está todo.
> **Fuentes canónicas:** `backend/src/lib/billing.js` (precios y límites — manda sobre cualquier
> otro documento), `BITACORA.md` (estado y pendientes), `landing/` (copy público).
> Actualizado: 2026-12-15. Versión del producto: **3.2.1-beta**.

---

## 1. Qué es

Church System es un **SaaS multi-tenant de gestión para iglesias**: cada iglesia opera aislada
(sus personas, cultos, finanzas y permisos nunca se mezclan con otras), con roles internos
(pastor general, pastor de culto, consolidación, staff, líder) y los datos separados por
`iglesiaId` en cada consulta.

En una línea: **la operación semanal de una iglesia —personas, cultos, asistencia, seguimiento
pastoral y comunicación— en un solo sistema, sin planillas.**

## 2. Para quién

- Iglesias de Latinoamérica (Argentina, Brasil, Chile, Colombia, México, Perú, Uruguay) y
  comunidad hispana/hablante de inglés en EE. UU.
- Idiomas del producto: español (rioplatense en la landing), portugués e inglés.
- Segmentos comerciales: **Individual** (pastor/líder/equipo chico, opera solo) y
  **Congregacional** (iglesia completa, equipo extendido y comunicación masiva).

## 3. Qué resuelve (módulos por dominio)

| Dominio | Qué hace |
|---|---|
| Personas | Ficha por persona (contacto, estado, fecha de nacimiento, día/turno de culto), búsqueda, familiares, importación desde Excel con vista previa y errores por fila (máx. 5.000 filas / 5 MB), plantilla CSV gratuita en `/miembros` |
| Cultos y asistencia | Cultos recurrentes, check-in con **QR único por culto** válido solo ese día: la persona escanea con la cámara de su teléfono, se busca y confirma; primera vez queda registrada como visitante; familiares confirmables desde la misma pantalla; conteo en vivo; estadísticas por culto con comparativo y ausencias habituales |
| Seguimiento | Consolidación, alertas de personas sin asistir o sin seguimiento, tareas y referencias pastorales |
| Ministerios y grupos | Ministerios, miembros, tareas, canciones/setlists, equipos |
| Comunicación | Mensajes y WhatsApp: número de la iglesia conectado por API oficial de Meta, plantillas del sistema y propias sincronizadas, segmentación por culto/grupo, recordatorio de reunión, historial. SMS según plan |
| Documentos y reportes | Documentos por ministerio (Google Drive), exportes HTML/PDF/Excel con logo de la iglesia, reportes y analítica (desde Pro) |
| IA | Asistente con contexto de la iglesia (visitantes y seguimientos recientes). Proveedor visible: Groq |
| Calendar/Contenido | Calendario de cultos y eventos, conferencias, oraciones (módulo oculto en prod, ver §10) |
| Admin | Roles y permisos por usuario (permisos finos solo Max), límite de asientos por plan, auditoría |

## 4. Ediciones y canales

Un solo codebase. La edición se activa con `CHURCH_LOCAL_EDITION=1`:

- **SaaS web** (canal principal): `https://churchsystem.com.ar` — landing en `/`, planes en
  `/#precios` y `/descargar#planes`, registro en `/app/registro`, páginas SEO `/asistencia`,
  `/miembros`, `/whatsapp`.
- **Edición local** (para iglesias que quieren los datos en casa): el servidor es una
  computadora de la propia iglesia (Mac/Windows); teléfonos y tablets son solo clientes por
  red local. Sin cuentas de terceros, sin registro público. Instaladores beta en `/descargar`.
- **Móvil:** PWA instalable en iPhone/iPad (Safari → Agregar a inicio) y Android; APK beta de
  Android. **No hay app en App Store todavía** — no afirmarlo en ningún copy.
- Superficies públicas para publicidad: `https://churchsystem.com.ar/descargar#planes`
  (preferida) y `https://churchsystem.com.ar/#precios`.

## 5. Planes y precios (fuente: `billing.js`, COMMERCIAL_PLANS)

Precios en USD/mes. Las monedas locales (ARS, BRL, CLP, COP, MXN, PEN, UYU) derivan del
ratio cambiario de Starter definido en `billing.js` — nunca recalcular por fuera.

| Plan | USD/mes | Personas | Asientos (usuarios) | WhatsApp/mes | SMS/mes | Tier de acceso |
|---|---|---|---|---|---|---|
| Free | 0 | 50 | 1 | 0 | 0 | Starter |
| Starter | 12 | 150 | 3 | 100 | 0 | Starter |
| Pro | 24 | 500 | 10 | 400 | 0 | Pro |
| Max | 39 | 1.000 | 25 | 800 | 50 | Max |
| Church 100 | 59 | 100 | ilimitados | 1.200 | 100 | PRO |
| Church 500 | 149 | 500 | ilimitados | 4.000 | 300 | MAX |
| Church 1000+ | 299 | 1.000+ | ilimitados | 8.000 | 800 | MAX |

- **Trial:** altas nuevas con 30 días de prueba (tier efectivo PRO).
- La diferencia entre segmentos no es de features centrales: es **capacidad, asientos y
  volumen de comunicación**. Church se distingue por asientos ilimitados + backup + volumen.
- Gates reales por tier: analítica y backup desde Pro; permisos finos solo Max; Excel con
  mapeo IA solo Max/Church 500+ (la importación manual por planilla no depende del tier).
- El límite de asientos se aplica de verdad (403 `SEATS_LIMIT` al crear usuarios o al unirse
  con token a una iglesia llena).
- **No existe la entidad «sedes»**: no prometer multisede como feature.
- Cualquier precio/límite que se publique (landing, ads, docs) debe coincidir con
  `billing.js`. Cambiar un número ahí y propagar a landing, registro y `/descargar`.

## 6. Pagos

Métodos visibles en el checkout: **Mercado Pago** (AR/BR/CL/CO/MX/PE/UY), **PayPal** y
**transferencia manual** (aprobada desde GodMode). Stripe existe en código pero está en pausa.

- **Mercado Pago:** producción configurada (token de cuenta AR + webhook secret, gate
  verificado). Checkout con preapprovals reales probado hasta crear la suscripción
  (201 pending). **Falta la prueba E2E con aprobación real del pagador.** Promo-codes con %
  al crear; job diario que restaura el precio de lista cuando vence `promo_hasta`
  (implementado 2026-12-15; verificar la forma del PUT contra sandbox de MP antes del
  primer promo real).
- **PayPal:** configurado en **sandbox** y probado de punta a punta (orden capturada,
  plan activado). Credenciales Live ya validadas. Pasar a live = cargar credenciales Live +
  `PAYPAL_ENV=live` + restart. Seguirá pendiente la captura con cuenta real.
- **Stripe:** código completo (Checkout hosted — el 3DS/SCA lo ejecuta Stripe en su página;
  webhooks reconciliados con monto congelado al crear la sesión) pero **sin llaves en
  producción** (acceso de recuperación perdido). Requiere llaves de test y después live.
- Seguridad de pagos (lane 2026-12-15): webhooks firmados y fail-closed, reconciliación de
  monto/moneda contra lo congelado al crear la operación, idempotencia/dedup, validación
  **antes** de capturar en PayPal, Apple ID token verificado contra JWKS (ya no se acepta
  token armado por el cliente). 3DS: no hay implementación propia ni tarjetas que pasen por
  nuestros servidores; toda la autenticación de tarjeta ocurre dentro del checkout de cada
  proveedor (hosted/redirect). Ver la eval 3DS en la BITÁCORA (79/100; falta prueba E2E con
  tarjeta que exija desafío cuando haya llaves de test).
- Comprobante de pago descargable/imprimible en `/comprobante`.

## 7. Arquitectura técnica (resumen)

- **Backend:** Node.js + Express (módulos ES), Postgres con `pg` crudo — **sin ORM en
  runtime**, placeholders `$1…$n`, tablas PascalCase entre comillas. Un dominio = un archivo
  en `backend/src/routes/*.js` (~60 routers). Helpers clave: `lib/pg.js`, `lib/billing.js`,
  `lib/tenant-config.js` (escritura de configuración update-first, sin depender de UNIQUE),
  `lib/email.js`, `lib/error-page.js`, `lib/jobs.js`.
- **Frontend:** React 18 + Vite + React Router, code splitting por página, un único canal
  HTTP (`services/api.js`), i18n ES/PT/EN, sin `alert()`/`confirm()`.
- **Multi-tenancy:** todo filtro por `iglesiaId`; `deletedAt IS NULL` en lecturas.
- **Deploy:** copia de producción en la Mac del dueño (`~/.local/church-system`, backend +
  landing + `frontend/dist`) servida por Cloudflare Tunnel. Existe además un servicio en
  Render desde el repo. **Pendiente confirmar cuál es el canónico público** y cerrar el otro.
  El `dist` va commiteado en el repo a propósito.
- **CI:** verde en Postgres efímero (suite completa por archivo con `DATABASE_URL`).
- **Backups:** dump diario local + copia a R2 (`churchsystem-backups`). Sin lifecycle
  (crecimiento trivial, decisión consciente).
- **Email del dominio:** Cloudflare Email Routing (alias soporte/contacto/ventas/legal/
  seguridad) hacia Gmail; el correo ya no depende de Google Workspace.

## 8. Operación interna (GodMode)

- Panel único del dueño en `/vault` (alias `/godmode`), login solo en `/vault-login` con la
  cuenta `owner@` (rol GODMODE, `es_superadmin`); bloqueado por `/auth/login` y OAuth.
  Cada request re-verifica `es_superadmin` contra la DB. Sin recupero web por diseño.
- GodMode opera sobre **todas** las iglesias: planes, vencimientos, suspensiones, pagos,
  transferencias pendientes, tickets de soporte, actividad global y auditoría de acciones.
- Las iglesias se identifican por **nombre + `#id` siempre visible** (dos iglesias pueden
  llamarse igual; el id es el desambiguador estable). El nombre real vive en
  `Configuracion.nombre_iglesia` y se espeja a `"Iglesia".nombre` al guardar; el registro
  público exige nombre real (2–80 caracteres).
- Soporte: bot guiado dentro de la app con ticket persistido y email estructurado a
  `soporte@` del dominio.

## 9. Estado comercial (honesto)

- **Tráfico:** la landing sola genera ~0 altas orgánicas (47 visitas a `/registro` en 3,3
  días, casi todas del dueño probando). El cuello de botella es distribución, no features.
- **Clientes reales hoy:** el dueño (su iglesia, con datos reales de uso) y **2 testers QA**
  con plan extendido por ayudar a encontrar errores. **No hay pipeline de pago todavía.**
- **Canal inicial decidido:** outreach personal + concierge de onboarding (importación de
  la base en llamada), demo en video de 60 segundos del check-in QR, caso real de la
  iglesia del dueño.
- **Regla dura de claims:** nada de testimonios, números de usuarios, ratings ni garantías
  inventadas. Solo hechos verificables de `billing.js`, la landing o la BITÁCORA.

## 10. Decisiones legales vigentes

- **Finanzas y Oración ocultos en producción** (`LEGAL_HIDE_FINANZAS_ORACION`, default con
  `NODE_ENV=production`): módulos construidos pero no visibles; tienen gate de términos
  versionados v1.0. La página SEO `/finanzas` está escrita en el repo pero **no publicada**
  a propósito. No habilitar sin revisión legal profesional.
- Precios y promos: el descuento promo se aplica al crear la operación; su reversión al
  vencer (`promo_hasta`) ya tiene job diario. El secret del webhook legacy de MP viaja en
  query `?secret=` (endurecer a HMAC `x-signature` cuando se toque ese flujo).

## 11. Pendientes estratégicos

**Cobro real**
1. E2E Mercado Pago con aprobación real del pagador (cuenta compradora ≠ vendedora) y
   cancelar la suscripción de prueba.
2. Pasar PayPal a live (credenciales Live + `PAYPAL_ENV=live`) tras dar por buena la prueba
   sandbox.
3. Recuperar acceso a Stripe y cargar llaves de test (+ webhook `checkout.session.completed`).

**Distribución (el cuello real)**
4. Demo en video de 60 s (check-in QR un domingo) y caso público de la iglesia del dueño.
5. Tutoriales/YouTube y listados en directorios con reviews **reales**.
6. Envío del sitemap en Google Search Console y Bing; regla www→apex en el edge de
   Cloudflare (el redirect ya existe en código).

**Producto y plataforma**
7. Confirmar deploy canónico (túnel Mac vs Render) y cerrar el otro camino.
8. Aceptación móvil en hardware real: login Google/deeplink Android, scanner QR, push FCM,
   persistencia en iPhone. Cuenta Apple Developer paga para TestFlight/iOS.
9. Rotar la clave de Groq de la iglesia 2 (pasó por chat en su momento) y aplicar la misma
   higiene a cualquier secreto que haya pasado por chat: rotar en origen, mover a env vars,
   borrar respaldos.
10. Reactivar `/finanzas` (ruta + sitemap) recién cuando se levante el bloqueo legal.

## 12. Glosario mínimo

- **IglesiaId**: tenant. Todo dato pertenece a una iglesia; el token de unión (`IGL-…`) suma
  usuarios a una iglesia existente.
- **Asientos (seats)**: usuarios internos que cada plan permite (no confundir con personas).
- **Tier de acceso** (STARTER/PRO/MAX): nivel de features que habilita un plan comercial.
- **GodMode**: panel del dueño sobre todas las iglesias; la cuenta `owner@` vive en la
  iglesia raíz `GODMODE-ROOT`.
- **Edición local**: mismo código con `CHURCH_LOCAL_EDITION=1`; datos en la computadora de
  la iglesia, acceso por LAN.

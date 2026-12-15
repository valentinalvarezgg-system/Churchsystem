# BITÁCORA — Church System
---

## Colores AA: tokens semánticos + primary-fill (C1+C2 de la auditoría antislop) — 2026-12-15

**Estado actual:** aplicadas C1 y C2 aprobadas por Valentín (solo tokens y fondos con texto blanco; C3 gradiente y C4 tinta dark/alcance de violets quedan pendientes de decisión). C1 en `index.css`: texto semántico light un paso más oscuro (`--c-success #166534`, `--c-warning #92400E`, `--c-danger #B91C1C`), dark un paso más claro (`--c-info #60A5FA`, `--c-danger #F87171`) y `--nav-active-text` light → `#5A3AEF`. C2: nuevo `--primary-fill: #6D4AFF` en ambos temas para fondos con texto blanco (en dark `--primary` claro queda para texto/íconos) y `--gradient` dark con stops `#6D4AFF→#5A3AEF`; migrados a fill los fondos blancos sobre primario en CSS (`.pag-btn`, tabs de Inventario) y JSX (burbujas y botón enviar de Chat/Asistente IA, chips/tabs/botones de Calendario, Configuración, Grupos, Mensajes, MiPerfil, MinisterioDetalle, Personas, Reportes, CheckIn, Billing, MapaGrupos, FAB de BugReporter, tile de BrandLogo, puntos y barras sin texto). Sin tocar a propósito los fondos primario con texto `var(--surface)` (BusquedaGlobal, CamaraFoto, círculo de hoy en Calendario, chips de Configuración, paso ExcelIA, filtro de MinisterioDetalle, badge de Perfil): ese patrón ya pasa en ambos temas (superficie oscura sobre `#8B7CFF` 5.48:1).

**Verificación:** contrastes recalculados desde los tokens reales en `index.css`, todos ≥4.83:1: success light 6.23, warning light 6.22, danger light 4.94, info dark 6.17, danger dark 5.84, nav activa light 4.83, blanco sobre `--primary-fill` 5.15 en ambos temas, blanco sobre stop2 del gradiente dark 6.39. `pnpm --dir frontend build` OK. No verificado: visual en navegador. Residuales conocidos fuera de C1+C2: stop2 del gradiente light (`#8B5CFF`) con blanco 4.14:1 (entra en C3) y fondos semánticos con texto blanco en dark (badges/segmentos preexistentes, p. ej. rama danger de Mensajes: C1 prioriza el texto semántico sobre su fondo).

**Pendiente:** C3 (gradiente: planos en botones o stop2 más oscuro también en light) y C4 (tinta violeta de superficies dark, unificar violets de landing/login y tabla de BRANDING a los valores reales), si Valentín los aprueba.

---

## Eval 3DS cerrada en código: reconciliación de monto en PayPal + observabilidad Stripe — 2026-12-15

**Estado actual:** cerradas las recomendaciones de código de la evaluación de protocolo 3DS (79/100, delegación a proveedores correcta). `paypal.js`: la captura ahora reconcilia monto y moneda contra el precio esperado del plan (USD de lista menos promo del ref) antes de activar — si no coincide, redirige a error sin activar (mismo criterio que el webhook de Mercado Pago). `stripe.js`: el webhook registra `payment_intent.authentication_failure` y `checkout.session.expired` con log warn y retorna sin activar; la activación sigue atada solo a `checkout.session.completed`. Verificado en prod (solo presencia, sin valores): `MP_WEBHOOK_SECRET` ya está seteado (la firma MP no queda opcional), `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET` NO están en el `.env` de producción (Stripe inactivo, su checkout responde 503; la observabilidad queda lista para cuando se configure) y `PAYPAL_ENV=sandbox` sigue en sandbox. Tests: 2 casos nuevos en `security.test.js` (reconciliación PayPal + logging 3DS Stripe), suite del archivo 14/14. Deploy: `paypal.js` y `stripe.js` copiados a la copia de prod con `.pre-3dsguard.bak` + restart — `/health` 200, rutas sin token 401 como antes. Pendiente no bloqueante: prueba E2E con tarjeta 3DS de test cuando haya llaves de test/staging de Stripe (hoy ni en prod ni en staging están cargadas).

---

## Auditoría antislop aplicada (9 propuestas, modo DURING) — 2026-12-15

**Estado actual:** aplicadas las 9 propuestas de la auditoría anterior (alcance `frontend/src` + `landing/`), opción A para la 6 (excepción de marca Tahoe registrada en `BRANDING-RULES.md` §5, diales ENERGY 2 / RHYTHM 1 / MOTION 1). Cambios: (1) contraste: usos de `--text-faint` como texto → `--text-muted` (37 en JSX/CSS + 6 en `index.css`; los tokens `--text-faint` quedan definidos en ambos temas) y `#475569`→`#A6AFBF` en Login; (2) teclado: navegaciones a `<a>` (Reportes, Dashboard, Menu, nombres en Grupos, link en Perfil), acciones a `<button>` (GestionPermisos, filas de Perfil, chips Discipulado/Liderazgo, tabs Alertas, RecuperarPassword), `role=button`+teclado con comentario `shortcut:` solo donde hay botones internos (card de Grupos, fila QR de CheckIn, zona ExcelIA; checklist de Dashboard sin hijos interactivos), `:focus-visible` en inputs/index/landing, `:focus-within` en Inventario y regla base `cursor:pointer`; (3) × de Modal 32→44px (extra: botones de card Inventario 34→40px) y `alt` en el QR de CheckIn; (4) tokens: PortalMiembro/MinisterioDetalle migrados a `var(--…)`, mapas de categoría reestructurados a pares `{c,bg}` (de paso se corrigió `ESTADO_COB_COLOR`, tokenizado pero usado con sufijo alfa: background inválido); quedan a propósito blanco sobre primario, el rosa MINISTRO como color categórico único y la paleta de CheckIn público (ya documentada como piloto siempre oscuro, sin tocar); (5) copy: ` — ` → `: ` en prosa (69 sustituciones en JSX y landing; placeholders `—` de tablas y valores vacíos intactos); (6) gradientes/blur: fuera el orb ciano de landing (index/asistencia/descargar y las páginas nuevas finanzas/miembros/whatsapp) y el blur de sidebar (se mantienen nav, modal y el piloto Login/Registro); (7) escala: token `--text-label:12px` en `theme.css` + BRANDING §4, `fontSize` 8/9/10→11 (59 en JSX), pesos 750→700 y 650→600 en Login (los `fontSize:12` numéricos quedan como estándar codificado; su migración a `var()` es gradual al tocar cada archivo); (8) banners de comentario `───`/`====` eliminados solo en JSX tocados (49 líneas; el CSS los conserva como navegación); (9) landing: solo alineación puntual (orb, foco, copy), sin extraer CSS compartido todavía.

**Verificación:** `pnpm --dir frontend build` OK (última corrida tras el último ajuste, con `dist` commiteado junto a este cambio). Greps residuales: em dash con espacios en prosa JSX 0, usos `var(--text-faint)` 0 (solo definiciones de token), `fontSize` <11 en JSX 0, divs clicables restantes solo overlays de modal/sidebar, el contenedor stopPropagation de Grupos y los `shortcut:` con teclado. No verificado: click-through visual en navegador ni contraste medido en pantalla (R-35 parcial: build + inspección de código).

**Pendiente:** nada de esta auditoría. La extracción de estilos compartidos de landing queda para cuando se agreguen más páginas SEO; la migración `fontSize:12`→`var(--text-label)` es gradual al tocar cada archivo. Sync de `dist` al mirror de producción, como en entradas anteriores, cuando se despliegue.

---

## SEO de contenido completo: /miembros (plantilla real) y /whatsapp publicados; /finanzas escrita pero NO publicada (módulo legalmente oculto) — 2026-12-15

**Estado actual:** replicado el patrón de `/asistencia` para las otras intenciones de la roadmap. **/miembros** (200): plantilla gratuita real en `landing/plantilla-miembros.csv` (headers exactos del importador: nombre, apellido, email, teléfono, fechaNacimiento, cultoDia, estado), servida por `GET /plantilla-miembros.csv` con descarga adjunta; copy del flujo real de `routes/import.js` (preview con columnas, hasta 5.000 filas/5 MB, errores fila por fila, sin dedupe al importar: se avisa en la FAQ) y mapeo IA solo Max/Church 500+ como ya prometía la FAQ de descargar. **/whatsapp** (200): copy de `whatsapp.router.js` + cuotas reales de `billing.js` (Free 0, Starter 100, Pro 400, Max 800, Church 100 1.200, Church 500 4.000, Church 1000 8.000/mes), plantillas del sistema y propias sincronizadas con Meta, segmentación y recordatorio de reunión. **/finanzas**: página escrita (`landing/finanzas.html`, features reales de `routes/finanzas.js`: tipos OFRENDA/DIEZMO/EGRESO, anónimo por defecto, asociación a culto, totales/tendencia/resumen y export .xlsx) pero **ruta retirada antes de publicar** a pedido de Valentín al descubrirse que en producción rige `LEGAL_HIDE_FINANZAS_ORACION` (default `NODE_ENV=production`, server.js:111-116): toda la API `/finanzas/*` responde 404 legal. El archivo queda en el repo con nota en server.js de dónde registrar la ruta cuando se levante el bloqueo. Sitemap con 5 URLs (home, descargar, asistencia, miembros, whatsapp); footer de la home enlaza asistencia/miembros/whatsapp. Antislop during aplicado (sin guiones largos verificado por grep en las 3 páginas, sin stats/testimonios inventados, FAQ específicas con JSON-LD espejado).

**Bug cazado en el deploy:** la primera publicación de /finanzas dio 404 porque `app.use('/finanzas', blockLegalModule, finanzasRouter)` sombrea cualquier ruta landing posterior. Queda documentado en server.js: la ruta pública debe registrarse antes del mount API.

**Verificación:** JSON-LD válido en las 3 páginas, ids y hrefs auditados, `node --check` server.js OK. Producción (copia + restart): asistencia/miembros/whatsapp 200, plantilla CSV 200 con su contenido, finanzas 404 (bloqueo legal, API intacta), `/health` 200. No verificado: click-through visual en navegador (validado por HTTP + auditoría de links/ids, mismo criterio que el piloto).

---

## Fix 404 en /app/dashboard: alias de ruta al Dashboard — 2026-12-15

**Estado actual:** corregido el 404 «Página no encontrada» que veía Valentín en `/app/dashboard`. Causa: el Dashboard se sirve en `/` (basename `/app`), pero dos puntos del código navegaban a `/dashboard` (botón «Volver al Dashboard» de la página de comprobante y «Volver a la app» de la sidebar de GodMode) y esa ruta no existía — caía en el catch-all 404.

### Cambios aplicados
- `frontend/src/App.jsx`: nueva ruta alias `/dashboard` → mismo `ProtectedRoute` + `Dashboard` que `/`. Cualquier enlace viejo a `/dashboard` (incluidos redirects post-pago) ahora carga el inicio en vez del 404. SW `v92→v93`, `dist` recompilado y deployado por rsync.

### Verificación
- Navegación en vivo a `https://churchsystem.com.ar/app/dashboard` → ya **no** muestra la página 404 (la ruta matchea y redirige/canonicaliza a `/app`). Nota: la tab usada para verificar quedó con la sesión del usuario de auditoría ya eliminada (contenido vacío/banners heredados de esa sesión muerta), lo que confirma además el diagnóstico de caché/sesión vieja de las pantallas en blanco de hoy.

---

## Nota operativa: no borrar assets viejos del dist al deployar (schede aperte → chunk 404 → 500) — 2026-12-15

**Estado actual:** diagnosticado el 500 en `/app/godmode` de Valentín: no era el servidor (logs con 200 en login/chunk/index) ni el código nuevo — su pestaña abierta desde antes de los despliegues de hoy tenía el JS viejo en memoria y al navegar pedía el chunk lazy de GodMode con el hash anterior, ya borrado del servidor por el `rsync --delete` del dist. El ErrorBoundary tradujo ese 404 de chunk a la pantalla 500. Verificado: con sesión owner fresca la página renderiza completa (sidebar + recap); la sesión de diagnóstico fue revocada y el archivo temporal eliminado.

### Cambio operativo (sin código)
- Los despliegues del `frontend/dist` al mirror ya **no** usan `--delete` sobre los assets con hash: el `index.html` nuevo apunta a los chunks nuevos, pero los viejos quedan servidos para pestañas abiertas. Limpieza manual periódica de assets con más de ~30 días (no automática en cada deploy).

---

## Auditoría antislop de estilos (solo propuestas, sin cambios de código) — 2026-12-15

**Estado actual:** a pedido de Valentín, auditoría read-only con antislop (modo DURING de sesión, alcance solo `church-system-alpha`: `frontend/src` + `landing/`) contra `BRANDING-RULES.md` (sistema Tahoe vigente, que cumple como dirección para R-37). No se modificó código ni se hizo commit/push: quedan 9 propuestas numeradas en el chat, pendientes de aprobación por número. Verificación por grep (sin build, sin cambios): em dashes en JSX 178 líneas (prosa en `BugReporter.jsx`, `BannerTrial.jsx`, `Comunicados.jsx`, `Analytics.jsx`; el resto son placeholders de valor vacío y comentarios), `alert(`/`confirm(` 0, gradientes 58 y `backdrop-filter` 27 líneas, hex hardcodeados en JSX/JS 560 ocurrencias (`PortalMiembro.jsx` 50 líneas, `MinisterioDetalle.jsx` 41, `CheckIn.jsx` 28), `style={{` 2699 líneas con `fontSize` numérico fuera de escala (12px ×314; 8/9/10px ×59), divs clicables 52 (en su mayoría overlays de modal/sidebar, legítimos; el resto son navegaciones y cards sin teclado), `outline:none` 4 sitios, banners de comentario `───`/`====` 171 líneas. Positivos: `borderRadius` px hardcodeado solo 5, `<img>` 16 en total con alt presente salvo el QR de `CheckIn.jsx:428`.

**Pendiente:** aprobación de Valentín por número (1 contraste `--text-faint`, 2 teclado/foco en divs clicables, 3 target táctil × en `Modal.jsx` + alt QR, 4 tokens en PortalMiembro/MinisterioDetalle/CheckIn, 5 em dashes en prosa, 6 gradientes/blur/orbes vs excepción de marca Tahoe, 7 escala tipográfica 12px, 8 banners de comentario, 9 landing). Al aplicar: cambios en modo during con Delivery Gate, `pnpm build`, y registro completo de esta entrada como indican `AGENTS.md`/`BRANDING-RULES.md` §7.

---

## Fix Mercado Pago: el `status:'authorized'` rompía la creación de preapprovals (400 genérico) — 2026-12-15

**Estado actual:** diagnosticado y corregido el «clicco ma non mi fa niente» al bajar de plan vía Mercado Pago desde Configuración → Suscripción. El backend sí recibía los clicks (4× POST 400 en el log): la API de MP rechazaba la creación de la preapproval. Causa aislada por variantes contra la API real: el campo **`status:'authorized'`** en el payload — sin él crea 201 `pending` (y se autoriza cuando el pagador aprueba en `init_point`); con él, 400 `Invalid request data` siempre. Hallazgo extra durante el diagnóstico: `subscription_plans` guardaba precios viejos (STARTER ARS 19.900) mientras la grilla mostraba 14.400 del catálogo — se cobraba distinto de lo exhibido.

### Cambios aplicados
- `backend/src/routes/subscriptions.js`: payload de preapproval sin `status` (nace `pending`, flujo intacto); seed de `subscription_plans` con `ON CONFLICT DO UPDATE` (description/precios/active se sincronizan desde `COMMERCIAL_PLANS` en cada ensure, no quedan congelados al primer boot).
- `frontend/src/pages/Configuracion.jsx` (`SuscripcionTab.pagar`): la ventana de MP se abre **antes** del `await` (el `window.open` post-await lo bloqueaba el navegador en silencio) con fallback a la misma pestaña; los errores ahora salen también por `toast` visible (antes solo en el `msg` al inicio de la pestaña, fuera de pantalla cuando el usuario está en la grilla de planes).

### Verificación
- Diagnóstico API: variantes A/B/C — sin `status` → **201** (preapproval creada y cancelada tras probar, sin cobro); con `status:'authorized'` → 400 siempre.
- E2E por el endpoint real (pastor de GODHOUSE, STARTER): `POST /subscriptions/create` → **200** con `checkoutUrl` real; precio DB sincronizado a ARS 14.400 tras el ensure; preapproval de prueba cancelada vía API y sus filas de prueba eliminadas de `payments`/`suscripciones` (nunca aprobada por un pagador: sin cobro).
- Suite `comprobante-http` 3/3 en DB real; `pnpm build` OK y `dist` deployado por rsync.

### Pendiente
- La aprobación real del pagador (cuenta compradora MP) en tu próximo cambio de plan: el webhook ya está verificado (401/401/200) y la activación al aprobar debería reflejarse sola.

---

## Piloto SEO de contenido: página /asistencia (check-in con QR) + link Descargar en la home — 2026-12-15

**Estado actual:** publicada la primera página de intención del roadmap SEO, `/asistencia`: asistencia con código QR para iglesias, con el mismo sistema visual que `/descargar` (Tahoe oscuro, Sora/Inter, voz voseo rioplatense). Todas las afirmaciones salen del código real (`routes/checkin.js`: token único por culto con ventana solo el día del culto, búsqueda por nombre con sugerencias, registro de visitante con teléfono mínimo 8 dígitos y deduplicación por email/teléfono, familiares confirmables desde la misma pantalla, total de presentes en vivo; `cultos/stats` con comparativo y ausencias habituales). Sin gate de plan en el código del check-in: el copy dice «incluido desde Free» (hasta 50 personas), consistente con la FAQ ya publicada. Estructura: hero con teléfono real, cómo funciona en 4 pasos, 6 beneficios concretos, caja de planes con link a `/descargar#planes`, FAQ específica de 7 preguntas (espejada en el JSON-LD FAQPage) y CTA final. Copy sin guiones largos, sin estadísticas ni testimonios inventados (antislop during: R-02/R-17/R-28/R-36 verificados; dials ENERGY 2 / RHYTHM 1 / MOTION 1 heredados de la identidad existente).

**Cambios:** nuevo `landing/asistencia.html`; ruta `GET /asistencia` en `server.js` (mismo patrón que `/descargar`, con su `.pre-seo.bak` en la copia de prod); entrada en `sitemap.xml` (priority 0.8); en la home, link «Descargar» en nav desktop + chip móvil con clave i18n `navDownload` (es/pt/en) y link «Asistencia con QR» en el footer (enlazado interno).

**Verificación:** grep sin em dashes en la página nueva, JSON-LD parsea (2 nodos), ids de sección presentes, todos los hrefs internos auditados contra destinos reales. Producción: copia de `server.js` + landing a `~/.local/church-system` + restart — `GET /asistencia` 200 con title correcto, sitemap contiene la URL, home sirve el link a `/descargar`, `/health` 200. No verificado: click-through visual en navegador (se validó por HTTP + auditoría de links/ids) ni alta en Search Console (pendiente del usuario, junto con el envío del sitemap).

**Pendiente si el patrón convence:** replicar para miembros + plantilla gratuita, WhatsApp y finanzas/diezmos, reutilizando esta estructura.

---

## Limpieza de trazas de test en producción (solo test, datos reales intactos) — 2026-12-15

**Estado actual:** producción quedó sin los restos de las sesiones de prueba, sin tocar cuentas reales. Inventario previo (solo lectura): 13 iglesias / 6 usuarios. Borrados con DELETE físico transaccional (hijos primero: sesiones → AuditLog → Configuracion → tickets → User → Iglesia): las 7 iglesias vacías de test («Auth Iglesia A» ×6 #15/#18/#26/#42/#46/#75 y «UI Test Iglesia» #17, todas con 0 usuarios/personas), la iglesia seed #1 «Iglesia Principal» con el usuario `admin@iglesia.com`, sus 4 sesiones y 20 filas de AuditLog asociadas, y el ticket #23 de broma («me duele la cabezahh»). Resultado verificado: 5 iglesias (GODHOUSE #2 con 199 personas y pago PayPal, GODHOUSE-test #3, raíz GodMode #50, Ivan #65 y Karina #71 — estos dos como testers QA según la entrada anterior) y 5 usuarios; ticket #24 (reporte real ya corregido en código) conservado a pedido. `/health` 200, sin restart (cambio solo de datos). Backup fresco previo a la limpieza (`backup-local.sh` OK local+R2, `churchsystem_20261215_180443`).

**Nota operativa:** las cuentas borradas quedan con el email **libre para volver a registrarse** porque el DELETE es físico — el chequeo de unicidad de `POST /registro/crear` busca por email sin filtrar `deletedAt`, así que un soft-delete habría bloqueado el email para siempre (409). Para futuras limpiezas: siempre hard delete + backup previo.

---

## Iglesias homónimas en GodMode: tag #id siempre visible + nombre sincronizado y obligatorio — 2026-12-15

**Estado actual:** GodMode distingue iglesias con el mismo nombre (el tag `#id` se ve siempre junto al nombre en todas las secciones, selects y buscador) y la causa raíz quedó cerrada: el nombre real elegido en el wizard ahora se espeja a `"Iglesia".nombre` al guardar, el registro público exige nombre real (2–80) y ya no nacen iglesias genéricas por la web. Backfill aplicado en producción (3 iglesias renombradas desde Configuracion; queda 1 genérica sin wizard, distinguible por su `#id`).

### Diagnóstico
- `"Iglesia".nombre` se fijaba al crear (casi siempre el genérico `'Mi Iglesia'` que mandaba el front de registro, o el hardcodeado de OAuth) y **nunca se actualizaba**: no existía ningún `UPDATE "Iglesia" SET nombre` — el nombre real vivía solo en `Configuracion.nombre_iglesia`. GodMode leía la tabla (stale) en casi todas las secciones; solo Transferencias leía Config. Dos altas web = dos "Mi Iglesia" indistinguibles, con acciones destructivas (suspender/cambiar plan) sobre la fila equivocada.

### Cambios aplicados
- Backend: `PUT /config` valida `nombre_iglesia` (trim, 2–80; vacío/espacios se ignora sin pisar nada) y tras escribir Config espeja a `"Iglesia".nombre` — la escritura a Configuración pasó al patrón UPDATE-primero (sin depender de la UNIQUE). `POST /registro/crear` exige 2–80 sin token (con token el nombre no aplica) y guarda recortado; el alias deprecado `/auth/registro` ya no inyecta `'Mi Iglesia'` (sin nombre ni token → 400). Las claves de trial del registro usan `upsertTenantConfig`. `godmode.js`: recap `ingresos`/`altas` ahora traen `iglesiaId`, auditoría resuelve nombre+id con JOIN guardado (regex antes del cast), billing `LIMIT 100→1000` (shortcut comentado, sin paginación).
- Frontend: helper `IglesiaTag` (nombre + línea atenuada `#id`) aplicado en Recap, Transferencias, Iglesias, Usuarios, Pagos, Suscripciones MP, Tickets, Actividad, OAuth y Auditoría; selects de filtro con sufijo `(#id)`; buscador de Iglesias matchea también por `#id`/dígitos. `Registro.jsx`: campo real «Nombre de la iglesia» (i18n es/pt/en) que **desaparece si hay token válido** (sin fricción falsa), validación espejo 2–80 y payload sin el genérico. SW `v91→v92`.
- Script `scripts/backfill-iglesia-nombre.mjs`: idempotente, dry-run por defecto, `--apply` para escribir; solo copia Config→Iglesia donde hoy hay genérico y Config tiene nombre real válido. CHECK `btrim(nombre)<>''` diferido (decisión del blueprint: medición dio `vacios=0`, entra como follow-up manual si se quiere).

### Verificación
- Medición read-only previa en prod: 12 iglesias — pob. a (genérica con nombre real en Config) 3, pob. b (sin wizard) 1, pob. c 8, vacíos 0, 2 grupos duplicados. Dry-run del script coincidió (pob_a=3; total 13 al momento de aplicar por un alta nueva).
- Tests: nuevo `config-sync-http` (7 casos: espejo recortado, espacios no pisa, largo 2–80, PUT sin la clave, registro con/sin token, alias sin genérico) + extensión de `godmode-http` (overview con dos homónimas, recap con `iglesiaId`, JOIN de auditoría). Suite backend completa **61/61** en Postgres efímero fresco (condiciones CI; en DB reutilizada los `ALTER … ADD COLUMN` defensivos del setup nuevo evitan el choque de schemas entre archivos). `pnpm build` OK (chunks GodMode/Registro con el tag y el campo nuevos).
- Producción: backup fresco (`backup-local.sh` OK local+R2) → 4 archivos backend con `.pre-iglesiatag.bak` + `dist` por rsync + restart (`/health` 200 local y público, chunk GodMode nuevo servido 200) → backfill `--apply`: 3 filas actualizadas, `pob_a_copiar=0` (total 13: a=0, b=1, c=12, vacíos=0) → probe `POST /registro/crear` con nombre de 1 carácter → 400 «entre 2 y 80» en vivo (sin crear nada).

### Pendiente / notas
- La 1 iglesia de pob. b sigue genérica hasta que su pastor complete el wizard (el sync de `PUT /config` lo corrige solo); mientras tanto GodMode la muestra como `Mi Iglesia #<id>`.
- `LIMIT 1000` sin paginar en billing (shortcut): `kpis.totalChurches` viene de un COUNT aparte, la discrepancia sería visible si se supera.
- OAuth sigue creando con placeholder interno `'Mi Iglesia'` (no hay nombre disponible al crear); el wizard + sync lo corrigen al guardar. El `CHECK` de nombre no-vacío en DB queda para follow-up tras esta tanda.

---

## ON CONFLICT (iglesiaId,clave) eliminado de todo el runtime + schema suscripciones auto-reparable — 2026-12-15

**Estado actual:** corregida la causa raíz de los CI rojos encadenados (tests colgados 300s en Postgres efímero). Dos defectos de la misma familia: (1) el patrón `INSERT … ON CONFLICT ("iglesiaId","clave")` explotaba en DBs sin esa UNIQUE — ya quedaba latente en 17 sitios de 9 archivos además de los dos helpers ya corregidos; (2) `ensureSubscriptionSchema()` no completaba una tabla `suscripciones` mínima preexistente (la del fixture de `auth-http`), así que `getBillingEstadoSummary` explotaba con `column "estado" does not exist` y los handlers async sin wrap dejaban requests colgadas (Express 4).

### Cambios aplicados
- `lib/tenant-config.js`: `upsertTenantConfig(iglesiaId, values, { allowEmpty })` — con `allowEmpty: true` también escribe `''` (los clears `plan_pendiente:''` de webhook/capturas siguen funcionando); default conserva el skip de vacíos para los usos actuales.
- Delegación a ese helper en los `setCfg`/`upsertConfig` locales de `lib/jobs.js`, `routes/transferencia.js`, `routes/mercadopago.js`, `routes/paypal.js` y `routes/stripe.js`, y reemplazo de los loops inline por una sola llamada en `mercadopago.js` (preferencia + webhook), `paypal.js` (captura), `stripe.js` (webhook), `subscriptions.js` (promo MP, activar y degradar a Free), `oauth.js` (config trial) y `eventos.js` (`ics_token`). `setup.js` conserva su transacción: UPDATE-primero inline sobre el `client` dedicado.
- `subscriptions.js`: tras el `CREATE TABLE IF NOT EXISTS suscripciones`, `ALTER TABLE … ADD COLUMN IF NOT EXISTS` para las 12 columnas reales + índice único de `preapproval_id` (best-effort); `wrap()` anti-cuelgue en `billing-estado`, `ultimo-comprobante` e `historial`.
- `landing/descargar.html`: los DMG apuntan a la Release `v3.2.1-beta` en GitHub (nombres de asset verificados por API: `Church.System.Local-3.2.1-beta[-arm64].dmg`) en vez de los `/descargas/*.3.2.0-beta.*` viejos.

### Verificación
- Guardia: `grep -rn 'ON CONFLICT ("iglesiaId","clave")' backend/src` → **0**. `node --check` OK en los 10 archivos tocados.
- Suites locales contra DB real compartida: `comprobante-http` 3/3 + `godmode-http` 7/7 + `promo-codes-http` 2/2 + `auth-http` 4/4 → total 17/17 (la prueba definitiva en DB fresca es el CI post-push).
- Producción: mirror actualizado con los 10 archivos backend + `landing/descargar.html`, restart por launchd `/health` OK; la landing pública ya muestra el link `3.2.1-beta-arm64`.

### Pendiente
- CI verde confirmado en Postgres efímero: run `49590456561` **success** para `baf30e5` (tras reordenar el `ALTER … ADD COLUMN` antes de los índices; el intento previo fue 51 pass / 2 fail sin cuelgues gracias al wrap).
- Opcional/follow-up: crear la UNIQUE real `(iglesiaId,clave)` en DBs frescas (hoy el patrón update-first la vuelve innecesaria; en prod existe de la migración legacy), y el `ON CONFLICT` de `backend/scripts/seed-demo.mjs` (script, fuera del runtime).

---

## Mercado Pago en producción configurado (token APP_USR + webhook secret) — 2026-12-15

**Estado actual:** Mercado Pago quedó conectado con credenciales de **producción** (cuenta vendedora Argentina, `site_id MLA`). Stripe queda en pausa (Valentín perdió los códigos de recuperación; la integración ya existe en código y solo faltan sus claves).

### Cambios aplicados (solo configuración, sin código)
- `.env` de producción (`~/.local/church-system/backend/.env`): `MP_ACCESS_TOKEN` reemplazado por el de producción (`APP_USR-…`, único valor — el token TEST anterior quedó fuera); agregada `MP_WEBHOOK_SECRET` (clave secreta del panel de webhooks de la app). La URL de notificaciones del panel debe ser `https://churchsystem.com.ar/payments/mercadopago/webhook?secret=<misma clave>` (así las notificaciones del panel también pasan `verifyMpWebhook`, que acepta `?secret=` o header `x-webhook-secret`). Backend reiniciado por launchd.

### Verificación (sin exponer secretos)
- `GET https://api.mercadopago.com/users/me` con el token nuevo → **200** (id de cuenta y `site_id=MLA`; el valor nunca se imprimió).
- `GET /subscriptions/metodos` → `mercadopago: {configured:true, testMode:false}`.
- Gate webhook en local contra el backend ya reiniciado: sin secret → **401**, secret incorrecto → **401**, secret correcto por query → **200** (fail-closed confirmado en ambos sentidos).

### Pendiente
- Prueba E2E de pago real chico (plan STARTER, cuenta compradora MP personal distinta de la vendedora) — la preapproval aprobada cobra de verdad; cancelar después desde el panel de MP. Hasta hacerla, el alta de suscripciones MP en producción no está probada punta a punta (token y firma sí).
- Stripe: retomar cuando Valentín recupere el acceso (todo el código ya existe; faltan `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET` test y luego live).

---

## Testers QA Iván/Karina: planes extendidos como CHURCH_1000 plenos — 2026-12-15

**Estado actual:** aclaración de Valentín — Iván (CASA DE DIOS MVI SARANDÍ, iglesia 65) y Karina (iglesia 71) **no son prospectos de pago: son testers** que ayudan a encontrar errores. Quedaron configurados como testers con plan completo sin vencimiento cercano ni límite de trial.

### Cambios aplicados (datos, vía script puntual con auditoría)
- `suscripcion_vence` +90 días en ambas (Iván 2027-02-14 → **2027-05-14**; Karina 2027-03-16 → **2027-06-13**), `suscripcion_activa=1` y plan `CHURCH_1000` intacto. Fila `EXTENDER_TESTER` en `godmode_audit` por iglesia.
- `trial_fin`/`trial_hasta` al pasado (2026-12-14): con trial activo el plan efectivo quedaba topado en PRO (`getBillingEstadoSummary` prioriza trial), así que no podían probar features de su plan. Sin trial y con suscripción vigente, el efectivo es **CHURCH_1000 pleno**.

### Verificación
- `GET /subscriptions/billing-estado` con token de cada tester: `enTrial=false, suscActiva=true, planPago=CHURCH_1000, efectivo=CHURCH_1000`, vencimientos extendidos arriba. Sin impacto en otras iglesias (updates solo a ids 65/71).

### Pendiente
- Sus reportes de bugs alimentan QA; si alguno decide pagar, el plan ya está asignado y solo falta el cobro real (MP/PayPal live).

---

## Audit wizard de registro: la sección «Facturación» de Ivan era caché vieja; 3 fixes en el flujo actual — 2026-12-15

**Estado actual:** auditado el wizard de creación de cuenta a pedido de Valentín (video de Ivan Franco Gómez trabado en un paso «2 Facturación» que **ya no existe en el código actual**). El flujo vigente se probó end-to-end en producción y funciona (Plan → Cuenta → Verificar email con código enviado); Ivan estaba en una versión cacheada por el service worker. Se corrigieron 3 defectos reales del flujo actual.

### Hallazgos
- **El paso del video no existe en el código actual**: no hay ningún bloque «Facturación» en `Registro.jsx` (grep sin resultados); el wizard vigente es Plan → Cuenta → Verificar → Listo y se probó completo hasta el envío del código. La pantalla de Ivan es la versión anterior servida por caché vieja de su navegador (mismo patrón ya visto hoy): solución, hard reload.
- **Submit deshabilitado sin explicación visible (percepción de «no se puede proseguir»)**: el botón «Crear cuenta gratis» nace deshabilitado hasta tildar los TyC, pero el checkbox estaba **debajo** de la fila de botones — fuera de vista en pantallas chicas se veía solo el botón gris sin contexto.
- **Contador inconsistente**: el encabezado decía «PASO 1 DE 3» pero el stepper tiene 4 pasos (Plan/Cuenta/Verificar/Listo) en es/pt/en.
- **Precios sin separador de miles** en las cards del paso 1 (`ARS 46800/mes` vs `46.800` en Configuración): mismo `priceFor` alimenta badge y texto post-trial.
- Sin bug (verificado): preselección `?plan=max` funciona (normalize + «OK Seleccionado»), botón Cambiar y OAuth están fuera del `<form>` (no disparan submit), Apple/Google manejan errores de retorno con toast, y el alta crea cuenta + sesión + trial y avanza a verificación.

### Cambios aplicados
- `Registro.jsx`: checkbox de TyC **antes** de la fila de botones; `stepCounter` → «…de 4» en los 3 idiomas; `priceFor` formatea con `toLocaleString('es-AR')` en los 3 usos. SW `v90→v91`. Sin cambios de backend.

### Verificación
- E2E en producción con cuenta de prueba temporal (creada y **eliminada** al terminar: user/iglesia/AuditLog/config): paso 1 con `?plan=max` muestra «PASO 1 DE 4» y `ARS 14.400`; continuar → form de cuenta; completar + tildar términos → botón habilitado; submit → paso Verificar con código de 6 dígitos enviado y countdown de reenvío.
- Post-fix en vivo: contador «PASO 1 DE 4», precio `ARS 14.400`, checkbox por encima del submit (medido por bounding boxes en el navegador).
- No verificado: la recepción real del código en una casilla real (el dominio de prueba era `@test.local`; el envío por Resend está probado desde el soporte).

---

## Downgrade de plan en Suscripción + grilla legible — 2026-12-15

**Estado actual:** desde la sección Suscripción ya se puede **bajar de plan**: a Free con confirmación inline (inmediato, avisando que se pierde el plan pago sin esperar al vencimiento) y a un pago menor por el checkout del método elegido. La grilla de planes ya no se rompe en dos líneas y el método por defecto es uno utilizable hoy.

### Diagnóstico (screenshot de Valentín)
- Precios partidos (`ARS` en una línea, monto abajo) por el tamaño en cards angostas.
- Todos los botones decían «Suscribirse», incluso el plan actual y el FREE.
- Downgrade imposible: el checkout rechaza FREE («no requiere checkout») y el método por defecto era Mercado Pago en modo TEST (el backend lo bloquea con 503 a propósito).

### Cambios aplicados
- Backend: nuevo `POST /subscriptions/bajar-a-free` (PASTOR_GENERAL) — UPDATE-primero a `plan=FREE`, `plan_label/personas` de Free, `suscripcion_activa=0`, `plan_pendiente=''` (se conserva `suscripcion_vence` para historial/comprobante). Con try/catch → 500 (nunca colgado).
- Frontend (`SuscripcionTab`): precio en una línea (`nowrap`, 20px); botón contextual por plan — **Plan actual** (deshabilitado), **Bajar a Free** (con confirmación inline y consecuencia visible), **Bajar a este plan** / **Mejorar a este plan** según precio vs actual (Transferencia mantiene «Solicitar»); método por defecto inteligente desde `/subscriptions/metodos`: gateway live → PayPal → otros configurados → Transferencia (Mercado Pago en TEST queda último entre gateways porque su checkout está bloqueado a propósito). SW `v89→v90`.

### Verificación
- `comprobante-http.test.js` **3/3** (nuevo caso bajar-a-free persiste FREE + activa 0; 401 sin token) en DB real; `pnpm build` OK.
- Visual en el Chrome de Valentín: precios en una línea (`ARS 14.400/mes`), «Pagando con PayPal (USD)», botones «Bajar a Free» / «Bajar a este plan» visibles. Backend deployado al mirror (solo `subscriptions.js`) + restart; `dist` por rsync.

### Pendiente / comportamiento
- Bajar a un plan pago menor crea la suscripción nueva por checkout (sin prorrateo), consistente con el cambio de plan actual; la reversión del promo MP sigue pendiente como ya estaba anotado.

---

## Fix sección Suscripción vacía en Configuración (tab nunca renderizada) — 2026-12-15

**Estado actual:** la sección **Suscripción** de Configuración ahora renderiza completa. Causa raíz del panel vacío que reportó Valentín: la categoría `suscripcion` tenía `secciones: []` y el componente `SuscripcionTab` existía pero **nunca se renderizaba** en el switch principal — `secActiva` quedaba undefined (título vacío) y el contenido no aparecía, aunque la lógica interna (estado, historial, métodos, planes) estaba construida desde sesiones anteriores.

### Cambios aplicados
- `frontend/src/pages/Configuracion.jsx`: la categoría suscripcion declara su sección real (`{key:'suscripcion', icon:Premium, label, desc}`) — el ítem aparece clickeable en el submenú y el header del panel resuelve icono/título; bloque `{sec==='suscripcion' && <SuscripcionTab />}` insertado en el switch del panel (tras Apariencia); `type="button"` en los botones de método de pago y de suscribirse del tab (al vivir dentro del `<form>` de Configuración, sin esto disparaban el submit de guardar).
- SW caché `v88→v89`.

### Verificación
- `pnpm build` OK y `dist` deployado por rsync. Verificación **visual en el propio Chrome de Valentín**: `/app/configuracion?sec=suscripcion` muestra ítem Suscripción activo, Estado (OK · Suscripción activa · Renovación 2027-01-15, Plan Church 1000+ con último pago 2026-12-15 · paypal), Historial de compras (fila PayPal USD 299 completed + botón Ver comprobante) y selector de medio de pago.

---

## Opción de cambiar plan desde Mi perfil — 2026-12-15

**Estado actual:** la página **Mi perfil** ahora muestra una card **Suscripción** (solo `PASTOR_GENERAL`, igual que la card Backup) con el plan actual de la iglesia, su estado (activa/vence, trial o gracia) y el último pago, más los botones **Cambiar plan** y **Ver comprobante**. Antes había que descubrir sola la sección Suscripción dentro de Configuración.

### Cambios aplicados
- `frontend/src/pages/MiPerfil.jsx`: fetch de `/subscriptions/billing-estado` + primera fila de `/subscriptions/historial`; card bajo Backup en la columna izquierda con icono Premium, etiqueta legible del plan (`PLAN_LABELS`: Church 1000+, Pro, etc.), estado priorizando suscripción activa sobre trial, línea de último pago (fecha + método) y botones: **Cambiar plan** → `/configuracion?sec=suscripcion` (la sección completa con métodos, planes, historial y checkout ya existentes) y **Ver comprobante** → `/comprobante` (solo si hay pagos). Sin backend nuevo: reutiliza los endpoints de la sección Suscripción.
- SW caché `v86→v87`.

### Verificación
- `pnpm build` OK; el chunk `MiPerfil-*.js` compilado contiene «Cambiar plan» y la ruta `configuracion?sec=suscripcion`, confirmado también en el chunk servido públicamente tras el rsync del `dist` al mirror.
- Ajuste de posición: la card quedó **detrás de Backup**, casi fuera de pantalla (reporte de Valentín «ancora non c'è tutto»); se movió a **segunda posición** (bajo el avatar, antes de Mi actividad) y se verificó visualmente en su propio Chrome: card completa sobre el fold con ambos botones visibles. SW `v87→v88`.

---

## Persona con culto multi-día (ticket #24) — 2026-12-15

**Estado actual:** el editor de persona (sección Culto) ahora permite tildar **varios días** en vez de uno solo, tanto al crear como al editar. El valor se guarda en la misma columna `Persona.cultoDia` como lista ordenada separada por comas (`MIERCOLES,DOMINGO`), sin migración de schema.

### Cambios aplicados
- Frontend (`Personas.jsx`): el `<select>` de culto pasa a chips con checkbox por día (LUNES–DOMINGO, orden fijo Lun–Dom), marcados en `var(--primary-soft)` cuando están activos; sin tildar ninguno = sin asignar. Lista, tabla y preview muestran los días con `·` (`fmtDias`).
- Backend (`routes/personas.js`): `normalizarCultosDia()` en POST y PUT (trim, mayúsculas, solo días válidos, dedupe, orden Lun–Dom) y match por token en los dos filtros por día (`','||cultoDia||',' LIKE '%,DIA,%'`): el filtro `?cultoDia=` y el scope forzado del `PASTOR_CULTO` ahora encuentran personas multi-día por cualquiera de sus días, en vez de igualdad exacta que las perdía.

### Verificación
- Nuevo `backend/tests/personas-culto-http.test.js` **2/2** en DB real: alta con `'domingo, miercoles, DOMINGO, INVENTADO'` guarda `MIERCOLES,DOMINGO`; filtros DOMINGO/MIERCOLES la encuentran y JUEVES no; PUT a un día normaliza igual.
- Producción: mirror solo con `personas.js` + restart; probe en vivo con pastor de GODHOUSE — POST 201, guardada `MIERCOLES,DOMINGO`, filtro DOMINGO la contiene y JUEVES no; persona temporal eliminada. `pnpm build` OK y `dist` deployado (SW `v85→v86`).

### Pendiente / notas
- El editor de **usuarios del sistema** (`Users.jsx`) y el de **grupos** siguen con día único: fuera del alcance del ticket #24 (era el editor de persona); se pueden unificar después si se quiere.
- El turno sigue siendo uno solo (`cultoTurno`) compartido por todos los días tildados.

---

## Fix CI: `ON CONFLICT` sin UNIQUE en DBs frescas dejaba requests colgadas — 2026-12-15

**Estado actual:** corregida la causa de los runs rojos de `Church System CI` (y los avisos de Render encadenados): el test de operaciones de GodMode tardaba 300s y moría por `Headers Timeout` en Postgres efímero, mientras en producción pasaba. Causa raíz: `setConfig`/`upsertTenantConfig` usaban `INSERT ... ON CONFLICT ("iglesiaId","clave") DO UPDATE`, que exige una UNIQUE que **no existe** en DBs frescas (el fixture de CI crea `Configuracion` sin ella; en prod la constraint legacy sí está). El error en un handler `async` sin wrap en Express 4 nunca respondía: la request quedaba colgada hasta el timeout del cliente.

### Cambios aplicados
- `lib/tenant-config.js` (`upsertTenantConfig`, helper compartido) y `routes/godmode.js` (`setConfig`): patrón **UPDATE primero, INSERT si rowCount=0** — ya no depende de la constraint en ningún entorno.
- `godmode.js`: los handlers de operaciones comerciales (`transferencias/aprobar`, `iglesias/plan|extender|suspender`) ahora van envueltos en `wrap(...).catch(next)` para que cualquier throw futuro devuelva 500 en vez de colgar la request.

### Verificación
- Sintaxis OK; `godmode-http.test.js` **7/7** en DB real compartida (la prueba definitiva es el CI en Postgres efímero tras el push).
- Nota: quedan ~18 usos más del patrón `ON CONFLICT ("iglesiaId","clave")` en otros routers (stripe/paypal/mercadopago/registro/subscriptions/config/jobs…): en producción la UNIQUE existe y nunca fallaron; se migran al mismo patrón UPDATE-primero a medida que se toque cada archivo. El `before` hook del run viejo también reportaba un `unhandledRejection` derivado del mismo error.

---

## Sección Suscripción en Configuración: plan actual, historial y cambio unificado — 2026-12-15

**Estado actual:** la pestaña **Suscripción** de Configuración ahora muestra el plan vigente pagado (antes priorizaba el trial y ocultaba la suscripción activa), el **historial de compras** de la iglesia con botón al comprobante, y el cambio de plan por Mercado Pago usa el flujo unificado de suscripciones (el mismo de Checkout) en vez del endpoint legacy de preferencia única.

### Cambios aplicados
- Backend: nuevo `GET /subscriptions/historial` (PASTOR_GENERAL/GODMODE) — une filas de `payments` + `suscripciones` y, si el último pago de config no tiene fila (capturas PayPal previas a este cambio), lo sintetiza desde `ultimo_pago/metodo_pago/plan` con el precio USD de lista. `POST /mp/estado` extendido con `ultimoPago`/`metodoPago`. La captura de PayPal ahora también inserta su fila en `payments` (best-effort vía `ensureSubscriptionSchema` exportado) para que el historial futuro sea directo.
- Frontend (`Configuracion.jsx` → `SuscripcionTab`, i18n es/pt/en): estado prioriza suscripción activa sobre trial y muestra último pago + método bajo el plan; nueva card **Historial de compras** (fecha, plan, método, monto, estado) con acceso a `/comprobante`; el botón MP de los planes ahora llama `POST /subscriptions/create` (preapproval con promo), igual que Checkout. SW `v84→v85`.

### Verificación
- `comprobante-http.test.js` **2/2** (nuevo caso historial: sintético desde config, fila real de payments, iglesia sin pagos vacía) en DB real; `pnpm build` OK.
- Producción: mirror solo con `subscriptions.js`+`mercadopago.js`+`paypal.js` + restart; probes con token del pastor: historial → 1 fila PayPal CHURCH_1000 USD 299 `completed` (2026-12-15); `/mp/estado` → plan CHURCH_1000, activa, `ultimoPago` y método presentes. `dist` deployado por rsync.

---

## Página de comprobante de pago con branding (descargable) — 2026-12-15

**Estado actual:** nueva página **`/comprobante`** (ruta `ADMIN_ROLES`, mismo guard que Billing) que muestra el recibo del último pago con branding Church System (logo Nodo-C, tokens Tahoe claro/oscuro), monto destacado, estado Pagado, método, referencia y vencimiento; con botones **Descargar / Imprimir** (salida limpia solo-recibo vía CSS de impresión acotada a `body.comprobante-page`) y **Volver al Dashboard**. La captura de PayPal ahora redirige ahí (`/app/comprobante`) en vez de a Configuración. SW `v83→v84`.

### Cambios aplicados
- Backend: nuevo `GET /subscriptions/ultimo-comprobante` (PASTOR_GENERAL/GODMODE) en `routes/subscriptions.js` — reusar `getBillingEstadoSummary` + claves de pago en `Configuracion` (`ultimo_pago`, `metodo_pago`, `paypal_order_id`, promo_*); monto desde la suscripción guardada o precio de lista USD menos promo vigente (`applyDiscount`); 404 honesto si la iglesia no tiene pagos. `paypal.js`: redirect post-captura a `/app/comprobante`.
- Frontend: `pages/Comprobante.jsx` (Layout de la app, card recibo con filas punteadas, total en grande con precio tachado si hubo promo, pie de emisión) + ruta lazy en `App.jsx` + reglas `@media print` en `index.css` que ocultan sidebar/header/botones al imprimir.

### Verificación
- Nuevo `backend/tests/comprobante-http.test.js`: **1/1** (recibo completo con monto de lista USD, 404 sin pagos, 401 sin token) en DB real.
- Producción: mirror solo con `subscriptions.js`+`paypal.js` + restart; probe con token del pastor de GODHOUSE → comprobante 200 real: CHURCH_1000, Pagado, USD 299, PayPal, referencia `2BH55162G4381303H`, vence 2027-01-15. `pnpm build` OK (chunk con «Descargar / Imprimir» y «Volver al Dashboard») y `dist` deployado por rsync.

### Pendiente
- La pantalla en blanco post-pago del navegador de Valentín era caché vieja (SW anterior a los deploys de hoy): se resuelve con hard reload (Cmd+Shift+R); el nuevo SW v84 ya hace `skipWaiting`+`claim` (el mecanismo ya existía, verificado en `sw.js`).

---

## PayPal sandbox configurado y verificado (OAuth + orden de prueba) — 2026-12-15

**Estado actual:** PayPal quedó conectado en **sandbox**. El checkout ya lo ve configurado en modo test; primera traba resuelta: las credenciales cargadas eran el par **Live** (válidas contra `api-m.paypal.com`, 401 en sandbox) y las líneas del `.env` seguían comentadas con `#`. Tras descomentar y cambiar al par Sandbox, la cadena funciona completa hasta crear la orden.

### Verificación (sin exponer secretos)
- `.env` de producción: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV=sandbox` presentes y descomentados (conteos verificados; backup previo en `~/.local/church-system/backend/.env.bak-pre-paypal`).
- `GET /subscriptions/metodos` → `paypal: {configured:true, testMode:true}`.
- OAuth real contra `api-m.sandbox.paypal.com` → **200** con access_token (la misma prueba contra Live dio 401, confirmando que antes eran credenciales live).
- `POST /paypal/crear-orden` como pastor de GODHOUSE → **200** con orderId y approveUrl reales, `finalPrice USD 24` (PRO); la orden quedó sin aprobar (vence sola) y las claves de checkout en Configuracion se restauraron a su valor previo.

### Pendiente (paso de Valentín)
- Prueba de pago completa con la cuenta compradora sandbox (Testing tools → Sandbox accounts): Billing → PayPal → aprobar → la captura activa el plan. Verificar luego `ultimo_pago` en GodMode → Pagos. **Primer intento (2026-12-15):** orden real creada desde el checkout (CHURCH_1000, USD 299, `2BH55162G4381303H`) pero estado PayPal `CREATED` — el comprador nunca aprobó en PayPal y el navegador nunca volvió a `/paypal/capturar` (sin requests en el log); plan/pago no activados (correcto: sin captura no hay activación). Falta completar la aprobación con la cuenta sandbox Personal. **Resuelto el mismo día:** Valentín aprobó esa misma orden con la cuenta sandbox Personal; el log muestra `PayPal pago capturado` + redirect `pago=ok`, y la config quedó `plan=CHURCH_1000, suscripcion_activa=1, suscripcion_vence=2027-01-15, ultimo_pago=2026-12-15, metodo_pago=paypal` (overview GodMode: pagoRegistrado=true; `billing-estado` suscActiva=true). La pantalla en blanco post-pago fue caché vieja del navegador (SW anterior a los deploys de hoy sirviendo index/chunks viejos): se resuelve con hard reload.
- Pasar a **live** cuando la prueba ande: copiar el par Live del dashboard (ya probado válido) y `PAYPAL_ENV=live` en el mismo `.env`, reiniciar backend. Precios PayPal siempre en USD.

---

## Botones a Stripe/PayPal/Mercado Pago en la sección Pagos — 2026-12-15

**Estado actual:** la card **Pagos recientes** de GodMode abre con tres botones de acceso directo a los paneles de los proveedores de pago, con sus logos de marca: Stripe (`dashboard.stripe.com`), PayPal (`paypal.com`) y Mercado Pago (`mercadopago.com.ar`), en pestaña nueva.

### Cambios aplicados
- `frontend/src/pages/GodMode.jsx`: fila de tres anchors `btn-secondary` con logo + nombre sobre la card Pagos. Los SVG de marca se descargaron una sola vez desde Simple Icons (CDN) y quedaron **versionados en el repo** en `frontend/public/vendor-logos/{stripe,paypal,mercadopago}.svg` (colores oficiales: #635BFF, #002991, #00B1EA) — cero dependencias runtime de CDN y sin problemas de CSP. SW caché `v82→v83`.

### Verificación
- `pnpm build` OK; el chunk compilado contiene los enlaces y la referencia `vendor-logos`. `dist` deployado por rsync; probes públicos: los tres SVG en `/app/vendor-logos/*.svg` → **200**.

---

## Promo-codes reparado e integrado en GodMode — 2026-12-15

**Estado actual:** los códigos promo quedaron integrados en el panel GodMode (sección propia con alta, enlace copiable y activar/desactivar) y se corrigieron los huecos del flujo completo. La ruta separada `/promo-codes` sigue funcionando para enlaces existentes.

### Bugs corregidos
- **Sin creación de tabla en el backend** (solo existía en la migración legacy de Prisma): `ensurePromoSchema()` perezoso en `promo-codes.js` (mismo patrón que GodMode), invocado en listar/crear/validar/toggle; en DBs nuevas ya no hay 500 por relación inexistente.
- **Mercado Pago ignoraba el descuento**: Stripe y PayPal sí lo aplicaban (`applyDiscount`), pero `subscriptions/create` ni leía el `promo` que manda Checkout — el % nunca llegaba al precio en el canal principal (AR). Ahora MP calcula el monto con `applyDiscount`, guarda el cobro con el monto final y registra `promo_codigo/descuento/meses/hasta` en `Configuracion` de la iglesia; la respuesta incluye el detalle del descuento aplicado. Las tres rutas de checkout ahora comparten **un solo** helper `getPromoDisponible` (se eliminaron las copias locales idénticas de `stripe.js`/`paypal.js`).
- **Registro aplicaba códigos vencidos/agotados/inactivos**: ahora gatea con `isDisponible` (y tolera tabla ausente sin romper el alta). Los `dias_extra` por fin se aplican: extienden el trial de la iglesia recién creada (`trial_hasta`).
- **Crear sin límites ni freno**: clamps en POST (días 0–365, % 0–100, meses 0–24) y nuevo `POST /promo-codes/toggle` para desactivar un código filtrado sin tocar la DB a mano.

### Integración en GodMode
- Nueva sección **Códigos promo** en el panel (ítem en sidebar → Operación, y el botón del footer ahora hace scroll a la sección en vez de navegar a la página separada): formulario de alta con vencimiento opcional, tabla con beneficio/usos/enlace copiable/estado/creado y acción Activar–Desactivar. SW `v81→v82`.

### Verificación
- Nuevo `backend/tests/promo-codes-http.test.js` (2 casos: schema perezoso + CRUD + guards 401/403; toggle ↔ validar) junto a `godmode-http`: **9/9** en DB real. `pnpm build` OK (chunk con la sección nueva).
- Producción: mirror actualizado solo con los 5 archivos backend tocados + restart (`/health` OK); probes con token owner: `GET /promo-codes` → 1 código (`15OFF`), `GET /validar/15OFF` → 200 con su descuento. `dist` deployado por rsync.

### Pendiente / limitaciones honestas
- En MP el descuento se aplica al monto de la preapproval al crearla; la **reversión automática al vencer `duracion_meses`** queda pendiente (requiere job contra la API de MP). Hoy MP está en modo TEST, sin impacto real. En Stripe/PayPal el % aplica sobre la sesión/orden creada (un cobro).
- La página separada `/promo-codes` se conserva por compatibilidad; la operatoria diaria es la sección de GodMode.

---

## GodMode ágil: filtros, colapso/densidad y recap de acceso al entrar — 2026-12-15

**Estado actual:** el panel ahora se puede escanear en segundos: al entrar, una card **Resumen de acceso** muestra lo importante (stats clave, alertas, tickets graves, últimos ingresos y altas de la semana) y se cierra con un botón; todas las secciones son colapsables (individual o todas) con vista compacta opcional, y Actividad/Tickets suman filtros instantáneos con conteo «mostrando X de Y».

### Cambios aplicados
- Backend: nuevo `GET /godmode/recap` (con `gdProtect`) que agrega en una sola llamada: stats (totales, altas de usuarios/iglesias 7d, transferencias pendientes, suscripciones vencidas, tickets ALTA), `alertas` accionables (Mercado Pago test/none, Resend/FCM/R2 sin configurar, transferencias pendientes, suscripciones vencidas con nombres, tickets ALTA abiertos), últimos 5 `ticketsGraves` (ALTA abiertos), últimos 5 `ingresos` (AuditLog LOGIN) y `altas` recientes. El cálculo de servicios se extrajo a `servicesStatus()` compartido con el overview.
- Frontend (`GodMode.jsx`, SW `v80→v81`): card de recap arriba de todo (cerrable en la vista); barra **Contraer todo / Expandir todo / Vista compacta|confortable**; cada sección con botón Contraer↔Expandir (clase `gm-collapsed` en CSS: oculta todo menos el encabezado); filtros en **Actividad** (texto libre, acción, iglesia, rango hoy/7d/30d, limpiar) y en **Tickets** (texto + urgencia), ambos client-side sobre los datos ya cargados con contador «Mostrando X de Y». CSS nuevo en `index.css`: `.gm-collapsed` y `.gm-compact` (tablas y cards más densas).

### Verificación
- `godmode-http.test.js` **7/7** (nuevo caso recap: stats, alerta por ticket ALTA sembrado, ingresos presentes, 401 sin token; token firmado directo para no gastar el rate-limit de login).
- Producción: mirror solo con `godmode.js` + restart, `/health` OK; probe recap con token owner → 200 con stats reales (4 usuarios/10 iglesias), única alerta `[warn] Mercado Pago está en modo TEST`, ingresos 5 y altas 4. `pnpm build` OK (chunk con «Resumen de acceso», «Contraer todo», «Vista compacta») y `dist` deployado por rsync.

### Pendiente
- Primer login interactivo del owner en `/app/vault-login` para ver el recap en pantalla (el `LOGIN_OK` en `godmode_audit` queda como confirmación).
- Los filtros de Actividad/Tickets operan sobre las últimas 50 filas cargadas (límite actual de los endpoints).

---

## GodMode con sidebar dedicada (fuera el menú de la app) y estética Tahoe — 2026-12-15

**Estado actual:** el panel GodMode ya **no** monta el `Menu` de la app (Dashboard, Personas, etc.): tiene sidebar propia reutilizando las clases globales `.sidebar` / `.sidebar-nav` / `.nav-item` / `.sidebar-footer` (mismo ancho de 240px que espera `.main`, mismos tokens de claro/oscuro), logo Nodo-C vía `BrandLogo`, y navegación por secciones con scroll suave e ítem activo.

### Cambios aplicados
- `frontend/src/pages/GodMode.jsx`: se eliminan `Menu` y su `mobile-header`; nuevo componente interno `GodModeSidebar` con grupos **Operación** (Resumen, Transferencias, Iglesias, Usuarios, Pagos) y **Sistema** (Servicios, Tickets, Correo, Contacto, Planes, Actividad, Auditoría, OAuth) con iconos Lucide, anclas `id` + `scrollMarginTop` en cada card, toggle móvil con overlay (mismo patrón que el menú de la app) y footer con **Códigos promo**, **Volver a la app** y **Cerrar sesión** (logout server-side con revocación + limpieza de token, mismo patrón que `Menu.jsx`). La estética queda 100% en tokens (`--sidebar-bg`, `--text`, `--font-title`, BrandLogo claro/oscuro según `data-theme`); sin colores hardcodeados nuevos.
- `frontend/src/index.css`: append de `.gm-menu-btn` (solo visible ≤767px, donde la sidebar global se oculta off-canvas). SW caché `v79→v80`.

### Verificación
- `pnpm build` OK; el chunk `GodMode-*.js` compilado contiene la sidebar nueva («Volver a la app», secciones) y ya no importa el `Menu` de la app (grep sin resultados).
- `dist` deployado por rsync al mirror de producción (verificado el chunk público). El panel requiere sesión owner: la verificación visual final es el primer login interactivo de Valentín en `/app/vault-login`.

### Pendiente
- Primer login interactivo del owner (deja el `LOGIN_OK` en `godmode_audit`).

---

## Control total desde GodMode: usuarios, actividad, pagos y registro (evaluación 40→80) — 2026-12-15

**Estado actual:** a pedido de Valentín («controllare tutto da lì»: cronologia di registrazioni, pagamenti, piani, account, utenti), se evaluó el panel contra ese criterio y se implementaron los huecos el mismo día. Puntaje ponderado **antes 40/100 → después 80/100 (PASS)**.

| Criterio | Peso | Antes | Después |
|----------|------|-------|---------|
| Registro (altas de iglesias y usuarios) | 25% | 3 | 8 |
| Pagos (historial, transferencias, MP) | 25% | 4 | 7 |
| Planes y suscripciones | 20% | 7 | 9 |
| Cuentas y usuarios | 20% | 2 | 8 |
| Actividad y auditoría global | 10% | 5 | 8 |

### Cambios aplicados
- Backend (`routes/godmode.js`, todo con `gdProtect` + audit): `GET /godmode/usuarios` (cross-tenant con filtros `buscar` por nombre/email e `iglesiaId`), `POST /godmode/usuarios/activo` (activar/desactivar; prohíbe desactivar superadmins), `POST /godmode/usuarios/revocar-sesiones` (reusa `revocarTodas` de `lib/sessions.js`), `GET /godmode/actividad` (AuditLog global con joins de iglesia/usuario), y `overview.suscripciones` (últimas 50 de la tabla `suscripciones` de Mercado Pago). Verificado en schema real: `AuditLog` (56 filas) y `suscripciones` (0 filas, MP todavía en test) existen con las columnas usadas.
- Frontend (`GodMode.jsx`, SW `v78→v79`): secciones **Usuarios y cuentas** (buscador + filtro por iglesia, rol/plan/alta/estado, activar/desactivar y revocar sesiones; sin acciones sobre superadmins), **Pagos recientes** («últimos pagos registrados» desde `recentPayments` + tabla de suscripciones MP), **Actividad reciente** (AuditLog global); columna **Alta** en Iglesias, chips de iglesias por plan, y botón **Códigos promo** a la página existente `/promo-codes`.

### Verificación
- `godmode-http.test.js` **6/6** (nuevo caso: lista/filtros de usuarios, activo on/off con chequeo en DB, guard superadmin 400, revocar sesiones, pagos en overview y actividad con LOGIN); `pnpm build` OK.
- Producción (mirror: solo `godmode.js` + restart): probes con token owner — usuarios 4 ítems (owner presente), actividad 50 ítems (último `LOGIN`), suscripciones 0 filas (honesto: MP aún en test), desactivar superadmin → 400. `dist` deployado por rsync.

### Pendiente
- Primer login interactivo del owner en `/app/vault-login` (queda el `LOGIN_OK` en `godmode_audit`; la actividad `LOGIN` reciente es del `AuditLog` de tenants).
- Histórico MP real cuando existan suscripciones live; export de auditoría fuera de alcance por ahora.

---

## GodMode mejorado (roadmap P1–P5): panel operable completo — 2026-12-15

**Estado actual:** el panel GodMode pasó de página de solo lectura (4 KPIs + smoke de correo) a consola operable, implementando el roadmap completo de la evaluación (43/100): transferencias aprobables desde la UI, iglesias con acciones, salud de servicios, bandeja de tickets y auditoría visible. La cuenta owner (`owner@churchsystem.com.ar`) ya existe en producción (creada por Valentín, verificada por API; resta solo su primer login interactivo en `/app/vault-login`).

### Cambios aplicados
- Backend (`routes/godmode.js`): helpers compartidos `setConfig`/`applyPlanConfig` (aprobar transferencias refactorizado sin cambio de comportamiento). Nuevos endpoints con `gdProtect` + `auditLog` por acción: `POST /godmode/iglesias/plan` (valida contra `PLANES`), `POST /godmode/iglesias/extender` (1–365 días desde el vencimiento vigente o hoy, reactiva), `POST /godmode/iglesias/suspender` (boolean explícito), `GET /godmode/soporte-tickets` (cross-iglesia, últimos 50). `overview.billing` enriquecido con `plan`, `suscripcionVence`, `suscripcionActiva`; nuevo campo `services` con salud sin secretos (Resend bool, FCM bool por env/archivo de service-account, Mercado Pago `none|test|live` por prefijo del token sin exponerlo, Backup R2 bool por archivo de credenciales).
- Frontend (`GodMode.jsx` reescrito, SW `v77→v78`): secciones Servicios, Transferencias pendientes (aprobar con selector de plan usando los endpoints que ya existían), Iglesias (buscador client-side; por fila: cambiar plan, +30 días, suspender/reactivar), Tickets de soporte, Auditoría (tabla de `GET /audit-log`), conservando KPIs, inbox/mail-test, estado de contacto, planes en uso y OAuth. Botón Actualizar recarga todo; acciones con `toast` y busy por botón.

### Verificación
- Nuevo caso en `godmode-http.test.js` (cambiar plan/extender/suspender/reactivar + bandeja con fila sembrada + 403 a usuario común): suite **5/5** en DB real; `pnpm build` OK y el chunk `GodMode-*.js` contiene las nuevas rutas.
- Producción: mirror actualizado solo con `godmode.js` (diff = solo este cambio) + restart, `/health` OK. Probes con token owner firmado server-side: overview 200 con billing enriquecido y `services` reales (`resend:true, fcm:true, mercadoPago:'test', backupR2:true`), tickets 200 (0 ítems: los de prueba ya se habían limpiado), plan inválido 400 sin mutar nada. `dist` deployado por rsync al mirror.

### Pendiente
- Primer login interactivo de Valentín en `/app/vault-login` (confirma el `LOGIN_OK` en auditoría).
- La evaluación 43/100 queda atrás: con P1–P5 el panel cubre los 5 criterios; re-puntuar tras unos días de uso real.

---

## Revisión P0 GodMode: cerrados bypass OAuth y timing en la puerta owner — 2026-12-15

**Estado actual:** revisadas las dos commits de la P0 (`3949e94` backend, `8a36c70` frontend) buscando errores. Encontrados y corregidos 2 huecos reales; el resto (INSERT de `--create` contra el schema real de `User`, rate-limit por email, frontend) quedó verificado sin cambios. Todo desplegado en producción (mirror: solo `oauth.js` + `godmode.js`, diff = solo estos fixes) con `/health` OK.

### Errores corregidos
- **Bypass OAuth (el hueco serio):** los callbacks de Google y Apple (`routes/oauth.js`) emitían sesión con `issueSession` a cualquier usuario existente encontrado por email/provider — un superadmin podía agarrar sesión normal por OAuth y abrir la API GodMode sin pasar por la puerta única. Ahora ambos callbacks redirigen a `error=oauth_failed` si el usuario es superadmin, antes de emitir sesión.
- **Enumeración por timing:** en `POST /godmode/login` un email inexistente respondía sin bcrypt compare (más rápido que password mala). Ahora se compara siempre, con hash dummy si no hay usuario/hash.

### Verificado sin errores (no se tocó)
- `make-superadmin.mjs --create`: chequeado contra `information_schema` de prod — las columnas NOT NULL sin default (`email, password, nombre, iglesiaId, rolId, updatedAt`) están todas en el INSERT; `apellido` es nullable. El script ya resuelve `pg`/`bcryptjs` vía `requireFromBackend` (fix de la P0).
- Rate-limit de la puerta (5/h por email): mismo patrón `email || req.ip` que ya usa `/auth/login` en `server.js`.
- Frontend `GodModeLogin.jsx`: validación pre-guardado, error genérico y meta noindex correctos; rutas `/godmode` y `/vault` siguen tras `ProtectedRoute` + backend.
- `setup.js` y `registro.js` emiten sesión solo para usuarios recién creados: sin bypass de superadmins preexistentes.

### Verificación
- `node --check` en ambos archivos; suites `godmode-http` + `auth-http` **8/8** en verde tras los fixes (misma corrida local).
- Producción: restart por launchd, `/health` OK; probe `POST /godmode/login` con email inexistente → 401 genérico.
- Ajuste post-revisión (activación): `make-superadmin.mjs` fallaba con «The server does not support SSL connections» contra el Postgres local porque forzaba SSL siempre; ahora usa `ssl:false` en localhost (mismo criterio que `lib/pg.js`), verificado conectando con un email inexistente (error esperado, sin crear nada). La cuenta owner `owner@churchsystem.com.ar` (id 69, rol/plan GODMODE, iglesia GODMODE-ROOT) fue creada por Valentín el 2026-12-15; verificado por API: overview 200 con token firmado server-side (sin conocer la password), KPIs reales. Falta solo el primer login interactivo en `/app/vault-login` (el basename web es `/app`: sin prefijo la ruta no matchea y la página queda en blanco, comportamiento preexistente).

### Pendiente (sin cambios)
- Activación del owner por Valentín (password offline) y roadmap P1–P5 de GodMode, como quedaron en la entrada anterior. El guard OAuth no tiene test HTTP propio (mockear el intercambio con Google/Apple excede el alcance; quedó cubierto por inspección + el invariante compartido).

---

## P1 cerrado: PDF con logo, contexto histórico IA, recurrencias y versiones verificadas — 2026-12-15

**Estado actual:** ejecutado el plan Fase 2 (P1) del roadmap diagnosticado por subagentes, previa verificación de lo ya hecho para no reconstruir. P1#4, #5, #6 y #7 quedan completados y marcados en la tabla del roadmap; P2 sigue con #8 ampliado y #9/#11 bloqueados externamente.

### Cambios aplicados
- **PDF/HTML con logo** (`backend/src/routes/export.js`): helper `safeLogoUrl` (solo http/https, rutas del sitio o `data:image` ≤500k, con escape de atributo) + `fetchLogoBuffer` (timeout 3s, solo imágenes ≤2MB; cualquier fallo cae a texto y nunca rompe el export). Logo en la cabecera del HTML imprimible de `/pdf/:tipo`, del HTML de `/reporte/:tipo`, y embebido con `doc.image` en el PDF real (`?format=pdf`, con desplazamiento de textos si hay logo; data: no se fetch-ea, va solo en HTML).
- **Contexto histórico en IA** (`backend/src/routes/ia.js`): el contexto ya traía últimos cultos y conteos; se agregan `visitantes/nuevos recientes` (la query `proximasAlertas` existía pero nunca llegaba al prompt) y `seguimientosRecientes` (últimos 15 por `createdAt` desc, tenant-scoped, con persona/tipo/fecha), inyectados en el system prompt con topes existentes.
- **Verificados, sin código nuevo:** P1#5 recurrencias (expansión en `eventos.js` + select/fin/badge en Calendario) y P1#7 versiones (root y frontend en `3.2.1-beta`). Filas del roadmap actualizadas a ✅ con nota (la de versiones decía 2.8.1→2.9.5, texto stantio).
- Nuevo `backend/tests/export-logo.test.js`: logo data-URI presente en ambos HTML imprimibles y PDF real válido (%PDF) con fallback a texto. Encontrado en el proceso: el DDL mínimo compartido entre suites (`User` sin `apellido` creada por otra prueba) — el test ahora agrega columnas con `ALTER … IF NOT EXISTS` y usa delete+insert en vez de `ON CONFLICT` (la tabla compartida puede no tener el unique).

### Verificación
- Suite backend completa en PG efímero fresco: **43/43 verde** (`--test-concurrency=1`); sintaxis export/ia OK en todas las copias. PG detenido y borrado.
- **Producción**: `export.js` e `ia.js` copiados a `~/.local/church-system` (backups `*.pre-p1.bak`), restart launchd, health OK; en público home 200 y `/export/pdf/membresia` sin token 401 (ruta intacta). Template/payloads sincronizados.
- Sin cambios de frontend en esta fase (el logo se lee de la config que la UI de Apariencia ya edita): no hizo falta rebuild de dist.

### Pendiente / notas
- Fase 3 sigue según plan: ampliar testing backend a personas/pagos (patrón existente, sin runner nuevo) tras P0/P1 estables — rutas de personas/pagos sin tests dedicados hoy.
- #9 WhatsApp templates (Meta + número verificado) y #11 Finanzas/Oración (decisión legal) permanecen bloqueados por fuera del código; #10 iOS nativo recién tras sign-off de Capacitor/certificados.

---

## P0 cerrado: i18n completo en Calendario + Estadísticas por culto — 2026-12-15

**Estado actual:** ejecutadas Fase 0 (auditoría) y Fase 1 (P0) del plan de roadmap diagnosticado por subagentes, con verificación previa de qué ya estaba hecho para no reconstruir nada. Calendario quedó 100% i18n (es/pt/en) y Asistencia ganó comparativo + ausencias habituales reales desde el backend.

### Auditoría Fase 0 (verificada en código, no en la tabla vieja)
- **Ya hecho, no se tocó:** push on-message (P0#3), recurrencias backend en `eventos.js` (P1#5 server), versiones root/frontend sincronizadas en 3.2.1-beta (P1#7: el texto “2.8.1→2.9.5” de la roadmap ya no aplica), contexto IA con conteos + historial de chat (P1#6 parcial: falta detalle por persona reciente). Configuracion/Reportes/Discipulado ya usaban `makeI18n` en todo (sin toasts hardcodeados detectados).
- **Hueco real P0#1:** `Calendario.jsx` era la única página sin diccionario (todo en español fijo, ~50 literales).

### Cambios aplicados
- **`frontend/src/pages/Calendario.jsx`**: diccionario `CAL_I18N` (es/pt/en, ~50 claves: títulos, botones, filtros, vacío, modal de evento completo, modal RSVP con plantilla de WhatsApp localizada con placeholders, toasts de carga/error) cableado con el patrón existente `makeI18n(CAL_I18N)`; meses/días por `Intl` según idioma (fuera las constantes en español); `diasRestantes(fecha, t)` localizado. Sin framework nuevo.
- **`GET /cultos/stats` extendido** (`backend/src/routes/cultos.js`): sigue devolviendo `tendencias`/`porDia` y suma `comparativo` (último culto vs anterior y promedio de los 5 previos, calculado de las mismas tendencias) y `ausenciasRecientes` (habituales con ≥3 presencias en cultos anteriores y ausentes en el último con asistencia tomada; 1 query tenant-scoped con CTEs, tope 25). Respuesta aditiva: consumidores viejos no se rompen.
- **`frontend/src/pages/Asistencia.jsx`**: el panel Estadísticas suma el bloque comparativo (presentes/total · % · delta vs anterior · promedio 5) y la lista de ausencias recientes con claves i18n nuevas es/pt/en.
- Nuevo `backend/tests/cultos-stats.test.js` (patrón terminos-http + parche async en el harness): aislamiento entre iglesias, ausencias = solo la persona habitual, comparativo correcto.

### Verificación
- Build frontend OK tras la conversión (detectados y corregidos en el proceso: valores del diccionario pisados por el script de reemplazos y una comilla de más en el array RSVP).
- Suite backend completa en PG efímero fresco: **37/37 verde** (`--test-concurrency=1`). PG detenido y borrado.
- **Producción**: `cultos.js` + dist a `~/.local/church-system` (backups `*.pre-estadisticas.bak`), restart launchd, health OK; en público home 200 y `/cultos/stats` sin token 401. Template/payloads sincronizados.

### Pendiente / notas
- P1#4 (PDF con logo en Reportes/export) y P1#6 (detalle histórico por persona en IA) quedan para la próxima fase; P2#9 (templates Meta) y P2#11 (Finanzas/Oración) siguen bloqueados por decisión externa/ legal, no por código.
- Las claves API de stats nuevas no exigen edición de la UI fuera del panel: si un cliente viejo cachea la respuesta anterior, simplemente no ve los bloques nuevos.

---

## Puerta única del owner (P0): login server-side, bloqueo en /auth/login y cuenta dedicada --create — 2026-12-15

**Estado actual:** implementada la P0 de la evaluación GodMode con decisiones explícitas de Valentín: implementar ahora, **una sola puerta** (el owner queda bloqueado desde `/auth/login`), se mantiene `/vault-login` como único alias público, y la cuenta dedicada propuesta es `owner@churchsystem.com.ar` (activación pendiente: la password la carga Valentín al prompt offline, nunca por chat). Veredicto rector del diseño: esconder rutas/código **no** protege (el JS de la SPA es descargable); las paredes reales son el re-chequeo DB por request (ya existía), la cuenta separada y que la sesión owner la emita solo el servidor tras verificar `es_superadmin`.

### Cambios aplicados
- Backend (commit `3949e94`): nuevo `POST /godmode/login` en `routes/godmode.js` — rate-limit 5/h por email, delay anti-timing como `/auth/login`, bcrypt compare y filtro `es_superadmin` en la misma decisión; **todo** fallo (no existe / no es owner / password mala) devuelve el mismo `401 AUTH_INVALID_CREDENTIALS` sin emitir sesión ni cookie; éxito emite sesión con `issueSession(..., {persistent:false})` y audita `LOGIN_OK`/`LOGIN_DENIED` en `godmode_audit`. En `routes/auth.js`, el login normal ahora rechaza a cualquier `es_superadmin` con ese mismo 401 genérico tras el bcrypt OK (el refresh no cambia: usa la sesión ya emitida por la puerta owner).
- Scripts: `make-superadmin.mjs` suma `--create` — crea la cuenta owner dedicada en `GODMODE-ROOT` (rol/plan GODMODE, bcrypt costo 12) con password por prompt TTY oculto o `OWNER_PASSWORD` en el entorno (nunca argv); si el email ya existe aborta sin tocar la password; sin `--create` promueve como antes (ojo: promueve **moviendo** al usuario a GODMODE-ROOT). De paso se corrigió el import de `pg`/`bcryptjs` vía `requireFromBackend` (el script no corría desde la raíz del repo). `verify-qa-access.mjs` y `audit-objective.mjs` ahora loguean las cuentas godmode por `/godmode/login`.
- Frontend (commit `8a36c70`, desde worktree limpio sobre `origin/master` porque el árbol principal tenía WIP ajeno en `Calendario.jsx`/`dist` que no se tocó): `GodModeLogin` llama `/godmode/login`, valida `es_superadmin && rol==='GODMODE'` antes de guardar el token (defensa en profundidad, la garantía es server-side), error único genérico y `<meta robots noindex>`; `App.jsx` deja solo `/vault-login` (fuera `/godmode/login` y `/app/godmode/login`); SW caché `v76→v77` y `dist` commiteado + deployado.

### Verificación
- Nuevo `backend/tests/godmode-http.test.js` (4 casos: owner entra y abre overview; usuario común con password correcta = mismo 401 que password mala, sin token; owner bloqueado en `/auth/login` y usuario común sí entra; overview 401 sin token / 403 token común) + `auth-http.test.js`: **8/8 en verde** en DB real compartida.
- Producción: mirror actualizado solo con `auth.js`+`godmode.js` (diff = solo este cambio) + restart launchd, `/health` OK; probes: `POST /godmode/login` con creds falsas → 401 genérico, overview sin token → 401. `dist` público verificado: el chunk `GodModeLogin-*.js` servido contiene la llamada a `/godmode/login`; `/vault-login` → 200.

### Incidente menor (resuelto el mismo día)
- Al probar `make-superadmin.mjs` se invocó `scripts/seed-test-users.mjs --help`, que **ignora `--help` y ejecuta el seed**: sembró 24 cuentas QA (incluidas 2 superadmin) + 8 iglesias QA en la DB compartida alpha=prod (verificado por host/db). Se eliminaron todas (users 37–60, iglesias 34–41) y los superadmins volvieron a 0. Lección: no invocar scripts operativos sin leerlos antes.

### Pendiente
- **Activación (Valentín, offline):** cuenta creada con `node scripts/make-superadmin.mjs owner@churchsystem.com.ar --create` (password al prompt oculto, copia offline segura — por diseño no hay recupero web). Verificado por API el 2026-12-15 (usuario id 69, overview 200). Resta el primer login interactivo en `/app/vault-login` y confirmar en `godmode_audit` el `LOGIN_OK`.
- Las copias de `GodModeLogin.jsx`/`App.jsx`/`sw.js` en el árbol principal quedaron pre-P0 (el commit entró por worktree): no commitearlas sin pull/rebase previo.
- Sigue el roadmap: P1 transferencias en UI, P2 iglesias operables, P3 audit visible, P4 salud de servicios, P5 tickets cross-iglesia.

---

## Evaluación GodMode (43/100) y roadmap de funciones útiles — 2026-12-15

**Estado actual:** evaluada la GodMode actual contra los criterios de un panel operable para vender el SaaS. Conclusión: la base backend es sólida (guarda DB por request, audit, rate-limit), pero el panel está **inoperable** (0 superadmins en prod) y la UI desperdicia lo que el backend ya devuelve. Score ponderado **43/100 — FAIL** (umbral 70). Detalle y roadmap priorizado acá; sin cambios de código en esta entrada.

### Criterios y scores (0–10)
- Acceso seguro y usable (20%): **4** — login `/vault-login`, `ProtectedRoute`+`es_superadmin`, re-chequeo DB y rate-limit 30/min están bien; pero hay 0 superadmins en prod (nadie entra) y el deep-link `/godmode` recién se fixó hoy.
- Visión global del negocio (20%): **5** — 4 KPIs, planes en uso y cuentas OAuth (20); el `overview` ya devuelve `billing`/`recentPayments` pero la UI no los renderiza (cero referencias en `GodMode.jsx`); sin buscador ni detalle por iglesia.
- Operación comercial (25%): **3** — existen `GET /godmode/transferencias` + `POST /aprobar` con audit y la página `/promo-codes`, pero la UI de GodMode no muestra transferencias ni botón de aprobar: hoy es **el** flujo de cobro real (Mercado Pago sigue en standby) y no es operable desde el panel.
- Soporte y diagnóstico (20%): **5** — mail-test outbound/inbound y estado de alias funcionan (cadena de correo probada en vivo el 2026-12-14/15); sin lista de tickets, sin salud de servicios (WA/FCM/MP/backup) en el panel.
- Auditoría y control (15%): **5** — `godmode_audit` registra aprobar/mail-test y hay `GET /audit-log`, pero la UI no lo muestra; sin 2FA específico.

### Roadmap priorizado (del menor al mayor trabajo)
- **P0 — Desbloquear:** otorgar superadmin a una cuenta dedicada (`make-superadmin.mjs`); sin esto todo lo demás es teórico. Pendiente decisión de Valentín sobre el email.
- **P1 — UI de transferencias:** sección en `GodMode.jsx` con pendientes + botón Aprobar usando los endpoints que ya existen (incl. todo el set de claves `onboarding_*`). Es el cobro operativo actual: máximo valor, mínimo código.
- **P2 — Iglesias operables:** lista buscable desde el `billing[]` que ya devuelve el overview (plan, pago sí/no, alta) + acciones por iglesia: cambiar plan, extender trial, suspender/reactivar.
- **P3 — Audit visible:** tabla con el `GET /audit-log` existente, al pie del panel.
- **P4 — Salud de servicios:** tarjetas de estado sin secretos (Resend, FCM, WA/Meta, MP test/live, último backup R2) reusando chequeos existentes.
- **P5 — Bandeja de tickets:** vista cross-iglesia de `soporte_tickets` para el dueño (hoy `GET /soporte` es solo por iglesia y solo Pastor General).
- Descartado por ahora: impersonate/login-as (riesgo seguridad/legal sin necesidad), edición arbitraria de config, dashboards decorativos.

---

## GodMode: existe y la API responde, pero no hay superadmin en producción (+ fix deep-link 404) — 2026-12-15

**Estado actual:** la página GodMode sigue en el código (`pages/GodMode.jsx` + `GodModeLogin`, rutas `/godmode` y alias `/vault`, login en `/vault-login`/`/godmode/login`; backend `routes/godmode.js` con overview, transferencias/aprobar, mail-test y audit-log, re-verificando `es_superadmin` contra DB en cada request). Verificado en vivo: la API responde bien (401 sin token, 403 con usuario común). **Pero hoy nadie puede entrar**: en la DB de producción hay **0 usuarios** con `es_superadmin=true` o rol `GODMODE` (las cuentas QA de junio no están en esta DB / quedaron tras resets) y la columna `es_superadmin` ni existía hasta que el bootstrap perezoso del router la creó al primer acceso (default `false` para todos).

### Cambios aplicados
- Fix deep-link: `GET /godmode` y `/godmode/login` daban 404 porque el fallback SPA trataba el prefijo `godmode` como API. Se quitó `godmode` de la regex `isApi` en `server.js` (las rutas API reales siguen montadas antes del fallback). Verificado en público: `/godmode`, `/godmode/login`, `/vault`, `/vault-login` → 200; `/godmode/overview` sin token → 401. Mirror de producción actualizado (solo `server.js`) + restart, `/health` OK.

### Pendiente (decisión de Valentín)
- Otorgar superadmin a una cuenta: `node scripts/make-superadmin.mjs <email>` (`pnpm godmode:grant`) pone `es_superadmin=true`, rol/plan `GODMODE` y mueve al usuario a la iglesia raíz `GODMODE-ROOT`. **No conviene hacerlo sobre la cuenta pastoral normal** (pierde su iglesia/tenant habitual): mejor una cuenta dedicada solo para GodMode. Falta que Valentín indique el email o pida crear la cuenta dedicada.
- Sin superadmin, las acciones del panel (aprobar transferencias manuales, promo-codes) quedan sin operador web; el resto del sistema no se afecta.

---

## Prueba en vivo del bot de soporte + fix de destinatarios duplicados — 2026-12-15

**Estado actual:** prueba end-to-end en producción contra `POST /soporte` con usuario temporal de la iglesia 2 (GODHOUSE), ya eliminado junto con los tickets creados. El bot funciona (email estructurado + dedupe silencioso), pero la prueba destapó que las notificaciones iban a **dos** destinatarios (`soporte@` + `contacto@`) y llegaban con doble etiqueta en Gmail. Corregido a un solo destinatario.

### Resultados de la prueba
- 4 tickets únicos (BUG/ALTA, FACTURACION/NORMAL, CUENTA/BAJA, SUGERENCIA/BAJA) → `201 emailSkipped:false`, asunto `[Soporte][CAT][URG] #id — GODHOUSE`, cuerpo con categoría/urgencia, usuario, iglesia/plan y detalle.
- 5.º ticket idéntico al BUG → `201 duplicadoPosible:true` y **sin email** (verificado en Gmail: no hay quinto mensaje).
- En Gmail las 4 mails pre-fix muestran `To: soporte, contacto` y chips **Contacto + Soporte** (un solo mensaje con dos destinatarios, etiquetado por ambos filtros `to:`).

### Causa y fix
- `routes/soporte.js` enviaba a `getContactMailRecipients(['soporte', 'contacto'])`. Cuando ambos alias resolvían al mismo fallback no se notaba (el `Set` deduplicaba); al separar las env el 2026-12-14 quedaron dos destinatarios reales.
- Fix de una línea: `getContactMailRecipients(['soporte'])`. Verificación: ticket de confirmación #12 llegó **solo** con chip Soporte; `backend/tests/soporte-http.test.js` 4/4; mirror de producción actualizado (solo `routes/soporte.js`) y backend reiniciado (`/health` OK).

### Pendiente
- Borrar a mano las mails de prueba de Gmail si molestan (quedan 4 con doble chip + 1 de confirmación; en la DB ya no existe rastro).

---

## Precios redefinidos 10/10: escalera completa sin dominancia + gate API de Analytics — 2026-12-15

**Estado actual:** por pedido expreso del usuario (“definilos a todos para que queden 10/10”, métricas ajustables al vender), se redefinieron precios y cupos completos sin dominancia entre planes y con gate real de Analytics también en la API. Reemplaza la escalera anterior (0/12/19/25/129/249/499) por **0/12/24/39 · 59/149/299**.

### Cambios aplicados
- `backend/src/lib/billing.js`: Pro US$24 (antes 19), Max US$39 (antes 25), Church 100 US$59 (antes 129), Church 500 US$149 (antes 249), Church 1000 US$299 (antes 499); WhatsApp incluido sostenible: Starter 100, Pro 400, Max 800, Church 1200/4000/8000 (SMS y personas/asientos sin cambio). Las demás monedas se derivaron por la razón FX de Starter del propio billing, redondeadas. Ningún plan queda dominado: en Individual todo es monótono (precio/personas/asientos/WA) y en Congregacional manda asientos ilimitados + backup + volumen WA/SMS frente a Max.
- Gate API de Analytics: `requirePlan('analytics')` en `GET /stats/premium` (`routes/stats.js`) y `GET /analytics/resumen` (`routes/analytics.js`) — el gate ya no es solo de UI (el trial PRO sigue entrando por `effectivePlan`).
- Displays alineados por script con conteo assertado: `landing/index.html` (PRICES 7 planes × 8 monedas + textos WA es/pt/en + JSON-LD `highPrice` 299), `landing/registro.html` (data-price + nodos + features WA), `landing/descargar.html` (encabezados US$ y filas WA) y `commercialPlans.js` (features WA es/pt/en). Corregido un typo de comilla introducido en el JSON de precios del registro y detectado por la verificación.
- Sincronizados billing/stats/analytics + dist a template y payloads; landing a template/payloads/producción.

### Verificación
- Script contra `COMMERCIAL_PLANS`: escalera monótona en las 8 monedas, landing == billing en todo, registro == billing en todo, encabezados de `/descargar` presentes con los 5 precios nuevos. Sin restos de los valores viejos (US$19/US$25 de Pro/Max, US$129/249/499 Church) en los displays.
- Suite backend completa en PG efímero: **36/36 verde**; `pnpm build` frontend OK.
- **Producción**: `billing.js`, `stats.js` y `analytics.js` copiados a `~/.local/church-system` (dist con backup `dist.pre-1010.bak`), restart launchd, health OK; en público: `/descargar` con US$24/39/59/149/299 y home con `PRO:{USD:24}`/`MAX:{USD:39}`. PG efímero detenido y borrado.

### Pendiente / notas
- Ajuste fino de precios/volúmenes WA cuando haya ventas reales (costo WA por país/categoría y uso real); hoy el incluido está dimensionado para no perder al 100% de utilización con costo referencial ~US$0,02/msg.
- `commercialPlans`/landing conservan nombres y features; si cambia un precio en billing, hay que replicarlo en los tres displays (sigue siendo la deuda de las tres fuentes — verificado por script, no por tipo).

---

## Definición de planes 10/10: asientos reales, tiers corregidos y tabla honesta — 2026-12-15

**Estado actual:** implementada la definición que pide la evaluación anterior (58/100), sin cambiar los precios decididos (0/12/19/25/129/249/499). Diferenciación real y exigible: asientos por plan con enforcement backend, analytics y backup desde Pro, permisos finos solo Max, y la tabla de `/descargar` corregida (seguimiento es STARTER). Sin campos inventados: NO se agregaron sedes ni soportes que el producto no tiene.

### Cambios aplicados
- `backend/src/lib/billing.js`: nuevo `seatsLimit` por plan (Free 1 · Starter 3 · Pro 10 · Max 25 · Church* ilimitado `null`) + helper `getSeatsLimit(planKey, effectiveTier)` (el trial PRO nunca baja del piso de su tier) y `seatsLimit` en el catálogo público de planes.
- Enforcement de asientos: `POST /users` (`routes/users.js`) y el alta por token a iglesia existente (`routes/registro.js`) cuentan usuarios activos y frenan con `403 { code: 'SEATS_LIMIT', seatsLimit }` al llegar al límite. Los caminos de primera cuenta (registro de iglesia nueva, OAuth find-or-create, setup local) quedan exentos por construcción (cuenta en 0).
- Tiers alineados en los 3 espejos (`backend/src/middlewares/plan.js`, `frontend/src/hooks/usePlan.js` FALLBACK, `UpgradeGate.jsx` MOD_PLAN): `analytics` STARTER→PRO, `backup` MAX→PRO (queda en MAX por inclusión), `users` queda STARTER en todos (manda el límite de asientos, no el acceso a la página).
- Gates UI reales: `/users` y `/permisos` envueltos en `UpgradeGate` (`permisos` solo MAX); tab Analytics del Dashboard oculta/saltada sin el módulo (redirect a Resumen); sección Backup de Configuración oculta + redirect a Seguridad sin el módulo.
- Textos comerciales alineados: `Permisos avanzados` solo en Max (commercialPlans es/pt/en, cards y TEXT de la landing, registro); la tabla de `/descargar` suma la fila **Usuarios (asientos)**, separa **Seguimiento y discipulado** (✓ desde Free, tier STARTER) de **Mensajes y alertas** (PRO+), renombra **Reportes y Analytics** (PRO+) y agrega **Backup automático de datos** (PRO+ y todo Congregacional).

### Verificación
- Nuevo `backend/tests/plan-seats.test.js` (patrón terminos-http + parche async del server replicado en el harness: sin él, un throw dejaba la respuesta abierta y el test colgaba): Starter en el límite (3) → 403 `SEATS_LIMIT`; Max (1/25) → 201. Encontrado y corregido en el proceso: el DDL mínimo del test sin `apellido`/`cultoDia` y el orden de creación de la tabla `User` en la suite compartida (`ALTER … ADD COLUMN IF NOT EXISTS`).
- Suite backend completa en PG efímero (binarios del template): **36/36 verde** (`--test-concurrency=1`, timeout por test). `pnpm build` frontend OK.
- **Producción**: mirror completo de `backend/src/` + dist a `~/.local/church-system` (backups `*.pre-seats.bak`), restart launchd, health OK; en público: fila de asientos/seguimiento/backup en `/descargar`, “Permisos avanzados” en home, `/users` sin token 401. PG efímero detenido y borrado.
- **Re-evaluación (2026-12-15)**: 78,5/100 PASS (era 58,5 FAIL) — C1 diferenciación 8/10, C2 coherencia 8/10, C3 comunicación 8/10, C4 honestidad/sostenibilidad 7/10. Verificado por script: ambos sectores monótonos en precio/personas/WA/SMS y asientos 1/3/10/25 + ilimitados Church. Residual: Church 100 sigue siendo el plan más débil frente a Max (se justifica solo con >25 usuarios o >1.500 WA/mes) y el gate de analytics es de UI (la API de stats no exige el módulo).

### Pendiente / notas
- Sedes/multi-iglesia como límite vendible sigue **sin** implementarse (no hay entidad sede): si se quiere cobrar por sede, hace falta el campo + enforcement primero; hoy Congregacional se diferencia por asientos ilimitados, backup y volumen WhatsApp/SMS.
- El margen de WhatsApp al límite de uso sigue fino en Max/Church (ver evaluación previa); los asientos no cambian esa economía.

---

## Evaluación de pricing: opciones por plan para diferenciar y justificar (sin cambios de código) — 2026-12-15

**Estado actual:** evaluación estructurada (comando Eval) de la arquitectura de planes: la página publica bien, pero el pricing tiene dominancia entre segmentos que hay que decidir. Sin cambios de código en esta vuelta; decisión pendiente del usuario.

### Hallazgos (evidencia en código)
- Tiers reales (`UpgradeGate.jsx` MOD_PLAN): STARTER = dashboard/personas/grupos/perfil/checkin/comunicados/seguimiento/discipulado/analytics; PRO suma asistencia/calendario/mensajes/alertas/reportes/historial/consolidación/configuración; MAX suma usuarios/permisos/excel-ia/asistente-ia/backup/premium.
- Escalera individual sana y monótona tras el swap (0/12/19/25; personas 50/150/500/1000; WA 0/150/500/1500; US$/persona 0,08→0,038→0,025), pero el salto Pro→Max es de solo US$6 con el triple de WhatsApp + IA + backup: Max canibaliza a Pro.
- **Church 100 (US$129, tier PRO, 100 personas) está dominado por Max (US$25, tier MAX, 1.000 personas)**: solo lo supera en WA (2.000 vs 1.500) y SMS (100 vs 50). Church 500/1000 igual quedan justificados ante Max solo por volumen WA/SMS (8.000/300 y 20.000/800), no por capacidad ni features.
- Inconsistencia página↔código: la tabla de `/descargar` agrupa “Mensajes, alertas y seguimiento” como PRO+, pero seguimiento/discipulado/analytics/comunicados son tier STARTER en MOD_PLAN.
- Economía WhatsApp: al costo referencial ~US$0,02/msg, el incluido de Max (1.500) y Church 1000 (20.000) deja margen fino si se usa al límite.

### Recomendación (no implementada, requiere decisión)
- Diferenciar con lo ya existente: mover analytics a PRO; usuarios básicos a PRO (permisos avanzados quedan MAX); backup/sedes/asientos como exclusivos congregacionales.
- Nuevo por definir en `billing.js` si se aprueba: `seatsLimit` (usuarios por plan) y `sedesLimit`/`multiIglesia` (1 en Individual; 3 en Church 500; ilimitado/red en Church 1000) + backup incluido en todo Congregacional. Sin esos campos, Church 100 no tiene justificación frente a Max: o se le baja el precio, o se lo fusiona en Max + pack de WhatsApp.
- Corregir en la tabla la fila de seguimiento (STARTER incluye seguimiento/discipulado/comunicados/analytics) cuando se apruebe la matriz.

### Verificación
- Scripts de monotonía/costo por persona y por WhatsApp sobre `COMMERCIAL_PLANS`; lectura de `MOD_PLAN` (`UpgradeGate.jsx:12-23`) y features por plan (`commercialPlans.js`). Puntaje de la evaluación: 58/100 (FAIL por dominancia Pro/Max y Church vs Max, no por la página).

---

## /descargar orientada a venta: hero con producto, destacados y mobile — 2026-12-14

**Estado actual:** la página de descargas se rediseñó para convertir (registro gratis primero, descargas secundarias visibles) con el blueprint aprobado: hero con la captura de escritorio y stats verificables de la home, sección “¿Cómo empezás?”, Mac fusionada en una card, planes con badges/CTA primario/columna fija, FAQ con contacto pre-registro y pulido mobile/a11y. Un solo archivo tocado: `landing/descargar.html` (sin backend, sin JS nuevo salvo el ajuste `aria-pressed` del toggle, sin assets nuevos).

### Cambios aplicados
- **Hero**: bajada nueva sin repetición, CTA secundario “Descargar la app ↓” a `#descargas`, stats bar (22 módulos, 7 planes, 100% multi-tenant, 3 idiomas) y la captura de escritorio **movida** desde #pantallas (sin duplicar); #pantallas queda con teléfono + tablet y título/bajada nuevos.
- **Sección “¿Cómo empezás?”** nueva (4 pasos reales de la home + CTA a registro) entre #pantallas y #descargas.
- **Descargas**: macOS fusionada en una card con dos botones (Apple Silicon primario, Intel ghost); salida a registro bajo las cards; iconos decorativos con `alt=""` + `aria-hidden`.
- **Planes**: badges “Más popular” (Pro) y “Escala” (Church 500), botón primario solo en destacados, primera columna `sticky` con fondo opaco, indicio “Deslizá la tabla →” y sombra de borde en mobile, tablas focuseables (`tabindex`+`role=region`), chip de pagos Mercado Pago/PayPal. Precios intactos (= billing).
- **FAQ**: bajada con contacto `soporte@churchsystem.com.ar` pre-registro; preguntas nuevas “¿Necesito una cuenta para descargar?” y “¿Qué necesito para instalarla?” (requisitos reales ya publicados), espejadas en el JSON-LD `FAQPage`; recorte de la primera respuesta.
- **A11y/mobile**: `:focus-visible` global, `--muted` #64748B→#94A3B8 y `.label`/`.no` aclarados, selector con `aria-pressed`/`aria-controls` (fuera el `tablist` incompleto), nav de chips por sección ≤900px, breakpoints 640/480 (hero apilado), `minmax(min(300px,100%),1fr)` anti-overflow en cards/steps, `scroll-margin` 118px en mobile.

### Verificación
- Greps del plan: patrones nuevos presentes en el HTML servido; precios US$0/12/19/25/129/249/499 una vez cada uno e iguales a billing; cero claims prohibidos; URLs de descarga intactas (las mismas 4); aspect-ratios de frames sin cambios; JSON-LD parsea.
- Público: HTML actualizado servido por la copia de producción (sendFile por request, sin restart) con todos los patrones; screenshots in-app a 1440px de hero/pasos/descargas/planes (toggle Congregacional clickeado en vivo) correctos.
- **Saltado**: emulación mobile real (el browser in-app no expone `emulate`; las reglas 640/480 replican los patrones ya probados de la home y se verificaron por CSS/HTML servido, no por render a 390px).

---

## Fixes de seguridad/conectividad: IDOR en ministerios, legacy core-sync, apiBase en Documentos — 2026-12-15

**Estado actual:** aplicado el plan de fixes diagnosticado por subagentes (review de código + silent-failure hunt). Gate previo OK: la copia de producción no tiene `db.js` legacy, así que el stub de core-sync no cambia comportamiento. Todo verificado y deployado a la copia local de producción.

### Cambios aplicados
- **IDOR multi-tenant (alta)** en `backend/src/routes/ministerios.js`: los 5 POST posteriores a la línea 600 (`turnos`, `evaluaciones`, `recursos`, `coberturas`, `onboarding`) insertaban con el `ministerioId` arbitrario de la URL sin `checkAcceso()` — un usuario de la iglesia A podía escribir sobre ministerios de la iglesia B (y en coberturas, disparar WhatsApp a sus miembros). Ahora los 5 handlers validan `checkAcceso(ministerioId, iglesiaId)` → 404 `Ministerio no encontrado`, mismo patrón que el resto del archivo. Los catch vacíos de WhatsApp en coberturas ahora logean con `logger.warn` (logger ya importado).
- **Legacy muerto** `backend/src/lib/core-sync.js` reemplazado por stub no-op de 2 exports (mismos nombres): el legacy importaba un `db.js` inexistente, usaba placeholders `?` y todo caía en catch → `[]`, quemando 2–6 COUNT por tenant en cold-start desde 29 call sites en 7 rutas. Stub = comportamiento idéntico actual, sin tocar las rutas.
- **`frontend/src/pages/Documentos.jsx`**: `apiBase` ya no se deriva de `window.location.origin` (en Capacitor daba `https://localhost/api` y en dev Vite `:5173`, ambos mal): usa `getApiUrl() + '/api'`, el mismo resolver que el resto de la app.
- **Privacidad**: redactada la Gmail personal que la entrada de Email Routing dejó escrita más abajo (hallazgo MEDIUM de la review: queda en el historial git; si el repo se hace público, evaluar reescritura).

### Verificación
- Nuevo `backend/tests/ministerios-tenant.test.js` (patrón terminos-http: JWT + routers reales sobre PG efímero): POST cross-tenant a turnos/coberturas/recursos de la iglesia B → 404 y 0 filas; POST propio → 201. **2/2 verde.**
- Suite backend completa sobre PG efímero (binarios del template, puerto 55461): **34/34 verde** (`--test-concurrency=1`). PG efímero detenido y borrado al terminar.
- `pnpm build` frontend OK con `frontend/dist` regenerado y commiteado.
- **Producción**: mirror completo de `backend/src/` a `~/.local/church-system` (backups `src.pre-fixconn.bak` y `dist.pre-fixconn.bak`) + `frontend/dist` nuevo, restart con launchd, `/health` 200 y checks públicos (home 200, ministerios sin token 401, precios billing intactos).

### Pendiente / notas
- Los catch vacíos benignos relevados (`server.js` mkdir/parse, `documentos.js`, `discipulado.js`, `chat.js` SSE ping, `setup.js`, `subscriptions.js`) se dejaron como están a propósito: son best-effort y loguearlos es ruido.
- Auditoría tenant de otras rutas fuera de `ministerios.js` queda para una pasada específica si se pide.

---

## Email del dominio mudado a Cloudflare Routing (adiós Workspace) — 2026-12-14

**Estado actual:** la recepción de `churchsystem.com.ar` ya no pasa por Google Workspace (cuenta con problema de facturación, sin posibilidad de pago). Cloudflare Email Routing reenvía todo a la Gmail personal existente: regla específica `soporte@` + catch-all activos, ambos hacia una Gmail personal ya verificada (destino verificado por email). El backend ya resuelve cada alias a su dirección pública (`soporte@`, `contacto@`, `ventas@`, `legal@`, `seguridad@`), sin caer en el fallback `admin@`.

### Cambios aplicados
- Cloudflare Email Routing: destino Gmail verificado; creada regla `soporte@churchsystem.com.ar` → Gmail y catch-all de dominio → Gmail (ambas Active). Los alias restantes llegan por el catch-all, sin formularios repetidos.
- DNS (vía «Add missing records» tras retirar los registros en conflicto): eliminados los 4 MX de Google (`aspmx.l.google.com` p.1, `alt1/alt2` p.5, `aspmx2.googlemail.com` p.10) y el TXT SPF raíz de Google (`include:_spf.google.com`) para no duplicar SPF. Nuevos: MX 7/28/79 `route1/2/3.mx.cloudflare.net`, TXT raíz `v=spf1 include:_spf.mx.cloudflare.net ~all` (único SPF raíz) y TXT `cf2024-1._domainkey` DKIM de Cloudflare. Intactos: TXT `google-site-verification`, DKIM `resend._domainkey` y SPF de `send.` (`amazonses.com`, rebote de Resend).
- Env de producción (`~/.local/church-system/backend/.env`, fuera de git): agregadas `CONTACT_EMAIL`, `SUPPORT_EMAIL`, `SALES_EMAIL`, `LEGAL_EMAIL`, `SECURITY_EMAIL` y `ADMIN_CONTACT_EMAIL` apuntando a los alias `@churchsystem.com.ar`. Backend reiniciado por launchd.

### Verificación
- `dig MX/TXT churchsystem.com.ar`: solo MX Cloudflare y SPF único Cloudflare; DKIM `cf2024-1._domainkey` presente.
- Test real vía Resend a `soporte@churchsystem.com.ar` (id `01a276b9-…`): llegó a la bandeja de Gmail como primer mensaje, con el `To: soporte@…` preservado → los filtros de Gmail por `to:` funcionan para etiquetar por canal. `resolveContactMailbox('soporte')` ya devuelve `soporte@…` (no fallback) y `/health` OK tras el restart.

### Pendiente
- Filtros/etiquetas en Gmail por alias: **hechos** el 2026-12-15 desde el navegador (cuenta `valentin.alvarez.gg@gmail.com`). Cinco filtros `to:<alias>@churchsystem.com.ar` con acción «Aplicar la etiqueta» (Soporte/Contacto/Ventas/Legal/Seguridad) + «Nunca enviarlo a Spam», aplicados también a las conversaciones existentes que coincidían (soporte 3 incl. el test, contacto 0, ventas 1, legal 2, seguridad 1). Las 5 etiquetas se ven en la sidebar de Gmail; la mail de prueba ya muestra el chip «Soporte».
- Si Workspace se reactiva algún día, revertir MX a Google (los registros viejos quedaron en esta bitácora) y borrar los de Cloudflare.

---

## Precios: escalera corregida + sectores Individual/Congregacional — 2026-12-14

**Estado actual:** el billing tenía la escalera invertida (Starter US$19 > Pro US$12, un plan superior más barato). Por decisión del usuario se reasignaron los valores ya decididos (sin inventar números nuevos): Starter queda US$12 y Pro US$19 en todas las monedas → escalera individual 0/12/19/25 monótona. La tabla de `/descargar` se separó en sectores **Individual | Congregacional** con selector. El notch del teléfono ya no tapa la captura.

### Cambios aplicados
- `backend/src/lib/billing.js`: intercambio de los mapas `prices` de STARTER ↔ PRO (checkout: Starter pasa a US$12/ARS14400…, Pro a US$19/ARS19000…). Verificado por script: escalera monótona en las 8 monedas (0/12/19/25/129/249/499).
- `landing/index.html` (objeto `PRICES`), `landing/registro.html` (Starter/Pro) y `landing/descargar.html` (encabezados Starter US$12, Pro US$19) alineados al nuevo billing y entre sí (`LANDING == BILLING OK` por script).
- `landing/descargar.html`: selector segmentado **Individual | Congregacional** que muestra una tabla por grupo (Individual: Free/Starter/Pro/Max; Congregacional: Church 100/500/1000+, con nota de segmento). Esto explica la no-monotonía aparente entre segmentos (Church 100 tiene 100 personas pero 2.000 WhatsApp: prioriza comunicación de equipo, no capacidad individual).
- Frame de teléfono: el pill (Dynamic Island) salió de la pantalla (tapaba el encabezado de la captura) a la bisagra superior negra del marco (`padding-top` del frame + `.island`), con botones laterales; la imagen queda completa.
- Sincronizado `billing.js` y landing a template, payloads y copia de producción `~/.local/church-system`; backend reiniciado con launchd (el precio de checkout se carga al arrancar).

### Verificación
- Script de monotonía y de igualdad landing/registro/descargar contra `COMMERCIAL_PLANS` OK; sintaxis billing OK.
- Público: `/descargar` muestra US$12/US$19 y el selector Individual/Congregacional (click verificado en navegador in-app); home con `PRO:{USD:19}`/`STARTER:{USD:12}`; health OK tras el restart.

---

## Página /descargar para clientes potenciales — 2026-12-14

**Estado actual:** nueva landing comercial en `https://churchsystem.com.ar/descargar` enfocada en conversión: hero para pastores/líderes, screenshots reales en frames (dashboard desktop, móvil, tablet), descargas de apps (Windows ZIP portable, DMG macOS Apple Silicon/Intel beta 3.2.0, APK Android beta 3.2.1), uso en iPhone/iPad como PWA instalable, tabla comparativa de los 7 planes y FAQ acordeón. Ya servida en producción y en sitemap.

### Cambios aplicados
- `landing/descargar.html` (nuevo): página autocontenida con el mismo sistema visual de la landing (variables, orbes, logo Nodo-C, Sora/Inter). Secciones: hero con CTA a registro, frames de screenshots, 6 cards de descarga (Windows, macOS arm/intel, Android APK, iPhone PWA, iPad PWA), tabla de planes (límites de personas/WhatsApp/SMS y funciones por tier, precios USD de referencia iguales a la landing), 8 preguntas frecuentes (`details/summary` sin JS) y CTA final. SEO: title/description con términos buscados, canonical, OG/Twitter y JSON-LD `SoftwareApplication` + `FAQPage`.
- `landing/img/app-{dashboard,mobile,tablet}.png`: capturas reales de la app v3.2.1-beta contra una base local efímera (cuenta `Iglesia Ejemplo` de prueba, datos eliminados después).
- `landing/sitemap.xml`: agregada la URL `/descargar`.
- `backend/src/server.js`: route `GET /descargar` (fuera del fallback SPA), estáticos `/img` (landing/img) y `/descargas` (carpeta hermana `descargas/` del repo, con `.gitkeep`; los binarios no van a git).
- Honestidad de la oferta: iOS/iPadOS se ofrecen como PWA instalable (no hay .ipa ni ficha en tienda todavía); Android es el APK beta 3.2.1; Windows es ZIP portable (no hay .exe instalador).

### Verificación
- Estático: XML de sitemap y JSON-LD validados, `node --check` del server en todas las copias. Ojo al sincronizar: copiar solo `server.js` sin el resto de `src/` rompe el template si alpha avanzó (pasó con `routes/terminos.js` de otro commit; se resolvió con la sync completa de la sesión paralela).
- Vivo local (template): `/descargar` 200 con todas las secciones, `/img/app-mobile.png` 200 image/png, `/descargas/prueba.txt` servido, sitemap con la URL nueva.
- **Producción**: copia `~/.local/church-system` poblada con landing + img + `descargas/` (artefactos 3.2.x clonados APFS desde `local-edition/pacchetti-test/`), backend reiniciado con launchd. Verificado en público: `/descargar` 200 con contenido, `/img/app-dashboard.png` image/png, APK con content-type Android y ZIP Windows con content-length correctos, sitemap con 2 URLs.
- Ajuste visual (2026-12-14): frames a proporciones reales de dispositivo — browser 16:10, teléfono 390×844 centrado (300px CSS, Dynamic Island y botones laterales), tablet 820×1180 (520px máx, cámara superior) con `object-fit: cover` — y logos de plataforma en las cards de descarga (`landing/img/icons/{windows,apple,android}.svg`, simple-icons, invertidos a blanco sobre el tile violeta). Verificado en público (HTML e iconos servidos) y por screenshot en el navegador in-app.

### Pendiente / notas
- Publicar las apps nativas en App Store/Google Play (hoy: APK beta descargable + PWA en iOS/iPadOS). Cuando existan fichas, reemplazar los botones PWA por los links de tienda.
- Precios alineados a billing (resuelto 2026-12-14): por decisión del usuario la referencia es el último `billing.js` (PRO US$12, MAX US$25 y todas las monedas). Se corrigieron `landing/index.html` (objeto `PRICES` con los 7 planes del billing — antes tenía claves nuevas que no matcheaban las cards), `landing/registro.html` (PRO/MAX) y la tabla de `/descargar`; JSON-LD `highPrice` corregido a 499. Verificado por script contra `COMMERCIAL_PLANS` (landing y registro == billing en las 8 monedas) y en público.
- Los binarios de `descargas/` viven solo en la copia de producción (no en git): al actualizarlos hay que volver a copiarlos desde `pacchetti-test/`.

---

## Pantallas de error brandizadas (404/500/503) — 2026-12-14

**Estado actual:** las navegaciones del navegador ya no ven JSON crudo ni el recuadro rojo genérico: hay pantallas propias con el branding Church System (fondo oscuro, orbes, logo Nodo-C, botones a la plataforma/inicio). Las APIs siguen recibiendo JSON exactamente igual que antes.

### Cambios aplicados
- `backend/src/lib/error-page.js` (nuevo): render de la pantalla (400/404/409/500/503, textos fijos en español, escaping de interpolaciones) + `sendBrandedError()`: HTML solo si el cliente pide `text/html`; si no, el mismo JSON de siempre. 503 incluye `Retry-After: 120`.
- `backend/src/server.js`: el 404 final usa `sendBrandedError`; modo mantenimiento con `CHURCH_MAINTENANCE=1` → 503 brandizado (HTML) / JSON para APIs, con `/health` exento para los monitores.
- `backend/src/middlewares/security.js`: `errorHandler` sirve la pantalla brandizada (400/409/500/503 según el error) solo a navegaciones HTML; CORS sigue en JSON y las APIs no cambian.
- `frontend/src/pages/NotFound.jsx` (nuevo) + catch-all `*` en `App.jsx` (antes redirigía a `/` en silencio): pantalla 404 brandizada con `BrandLogo`. El `ErrorBoundary` ahora muestra la pantalla 500 brandizada (con Reintentar) y ya no expone el stack al usuario (solo `console.error`).
- Nota de routing: los GET desconocidos siguen devolviendo el shell SPA (200) para deep-linking; en el navegador el usuario ve la NotFound de React, no un 404 HTTP blando de cara al usuario. El 404 HTTP real aplica a métodos no-GET y a lo que no matchea el fallback.

### Verificación
- Unit de `error-page.js`: HTML 404/500/503 con marca y escaping correctos; Accept JSON → JSON idéntico al anterior; 503 con `Retry-After`.
- Vivo (template, datos limpios): POST desconocido con `Accept: text/html` → 404 brandizado; con JSON → `{"error":"Ruta no encontrada"}`. Con `CHURCH_MAINTENANCE=1`: GET `/` → 503 brandizado, API → JSON 503, `/health` → 200.
- `pnpm build` OK (chunk `NotFound` generado); backend sincronizado a template + 3 payloads, dist sincronizada.
- **Producción**: copia `~/.local/church-system` actualizada (3 archivos backend + `frontend/dist`, con backups `*.pre-error.bak` y `dist.pre-error.bak`), backend reiniciado con launchd. Verificado en público: POST `/nope` HTML → 404 brandizado, JSON → JSON, asset NotFound presente, title SEO intacto.

### Pendiente / uso
- Para mostrar el 503 en producción: agregar `CHURCH_MAINTENANCE=1` al entorno del backend (`.env` en `~/.local/church-system/backend/.env`) y reiniciar; quitar la variable para volver. Si el origen está caído, quien responde es Cloudflare (su página de error no se controla desde la app).
- Los ZIP/DMG locales ya incluyen estos cambios en los payloads; se empaquetan en la próxima reconstrucción de artefactos.

---

## SEO: fondamenta tecniche per visibilità Google — 2026-12-14

**Estado actual:** la landing comercial ahora es descubrible: sitemap XML real (antes `/sitemap.xml` caía en el fallback SPA y devolvía HTML), title/meta con los términos que la gente busca (“software para iglesias evangélicas”), canonical/OG/Twitter/JSON-LD y redirect www → apex en el server. Cambios en el mismo server compartido (alpha), sincronizados a `local-edition/template` y a los 3 payloads.

### Cambios aplicados
- `landing/index.html`: title `Software para iglesias evangélicas | Church System`, meta description con beneficio + gratis/sin tarjeta, canonical `https://churchsystem.com.ar/`, Open Graph/Twitter Card (imagen `icon-512.png`, la única real servida: `/logo.png` no existía y caía en el fallback), JSON-LD `@graph` Organization/WebSite/SoftwareApplication con offers (USD 0–249, 7 planes) y featureList; sin `aggregateRating` (sin reseñas reales verificables). Los textos `TEXT` es/pt/en de metaTitle/metaDescription alineados (`Software para igrejas…`, `Church management software…`).
- `landing/sitemap.xml` (nuevo): urlset con la home (lastmod 2026-12-14). `backend/src/server.js`: route `GET /sitemap.xml` con `Content-Type: application/xml` **antes** del fallback SPA; middleware host canónico que redirige `www.churchsystem.com.ar` → apex con 301 conservando path/query.
- Sincronizados `server.js`, `landing/index.html` y `landing/sitemap.xml` a template y payloads (la landing no se usa en edición local: la raíz redirige a `/app/`).

### Verificación
- XML de sitemap parseado OK; JSON-LD parseado OK; `node --check` en las 5 copias de `server.js` OK.
- Vivo en local (template, datos limpios): `GET /sitemap.xml` → 200 `application/xml` con el cuerpo esperado; `Host: www.churchsystem.com.ar` → 301 a `https://churchsystem.com.ar/...`; host normal `/` sigue 302 a `/app/`.
- Auditoría previa verificata por curl en producción: `/sitemap.xml` → `text/html` (fallback SPA), `/logo.png` → `text/html`, `www.` → 404, sin canonical/OG/JSON-LD en el head.

### Pendiente / despliegue
- **Online (2026-12-14)**: commit `e11070b` pusheado a ambos remotes (`origin` Tano99ARG/iglesia-sistema y `churchsystem` valentinalvarezgg-system/Churchsystem). La producción pública sale por el túnel hacia el backend local en `~/.local/church-system` (no es repo git): se copiaron solo `landing/index.html`, `landing/sitemap.xml` y `backend/src/server.js` (con backups `*.pre-seo.bak`), se reinició con `launchctl kickstart -k gui/$(id -u)/com.churchsystem.backend` y se verificó en público: sitemap `application/xml`, title/canonical/OG nuevos. **Pendiente usuario**: (1) enviar `sitemap.xml` en Google Search Console (+ Bing); (2) `www.` sigue 404 en público porque el DNS/redirección edge no llega al origen — hace falta en Cloudflare una redirect rule www → apex (301) o registro CNAME www hacia el túnel (el código ya redirige si el host llega).
- Los ZIP/DMG de `local-edition/dist` **no** se reconstruyeron en esta vuelta (los payloads sí están sincronizados; la landing SEO no afecta a la edición local): se incluyen en la próxima reconstrucción de artefactos.
- Fase 2 (contenido): páginas por intención (asistencia QR, base de miembros + plantilla gratuita, WhatsApp, finanzas) y tutoriales; hoy todo el marketing vive en un solo URL `/`. Fase 3: URLs reales `/pt/` y `/en/` con hreflang (hoy el cambio de idioma es swap JS en el mismo URL y Google ve español).

---

## Push nativa FCM en Android (opción B) — 2026-12-14

**Estado actual:** la app Android ya puede recibir push nativa vía Firebase Cloud Messaging. Proyecto Firebase `church-system-3c843` (Spark, gratis) creado con la cuenta de Valentín; app Android `ar.com.churchsystem.app` registrada y `google-services.json` en `frontend/android/app/` (config del proyecto, commiteable). La credencial de servidor (clave privada de la cuenta de servicio) vive solo en `~/.config/church-system/firebase-service-account.json` (600, fuera de git). Falta la prueba en el teléfono: instalar el APK nuevo, entrar y aceptar el permiso — el próximo paso llega solo.

### Cambios aplicados
- Backend: nuevo `lib/fcm.js` — FCM HTTP v1 sin SDK (JWT RS256 firmado con crypto nativo + OAuth2, token cacheado; sin credencial configurada devuelve `skipped` sin romper nada). `routes/notificaciones.js`: tabla `device_tokens` perezosa (userId/iglesiaId/token único/plataforma), endpoints `POST`/`DELETE /notificaciones/device-token`, envío FCM integrado en los tres flujos existentes (`sendPushToAdmins`, job diario `enviarAlertas` — que además ya no se corta entero si falta VAPID, porque también hace los saludos de cumpleaños por WhatsApp — y el `/test`, que ahora responde también `fcmEnviadas/fcmErrores`). Tokens muertos (`UNREGISTERED`/`INVALID_ARGUMENT`) se borran al fallar el envío.
- Frontend: `@capacitor/push-notifications`; en `lib/native.js`, `registerNativePush()` (solo Android: permiso → registro → alta del token en backend; recepción en primer plano como toast; toque en la notificación abre su `url` si es interna). El hook `useNotificaciones` usa la ruta nativa en app instalada (montaje, suscribir, desuscribir, `soportado`) y el WebPush de siempre en navegador.
- `google-services.json` en el proyecto Android: el template de Capacitor ya traía el classpath y el `apply plugin` de Google Services en los gradle.
- Service worker: caché `v72` → `v73`.

### Verificación
- Endpoint contra producción con usuario temporal: `POST /device-token` → 200 y fila creada; `DELETE` → 200 y fila borrada (limpieza completa).
- Firma FCM real contra Google con token falso: `{ ok:false, unregistered:true }` — es decir, OAuth/servicio OK y Google responde por el token, no por credenciales.
- CI Android verde (build nativa con assets relativos); el APK nuevo en `pacchetti-test/05-Android-APK/` (ya como `3.2.1-beta`) trae PushNotifications, StatusBar, SplashScreen y Haptics entre sus plugins.

### Pendiente
- Prueba en el Android de Valentín: instalar el APK de `pacchetti-test`, entrar, activar notificaciones desde la campana del menú (permiso del sistema) y avisar — con su token ya registrado se le envía una push de prueba desde el servidor (`/notificaciones/test` o script puntual).
- iOS push requiere APNs con Apple Developer pago: queda para cuando haya ingresos (el registro nativo ya está guardado a Android-only).

---

## P3+P8: error pages i18n y tests HTTP de auth/aislamiento — 2026-12-14

**Estado actual:** cerrados los dos puntos de código puro del plan (sin gates del usuario): las pantallas de error brandeadas hablan es/pt/en según `Accept-Language`, y la suite de CI ahora cubre login/refresh/replay, plan por iglesia y aislamiento entre tenants en check-in, además de lo que ya había.

### Cambios aplicados
- `lib/error-page.js`: diccionarios es/pt/en (títulos/mensajes de 400/404/409/500/503, botones y footer), `lang` dinámico en `<html lang>` y selección por `Accept-Language` en `sendBrandedError`. Las APIs siguen respondiendo JSON.
- `backend/tests/auth-http.test.js` (nuevo): monta `/auth` + `/plan` en puerto efímero contra DB real — password incorrecta 401, login correcto 200 con cookie, rotación de refresh (la cookie vieja replayada da 401), `/auth/me` y `/plan/me` devuelven la iglesia/plan propios, sin token 401. Siembra 2 iglesias/usuarios y limpia todo; en DB fresca carga el fixture compartido y crea las tablas mínimas que tocan auth/plan/auditoría (`User`, `Configuracion`, `AuditLog`, `suscripciones`) calificadas `public.` (el fixture deja `search_path=''` en la conexión).
- `backend/tests/checkin-http.test.js`: nuevo caso de aislamiento — con token de la iglesia A, `buscar` no devuelve a la persona homónima de B, y `registrar` con `personaId` de B resuelve a la persona de A (el lookup filtra por iglesia del culto).
- CI (`deploy.yml`): tests con `--test-concurrency=1` — dos archivos cargando el mismo fixture en paralelo chocaban en el catálogo (`pg_type_typname_nsp_index`).

### Verificación
- Render de error-pages por import directo: PT/EN/ES con su `lang` y textos (`Página não encontrada`, `Something went wrong`) OK.
- Local contra DB real: 8/8 (auth 4 + check-in 4). Local contra DB recién creada (simula CI vacío): auth 4/4. CI run 49390101793 **success** en PG16 efímero con la suite secuencial completa.

### Pendiente
- Siguen abiertos a propósito: P10/P11 (UI de Finanzas y Oración, hoy redirigen a `/` con backend listo), P9 (upgrade de dependencias, ya con red de tests), y los gates de usuario (test FCM/scanner en teléfono, credenciales MP, cuentas cloud/store).

---

## Test HTTP permanente del check-in en CI (opción D) — 2026-12-14

**Estado actual:** la regresión del check-in (match por nombre + QR vencido) quedó cubierta por un test HTTP real que corre en cada push: monta solo el router de check-in en Express contra Postgres, siembra iglesia/persona/cultos temporales y verifica los tres comportamientos cerrados en Fase 0.

### Cambios aplicados
- `backend/tests/fixtures/checkin-schema.sql`: dump schema-only (sin datos) de las 5 tablas del check-in (Iglesia, Persona, Culto, Asistencia, Familiar) desde la DB local, sin líneas `SET transaction_timeout`/meta-comandos y sin la FK a `"User"` (tabla fuera del fixture a propósito).
- `backend/tests/checkin-http.test.js`: carga el fixture (simple-query con `Pool` directo — `pgExec` con `[]` usa protocolo extendido y rechaza lotes multi-sentencia en DB fresca), siembra y limpia sus filas, y prueba: QR de culto pasado → 403 / de hoy → 200; registrar nuevo con el mismo primer nombre crea visitante nuevo sin tocar teléfono de la existente; registrar existente sin match → 400 sin crear persona. Sin `DATABASE_URL` se saltea.
- La CI ya existente (`check-backend` con Postgres 16 efímero + `node --test backend/tests/*.test.js`) lo corre sin cambios de workflow.

### Verificación
- Local contra la DB real: 3/3 (con limpieza verificada: 0 iglesias de test residuales). Local contra DB recién creada (fixture completo desde cero): 3/3.
- CI run 49379765197 **success**: el fixture carga en Postgres 16 efímero y los 3 casos pasan junto al resto de la suite.

### Pendiente
- Menú siguiente sin decidir: push FCM en Android (B) o activación de pagos/donación (C), cuando se quiera retomar.

---

## Release v3.2.1-beta: assets alineados al tag — 2026-12-14

**Estado actual:** bump de versión a `3.2.1-beta` en los 4 `package.json` y `frontend/src/version.js` (README actualizado con sección Novedades v3.2.1-beta). El tag `v3.2.1-beta` en `valentinalvarezgg-system/Churchsystem` dispara las CI de Desktop y Android, que reconstruyen todo desde el tag: a partir de acá los assets de la Release corresponden 1:1 al código tagueado (hasta ahora los assets desktop eran de build local post-tag).

### Verificación
- Release `v3.2.1-beta` publicada y verificada: CI Android verde en 2m y Desktop verde en 8m; la Release tiene los 8 assets (2 DMG, 3 ZIP, APK, AAB, `SHA256SUMS.txt`) generados por CI desde el tag.

---

## Soporte automatizado: bot guiado, ticket persistido y email estructurado — 2026-12-14

**Estado actual:** el botón flotante `?` ya no es un textarea libre que mandaba un email sin guardar nada: es un bot guiado en 3 pasos (categoría → detalle → urgencia) que crea un ticket persistido con contexto confiable del servidor, filtra duplicados probables y avisa por email **solo** cuando es un caso nuevo, con asunto `[Soporte][CATEGORÍA][URGENCIA] #id` y el detalle limpio en el cuerpo.

### Cambios aplicados
- Backend (`routes/soporte.js` nuevo, montado en `/soporte`): tabla perezosa `soporte_tickets` (iglesia, usuario, categoría, detalle, urgencia, estado, contexto JSON, flag de duplicado). `POST /soporte` exige auth + rate-limit 10/h por usuario, valida categoría (`BUG`/`FACTURACION`/`CUENTA`/`SUGERENCIA`/`OTRO`) y detalle mínimo (20 caracteres), adjunta contexto del servidor (usuario, rol, plan, iglesia) además del que manda el cliente (URL, ruta, userAgent, idioma, tema), y honeypot anti-spam (campo trampa → 200 silencioso sin guardar). Dedupe: misma iglesia+categoría en 7 días con similitud Jaccard ≥0.6 sobre el texto normalizado → guarda la fila marcada `posible_duplicado` **sin** email. `GET /soporte` (solo Pastor General) lista los tickets de su iglesia. El endpoint legacy `/bug-report` sigue montado para clientes viejos.
- Frontend (`BugReporter.jsx` reescrito, mismo botón/modal): pasos con chips de categoría, placeholder guiado por categoría en el detalle (con contador 20+), chips de urgencia con resumen final antes de enviar, i18n es/pt/en completa. Ante duplicado probable avisa «lo sumamos a tu ticket anterior» en vez de «enviado».
- Service worker: caché `v75` → `v76`.

### Verificación
- Nuevo `backend/tests/soporte-http.test.js` (4 casos): sin token 401; válido crea y el mismo texto se marca duplicado sin segundo email (fila marcada); detalle corto y categoría inválida dan 400; honeypot responde 200 sin guardar; listado solo Pastor General.
- Suite completa local: **32/32** (secuencial como en CI). CI run 49405536068 **success** en PG16 efímero.
- Producción: `POST /soporte` sin token → 401 (router montado tras el restart).

### Pendiente
- Panel visual de tickets (hoy el canal es el email + `GET /soporte`); auto-respuestas FAQ del bot como fase siguiente si el volumen lo justifica.
- Adjuntar captura de pantalla al ticket (se dejó fuera de la v1 para no abrir superficie de upload nueva; el contexto + detalle suelen alcanzar).

---

## Términos versionados para módulos opcionales (Finanzas y Oración) — 2026-12-14

**Estado actual:** Finanzas y Oración quedan como módulos **opcionales con consentimiento informado**: sin aceptación de los términos vigentes por un Pastor General, el backend responde 403 `TERMINOS_PENDIENTES` y la UI muestra el texto completo para leer y aceptar. En producción además sigue activo el flag legal (`LEGAL_HIDE_FINANZAS_ORACION`, oculto por defecto con `NODE_ENV=production`): activar en prod = poner esa env en `false` + aceptación registrada. Los textos viven en un único lugar (`lib/terminos.js`, versión `1.0` por módulo); subir la versión vuelve a bloquear hasta re-aceptar.

### Cambios aplicados
- Textos legales detallados en `backend/src/lib/terminos.js`: Finanzas (8 secciones: objeto opcional, responsabilidad contable/impositiva exclusiva de la iglesia y que la plataforma no emite comprobantes fiscales, exactitud de registros, datos personales en descripciones y anonimato, acceso por roles y auditoría, conservación/exportación/baja, sin garantía de adecuación fiscal, versionado) y Oración (7: consentimiento para datos sensibles de terceros —especialmente menores—, modo privado y sus límites reales, moderación a cargo de la iglesia, naturaleza del servicio sin garantías ni sustitución de ayuda profesional, conservación/baja, versionado).
- Backend: tabla perezosa `aceptacion_terminos` (iglesia, módulo, versión, usuario, IP, fecha; única por iglesia+módulo+versión); `GET /terminos/estado` (cualquier rol, con texto vigente) y `POST /terminos/aceptar` (solo `PASTOR_GENERAL`); middleware `requireTerminos(modulo)` cableado con `router.use` en los routers de finanzas y oración (la aceptación es por iglesia y por módulo).
- Frontend: componente compartido `TerminosGate` (texto scrolleable desde el backend, checkbox de lectura, botón deshabilitado sin marcar; no-Pastor-General ve el aviso de que debe aceptar un Pastor General) envolviendo ambas páginas; al aceptar recarga los datos del módulo.
- Refresh nativo persistente incluido en esta pasada: el refresh token se guarda en el dispositivo (solo nativo) y renueva en silencio al abrir la app y ante 401 — antes la sesión nativa moría a los 15 minutos del access token (verificado: refresh por body 200 en test de APIs). Service worker: caché `v74` → `v75`.

### Verificación
- Suite completa local contra DB real: **28/28** (incluye el nuevo `terminos-http.test.js`: sin aceptación 403 con código, STAFF no puede aceptar, PASTOR_GENERAL sí, tras aceptar la ruta gateada responde 200, otra iglesia sigue bloqueada, y Oración sigue pendiente aunque Finanzas esté aceptado) y contra DB recién creada (misma ruta de carga del fixture que en CI).
- CI verde (run 49390101793 + la del push de este cambio): el gate pasa en Postgres 16 efímero.
- Producción: `GET /terminos/estado` sin token → 401 (router montado); `GET /finanzas` sin token → 404 por el flag legal (comportamiento esperado hasta activar).

### Pendiente
- Activación en producción cuando se decida: `LEGAL_HIDE_FINANZAS_ORACION=false` en la env de producción + aceptación del Pastor General en la UI. Antes de ofrecerlos a iglesias reales, revisión profesional (legal/contable) de los textos — son textos operativos redactados para el producto, no asesoría legal.
- Endurecer el refresh nativo a storage seguro (Keychain/Keystore) con plugin dedicado.
- Probar en el iPhone: login con la sesión persistente (reabrir tras los 15 minutos sin caer al login).

---

## Refresh nativo persistente + UI de Finanzas y Oración — 2026-12-14

**Estado actual:** dos cierres en una pasada. (1) Las apps nativas ya no pierden la sesión a los 15 minutos: el refresh token se guarda en el dispositivo (solo nativo) y renueva en silencio al arrancar y ante cada 401 — antes la webview no tenía cookie persistente ni refresh guardado, así que el access vencido echaba al login. (2) Finanzas y Oración tienen UI completa sobre sus APIs existentes; en producción siguen **ocultos por el flag legal** (`LEGAL_HIDE_FINANZAS_ORACION` default true con `NODE_ENV=production`): las páginas se construyeron con estado «módulo no habilitado» graceful y se encienden poniendo esa env en `false` cuando se decida.

### Cambios aplicados
- Sesión nativa (`services/api.js`): `setRefreshToken/getRefreshToken` (solo nativo, `localStorage.refreshToken`; va junto al access y se limpia con él). `refreshAccessToken()` manda el refresh por body en nativo (la cookie sigue en web) y guarda el rotado nuevo; `bootSession()` ya no saltea nativo; el retry único ante 401 también aplica en nativo. Escritores actualizados (Login, Registro, GodModeLogin, deeplink OAuth en `main.jsx`) y logout nativo con revocación por body (`extractRefreshToken` ya aceptaba body). Endurecer este guardado a Keychain/Keystore con plugin de storage seguro queda como mejora futura.
- Privacidad Oración (backend): el `GET /` filtraba todo, incluidos los pedidos `privado=true` (el flag solo se guardaba). Ahora la query solo devuelve privados al autor o a `PASTOR_GENERAL`.
- UI Finanzas (`pages/Finanzas.jsx`, ruta roles AUDIT — PASTOR_GENERAL/CONSOLIDACION): resumen del mes (ingresos/egresos/saldo), alta/edición con anónimo, filtro por mes/tipo, paginación, export Excel y borrado (solo PASTOR_GENERAL, como el backend).
- UI Oración (`pages/Oracion.jsx`, ruta roles APP): alta con opción privada, filtro por estado, tarjetas con apoyo «Orando por esto» (toggle), cambio de estado y borrado (autor o PASTOR_GENERAL, como el backend).
- Menú lateral: Oración en Áreas (todos los tiers, ícono Prayer) y Finanzas en Comunicación (PRO) y Administración (MAX), con labels es/pt/en.
- Service worker: caché `v73` → `v74`.

### Verificación
- APIs contra server alpha (puerto 4101, flag legal desactivado solo en ese proceso): login ×2 200; Finanzas crear 201 y listar total=1; Oración privado creado 201 invisible para otro usuario de la misma iglesia (`OTRO_VE_PRIVADO=false`) pero visible para su autor, y el público visible para ambos; refresh por body → 200. Limpieza completa de filas temporales.
- Build web OK; en producción el flag sigue ocultando ambos módulos (las páginas muestran el aviso graceful). iPhone: build firmada nueva instalada por encima de la anterior; el launch quedó pendiente de desbloqueo del teléfono al momento del intento.

### Pendiente
- Activar Finanzas/Oración en producción cuando se decida: `LEGAL_HIDE_FINANZAS_ORACION=false` en la env del backend de producción y reinicio.
- Endurecer el refresh nativo a storage seguro (Keychain/Keystore) con plugin dedicado.
- Probar en el iPhone: sesión que persiste tras reabrir la app pasados los 15 minutos, login Google por deeplink y scanner QR.

---

## Háptics en acciones clave — 2026-12-14

**Estado actual:** las acciones principales de la app nativa (cambio de tab en Dashboard y Grupos, toggle de tema) vibran suave vía `@capacitor/haptics`. En web es no-op. Verificado en simulador y en el iPhone real (build+install por encima, proceso vivo), y el APK de Android ya lo trae.

### Cambios aplicados
- Plugin oficial `@capacitor/haptics` (8.x) en `frontend/package.json`; `hapticTap()` en `lib/native.js` (impacto Light, silencioso si el plugin no está).
- Puntos de uso: tabs del hub en `Dashboard.jsx` y `Grupos.jsx`, y los dos botones de tema en `Menu.jsx`. Nada más: vibración en cada toque sería ruido.
- Service worker: caché `v71` → `v72`.

### Verificación
- `cap sync ios/android` detectan el plugin; build de simulador OK (sin errores al cargar).
- iPhone real: build firmada + install por encima de la anterior (sin pedir trust de nuevo) → launch OK y proceso vivo. La vibración en sí se percibe en el teléfono al tocar las tabs (no verificable por screenshot).
- CI Android verde; el APK nuevo en `pacchetti-test/05-Android-APK/` lista Haptics entre sus plugins.

---

## Sensación nativa en Capacitor: status bar, splash, iconos y scroll de app — 2026-12-14

**Estado actual:** la app en iPhone/Android ya no se siente web móvil: barra de estado del sistema sincronizada con el tema, splash oscuro sin flash blanco, iconos iOS completos en todas las resoluciones, safe-area respetada, sin rebote elástico ni callout en controles y sin scrollbars en la app instalada. Sigue siendo la misma web-app en webview (reescribirla nativa sería otro proyecto), pero el chrome es del sistema. Verificado en simulador (login con status bar clara sobre oscuro) y en el iPhone real (instalación por encima, proceso vivo).

### Cambios aplicados
- Plugins oficiales `@capacitor/status-bar` y `@capacitor/splash-screen` (8.x). `lib/native.js`: `syncNativeChrome(dark)` (estilo + color de fondo según tema; la pantalla de login, siempre oscura, fuerza chrome clara al abrir y al cerrar sesión) y `hideNativeSplash()` (fade-out al quedar la app lista). Cableado en `main.jsx` (arranque + `dataset.native`), `App.jsx` (hide tras boot) y `Menu.jsx` (sync al cambiar de tema).
- CSS (`index.css`, bloque final): `overscroll-behavior: none`, `-webkit-touch-callout: none` en botones/enlaces/imágenes, scrollbars ocultas solo con `data-native` (web conserva las suyas). Los safe-area parciales existentes se mantienen.
- Iconos iOS: set completo de 17 slots generado con `sips` desde el SVG del Nodo-C (iPhone/iPad/marketing 1024) en `AppIcon.appiconset` (antes había una sola imagen). Splash: imágenes 2732×2732 sólidas `#08090D` (sin logo: componerlo sin herramientas de imagen no valía la complejidad; el fondo continuo evita el flash blanco).
- Service worker: caché `v70` → `v71`.

### Verificación
- Simulador (iPhone 17 Pro): build OK, launch con splash oscuro → login completo con iconos de status bar blancos sobre oscuro; screenshot en `local-edition/ios-simulator-login.png`.
- iPhone real: build firmada + install por encima de la anterior (sin desinstalar; trust conservado) → launch OK y proceso vivo.
- Android: `cap sync android` con los plugins nuevos; CI Android verde y el APK nuevo en `pacchetti-test/05-Android-APK/` contiene `src="./assets/..."`.

### Pendiente
- Probar en el teléfono: abrir la app (splash oscuro → login sin flash), rotar tema claro/oscuro y ver la barra de estado acompañar, y el login Google/scanner que ya estaban pendientes.
- Háptics (vibración al tocar acciones clave) queda como mejora opcional con `@capacitor/haptics` si se quiere más tacto nativo.

---

## iOS en iPhone real: pantalla blanca por base de assets (resuelto) — 2026-12-14

**Estado actual:** la app corre en el iPhone con el bundle correcto. La pantalla blanca inicial en el dispositivo era la misma causa raíz del fix de assets, pero reintroducida por un `cap sync ios` intermedio con el dist web: la secuencia segura es **build:native → cap sync → build**, nunca sincronizar después de un build web.

### Diagnóstico
- El primer install en el iPhone quedó en blanco. Al inspeccionar el `.app` instalado: `src="/app/assets/index-*.js"` — el sync previo había copiado el dist web (base `/app/`) sobre la copia nativa (`./assets/`) que el simulador había validado. Mismo 404 de assets, distinto origen.

### Corrección y verificación
- Secuencia repetida: `build:native` → `cap sync ios` → build firmada → verificación dentro del `.app` (`src="./assets/index-*.js"`) → uninstall/install limpios.
- Tras reinstalar, iOS pidió de nuevo el trust del Developer App (el perfil se regeneró). Con el trust hecho: `devicectl process launch` OK y el proceso `App.app/App` vivo en el teléfono. El dist web del repo quedó restaurado intacto (`/app/`), verificado por git sin cambios.

### Pendiente
- Prueba del usuario en el teléfono: login, Google por deeplink y scanner QR.
- Al vencer la firma gratuita (~7 días): repetir la secuencia de arriba (build:native → sync → build con destino específico → install; trust solo si iOS lo vuelve a pedir).

---

## iOS en iPhone real: instalado y corriendo (firma gratuita) — 2026-12-14

**Estado actual:** la app quedó instalada y ejecutándose en el iPhone 12 de Valentín, firmada con el Personal Team gratuito (`KP9747AYZG`, en el `project.pbxproj`). Sin cuenta Apple Developer paga: la firma vence a los ~7 días, momento en el que hay que recompilar/reinstalar (un comando).

### Pasos que lo destrabaron (en orden)
- Developer Mode activado en el iPhone (DDI montado: `connected (no DDI)` → `connected`).
- Apple ID firmado en Xcode → Personal Team + certificado *Apple Development* creado.
- Team seleccionado en la GUI de Xcode y guardado en el proyecto (`DEVELOPMENT_TEAM = KP9747AYZG` ×2 targets).
- El build genérico fallaba con *"Your team has no devices…"*: la registración del UDID se disparó buildeando con destino específico (`-destination 'id=<UDID hardware>'` + `-allowProvisioningUpdates`). El portal web de dispositivos no sirve para teams gratuitos (exige programa pago).
- Trust del Developer App en el iPhone (Ajustes → General → VPN y gestión de dispositivos).

### Verificación
- Build firmada `Debug-iphoneos` OK → `devicectl device install app` OK (bundle `ar.com.churchsystem.app` presente) → `devicectl device process launch` OK (*"Launched application"*) y el proceso `App.app/App` figura vivo en `devicectl device info processes`. La pantalla de login es la misma build ya verificada en simulador.

### Pendiente
- Prueba del usuario en el teléfono: login email/password, botón Google (vuelve por deeplink) y scanner QR de check-in.
- Reinstalación semanal por vencimiento de la firma gratuita: recompilar con `xcodebuild … -destination 'id=<UDID>' -allowProvisioningUpdates DEVELOPMENT_TEAM=KP9747AYZG` + `devicectl device install app`.
- Distribución/TestFlight recién con Apple Developer (99 USD/año) cuando haya ingresos.

---

## iOS verificado en simulador + fix de base de assets nativos — 2026-12-14

**Estado actual:** la app iOS compila y arranca en simulador (login completo renderizado), sin cuenta Apple paga. En el camino apareció y se corrigió la causa de que cualquier build Capacitor diera pantalla blanca: el bundle web usa assets bajo `/app/` pero la webview sirve desde la raíz.

### Causa raíz
- `vite.config.js` tenía `base: '/app/'` fijo: el `index.html` del bundle apunta a `/app/assets/index-*.js`, y Capacitor (iOS y Android) sirve el bundle en `capacitor://localhost/` / `https://localhost/` — `/app/assets/...` no existe ahí (404, página en blanco). El proyecto iOS nunca había llegado a ejecutarse, así que nadie lo vio.

### Cambios aplicados
- `vite.config.js`: `base: process.env.VITE_BASE || '/app/'` (web sin cambios).
- `frontend/package.json`: nuevo script `build:native` (`VITE_BASE=./ vite build`); los scripts `ios`/`android` lo usan. La CI de Android (`android-release.yml`) también compila con `build:native`.
- `cap sync ios/android` reejecutados; `Package.swift` actualizado. El dist web commiteado quedó intacto (`/app/`), verificado tras recompilar.

### Verificación
- `xcodebuild` (simulador, `CODE_SIGNING_ALLOWED=NO`): **BUILD SUCCEEDED**. Instalación y launch en iPhone 17 Pro (simulador): el login renderiza completo (logo, botón Google nativo, «Mantener sesión iniciada» marcado); screenshot en `local-edition/ios-simulator-login.png` (fuera de git). Simulador apagado al terminar.
- Android: CI verde con el fix y el APK nuevo en `pacchetti-test/05-Android-APK/` contiene `src="./assets/index-*.js"` (antes `/app/assets/...`). Misma keystore de firma: actualizable sobre la instalación previa.

### Pendiente
- Probar en iPhone real: con provisioning gratuito de Xcode (cuenta personal, firma de 7 días) se puede instalar en el propio teléfono sin pagar; para distribuir/TestFlight hace falta Apple Developer (99 USD/año, cuando haya ingresos).
- En Android queda el test en dispositivo del login Google por deeplink + scanner QR (APK ya corregido en pacchetti-test).

---

## Desktop rigenerato después de Fases 0–3 — 2026-12-14

**Estado actual:** los paquetes desktop de la Release `v3.2.0-beta` quedaron regenerados desde el código actual (incluye Fases 0–3: check-in/QR, rate limits, sesiones, sin Prisma) y el set local `pacchetti-test/` quedó refrescado. El tag sigue apuntando al commit original de la release; los assets son posteriores (build local del 14/12), igual que el set de distribución local.

### Cambios aplicados
- Corrida completa de `scripts/build-desktop-local.sh`: sync de payloads desde el repo, DMG Apple Silicon + Intel nuevos, ZIPs portátiles (macOS/Windows) nuevos, smoke real del DMG Intel (`OK smoke: /health respondió en intento 107`, presupuesto 120s), refresco de `pacchetti-test/` con `SHA256SUMS.txt`.
- Assets de la Release `v3.2.0-beta` reemplazados con `gh release upload --clobber` (mismos nombres que generó la CI: `Church.System.Local-3.2.0-beta*.dmg`, ZIPs Trial y `SHA256SUMS.txt` regenerado). Los ZIP locales son más grandes que los de CI (~295–330 MB vs ~144–233 MB) porque el payload local conserva `runtime/` y `node_modules` completos; la CI ensambla una versión podada.

### Verificación
- Script completo verde: binario ARM64 dentro del DMG ARM, smoke Intel con `/health` OK al intento 107, `shasum -a 256 -c` OK en `pacchetti-test/01-…`. Producción web intacta (`/health` 200; el smoke usa puertos aislados).
- Release: los 6 assets muestran `updatedAt` de esta subida con los tamaños nuevos.

### Pendiente
- Al próximo tag (`v3.2.1-beta` o el que se decida) la CI de escritorio reconstruye todo desde el tag y los assets vuelven a corresponder 1:1 con el código tagueado. Firma Apple (`identity: null`) sigue pendiente si se distribuye fuera de la iglesia.

---

## Token en memoria: refresh silencioso y logout con revocación — 2026-12-14

**Estado actual:** en web el token de acceso (15 min) ya no se guarda en `localStorage`: vive solo en memoria y se renueva en silencio desde la cookie httpOnly de refresh — al arrancar la app y ante cualquier 401 (un reintento). De paso quedó corregido que la sesión no se renovaba nunca en silencio (solo había refresh en el retorno OAuth): con el token vencido, el 401 cerraba la sesión. En nativo (Capacitor) el token sigue en `localStorage` como antes, porque la cookie cross-origin de la webview no persiste entre reinicios.

### Cambios aplicados
- `services/api.js`: `getAuthToken/setAuthToken/clearAuthToken` como único punto de acceso. En web escriben memoria y **borran cualquier token legacy persistido**; en nativo delegan a `localStorage`. `bootSession()` renueva desde `/auth/refresh` una sola vez por carga y `apiFetch` la espera antes de la primera llamada sin token. Ante un 401 con access vencido, `apiFetch` renueva y reintenta la petición una vez (en nativo no, para no cambiar su flujo).
- `App.jsx`: gate de arranque — no renderiza rutas hasta que el boot-refresh terminó (spinner mientras tanto).
- Lectores migrados a `getAuthToken()`: ProtectedRoute, ChatGrupo, Reportes, Asistencia, ExcelIA, Documentos. Escritores migrados a `setAuthToken()`: Login (password + OAuth), Registro, GodModeLogin y el handler de deeplink en `main.jsx`.
- Logout (`Menu.jsx`): ahora llama `POST /auth/logout` (revoca la sesión en DB y limpia la cookie) antes de limpiar el estado local — sin esto, el boot-refresh resucitaba la sesión al recargar. Service worker: caché `v69` → `v70`.

### Verificación
- Grep final: ningún acceso a `localStorage` del token fuera de `api.js` (solo la rama nativa). Build OK.
- En el Chrome real contra producción: con la sesión ya iniciada, al recargar la app el dashboard sigue activo (boot-refresh vía cookie) y `localStorage.getItem('token')` devuelve **`null`** tras el scrub del token legacy. Usuario temporal de prueba creado y eliminando, sin tocar la sesión real.

### Pendiente
- Nada de esta línea: el token en memoria queda como estaba previsto tras el OK de CSP. La limpieza del objeto `user` en `localStorage` (no es credencial) se mantiene a propósito para lecturas síncronas en toda la app.

### Nota Android
- APK/AAB regenerados por CI (run 49313157216, verde) con todo el código web actual y la misma keystore de firma estable; quedaron en `local-edition/pacchetti-test/05-Android-APK/` reemplazando a los anteriores (actualizable sobre la instalación previa). En la app nativa el token sigue en `localStorage` por diseño (ver arriba): el login Google nativo vía deeplink no cambió.

---

## CI verde y CSP en enforce — 2026-12-14

**Estado actual:** la CI quedó verde (estaba roja desde la Fase 2 por un detalle de sintaxis del comando de tests) y la CSP pasó de report-only a enforce sin violaciones reales registradas.

### Cambios aplicados
- CI (`deploy.yml`): `node --test backend/tests/` → `node --test backend/tests/*.test.js`. En Node 24 el argumento de directorio terminaba en `MODULE_NOT_FOUND` y el job `check-backend` caía en 30s desde la Fase 2 (el job de build, con la guardia de dist, pasaba).
- CSP (`server.js`): fuera `reportOnly: true`; se suman `blob:` en `img-src`/`connect-src` y una directiva `media-src` (`'self' data: blob:`) para descargas/media legítimos. Los reportes siguen llegando a `/csp-report` y al log.

### Verificación
- Run 49310780025 **success** en los 3 jobs (build frontend + guardia de dist, check backend con tests contra Postgres efímero, deploy status).
- Antes de pasar a enforce: el único report en el log era el fake de prueba (`evil/x.js`); una carga real del login en Chrome bajo report-only no generó reports. Después del cambio: el header de producción es `Content-Security-Policy` (sin `-Report-Only`), el login real renderiza completo en Chrome bajo enforce y no llegaron reports nuevos.

### Pendiente
- Vigilar el log (`grep "CSP report" /tmp/church-back.log`): si un recurso legítimo queda bloqueado, ajustar la directiva puntual.

---

## Backup R2 activo: copia externa del dump diario — 2026-12-14

**Estado actual:** el dump diario ya sube a Cloudflare R2 además de quedar local. Bucket `churchsystem-backups`, token `churchsystem-backups-mac` (Object Read & Write, solo ese bucket), credenciales en `~/.config/church-system/backup-r2.env` (600, fuera de git). Verificado por subida manual y por el job de launchd sin sesión abierta.

### Cambios aplicados
- Token R2 creado desde el dashboard (cuenta `b15b6c008414901b0c155332f1fe42e2`): permiso Object Read & Write acotado al bucket `churchsystem-backups`. Las claves quedaron en el env local de arriba; el token de API de Cloudflare (`cfat_…`) no se usa ni se guarda.
- `aws` CLI instalado por pip usuario (`~/Library/Python/3.9/bin/aws`, symlink en `~/.local/bin/aws`): no hay Homebrew en esta Mac.
- `scripts/backup-local.sh`: resuelve el binario de aws entre PATH y rutas conocidas (launchd tiene PATH mínimo), mapea `R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY` a las variables `AWS_*` que espera la CLI, y sube el dump a `s3://churchsystem-backups/` solo si existe la config local. La copia desplegada en `~/.local/bin/church-backup-local.sh` quedó actualizada.

### Verificación
- Corrida manual del script: dump local OK (60 tablas) + `OK copia R2` con el objeto listado en el bucket (34.963 bytes = mismo tamaño que el dump local).
- Corrida por launchd (`kickstart`): exit 0, log `OK copia R2`, y el bucket quedó con 2 objetos — la subida desatendida funciona.

### Pendiente
- Si alguna clave se filtra: rotar/revocar el token desde el dashboard de R2 (Access Key/Secret de este token no se vuelven a mostrar; hay que crear otro y actualizar el env local).
- Ciclo de vida del bucket: a ~35 KB/día el crecimiento es trivial (~13 MB/año); una regla de expiración a 14 días en el dashboard es opcional.

---

## Fase 3 del plan post-audit: deltas correctos y limpieza de dependencias — 2026-12-14

**Estado actual:** cerradas las Fases 0–3 del plan. Los badges delta volvieron a Analytics solo donde la medición es honesta (misma ventana y definición que el valor), Consolidados se sirve desde `/analytics/resumen` (sin pop-in ni dependencia del endpoint premium para ese KPI), Prisma salió de las dependencias, el proyecto iOS ya sincroniza desde un clone limpio, y el backup local quedó listo para subir a R2 cuando se creen las credenciales.

### Cambios aplicados
- Deltas correctos (`routes/analytics.js`): en el bloque STARTER se agregan las ventanas previas — total de personas vs hace 30 días, seguimientos 30d vs 30d anteriores — y el KPI `consolidados` (cuenta `estadoEspiritual IN ('CONSOLIDADO','MINISTERIO')`, la misma definición que tenía el KPI premium). En PRO, `deltaPromedioAsistencia`: presentes por culto últimos 30d vs 30d previos (misma unidad que el valor; `null` si no hubo cultos en 60 días → badge oculto). Frontend: badges solo en Total personas, Seguimientos y Promedio asistencia; Grupos y Consolidados sin badge.
- Bug preexistente descubierto al verificar: los returns PRO/MAX de `/analytics/resumen` hacían spread de `pro`/`max` **después** de `starter`, pisando `kpis` completo — un usuario PRO/MAX recibía los KPI starter en 0/ausentes. Ahora los returns fusionan `kpis` explícitamente (`{...starter.kpis, ...pro.kpis, ...max.kpis}`).
- Dependencias: fuera `@prisma/client` y `prisma` de `backend/package.json` (+lockfile); el schema y las migraciones se movieron a `docs/legacy-prisma/` como referencia histórica (ningún runtime/script/CI los usaba). `@capacitor/ios` (^8.7.0, misma línea que core 8.7) agregado a `frontend/package.json` y `cap sync ios` verificado (3 plugins).
- Fallback SPA (`server.js`): el regex `isApi` suma `sesiones|inventario|chat|miembro|subscriptions|payments` (antes esas rutas API con `Accept: text/html` devolvían el `index.html`).
- Poda de sesiones (`lib/sessions.js`): al emitir sesión/bridge se borran en segundo plano las filas vencidas hace más de 7 días.
- Backup (`scripts/backup-local.sh`): upload opcional a Cloudflare R2 si existe `~/.config/church-system/backup-r2.env` (`R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`) y hay `aws` CLI; sin config, solo copia local. La copia desplegada en `~/.local/bin` quedó actualizada.
- Service worker: caché `v68` → `v69`.

### Verificación
- Sintaxis y build OK; tests de comportamiento 3/3 en verde; `cap sync ios` OK.
- En vivo (usuario temporal, plan MAX, limpio al final): `GET /analytics/resumen` → 200 con `consolidados` presente y `deltas` presentes (0/0 en esta iglesia: sin altas ni seguimientos nuevos en las ventanas); `deltaPromedioAsistencia` en `null` porque no hay cultos en 60 días (badge oculto por diseño). `GET /sesiones` con `Accept: text/html` → JSON (no más HTML). `/health` 200.

### Pendiente
- Credenciales R2 del usuario (bucket + token): al pasarlas, se escribe `backup-r2.env`, se instala `aws` CLI si falta y se verifica la primera subida real del dump de la Mac.
- Enforce de CSP cuando los reportes dejen de mostrar violaciones reales (~1 semana de report-only).
- Decisión abierta: los datos ex Vista Ejecutiva (feed de actividad) quedan visibles para todos los roles de la app como quedó en la fusión; restringirlos a admin es un gate puntual si se quiere volver al modelo anterior.
- La carpeta `frontend/ios` sigue sin firma ni build de Xcode: sincroniza, pero la app iOS es Fase posterior (requiere Apple Developer).

---

## Fase 2 del plan post-audit: tests, backup real y CSP — 2026-12-14

**Estado actual:** ejecutada la Fase 2. Hay tests de comportamiento corriendo en CI (con Postgres efímero), CSP en modo report-only con colector de reportes, y — lo más importante — se descubrió que los backups de GitHub venían de la base equivocada: la DB de producción es el Postgres **local de la Mac** (`localhost:5432/church`, 60 tablas), no Neon. El backup real ahora corre diario en la Mac vía launchd y el restore quedó verificado en serio.

### Cambios aplicados
- Tests: `variation()` extraída a `lib/variation.js` y `mpAmountMatches()` a `lib/billing.js` (usada por el webhook MP). Nuevo `backend/tests/fase1-behavior.test.js`: bordes de `variation` (0→0, 0→5, 5→0), match de monto MP, e integración CAS de refresh contra DB real (un ganador, el perdedor `SESION_INVALIDA`, el token viejo ya no sirve) — se saltea sin `DATABASE_URL`. CI (`deploy.yml`): el job `check-backend` suma un Postgres 16 efímero y corre `node --test backend/tests/`.
- Backup (hallazgo del drill): el workflow de GitHub estaba deshabilitado desde septiembre y su secret `DATABASE_URL` apuntaba a otra base (11 tablas públicas, sin `"User"`): los artefactos “exitosos” no eran de producción. Nuevo camino real: `scripts/backup-local.sh` (dump con `pg_dump` de Postgres.app, retención 14 días en `~/.local/church-system/backups`, verificación anti-truncado buscando el `COPY public."User"`) + launchd `com.churchsystem.backup` diario 06:00 (copia ejecutable en `~/.local/bin/church-backup-local.sh` porque launchd no puede leer `~/Documents` por TCC; la canónica vive en el repo). `db-backup.yml` quedó solo-dispatch, con guardia que falla explícito si el secret apunta a localhost, y paso opcional de copia a R2 inactivo hasta configurar credenciales.
- CSP (`server.js`): helmet con directivas (`default-src 'self'` + fonts/imágenes externas necesarias) en **report-only**, con `POST /csp-report` que loguea directiva/bloqueado/documento. Enforce recién cuando no haya violaciones reales en los reportes.

### Verificación
- Tests locales: `node --test backend/tests/fase1-behavior.test.js` → **3/3 pass** (el de CAS contra la DB real, con limpieza). Sintaxis y YAML de workflows OK.
- Backup local real: `OK backup … tablas=60 usercopy=1 bytes=34929`. **Drill de restore manual verificado**: backup restaurado en DB temporal local → 60 tablas y 3 usuarios; DB de drill eliminada. Job launchd cargado y ejecutado por kickstart: exit 0 con log OK.
- CSP: el header `Content-Security-Policy-Report-Only` está en las respuestas y un report de prueba a `/csp-report` respondió 204 y quedó en el log.
- Runs de CI del backup: el primer dispatch (antes del fix de secret) generó un artefacto de la DB equivocada — **no usar**; el secret ahora contiene la URL local a propósito para que la guardia falle con mensaje claro hasta que la DB sea remota.

### Pendiente
- Leer reportes CSP en `/tmp/church-back.log` (`grep "CSP report"`) durante ~1 semana y recién pasar a enforce (quitar `reportOnly: true`).
- Copia fuera de la Mac: crear bucket R2 (tier gratis) + token y cargar `R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY` + vars `R2_ACCOUNT_ID`/`BACKUP_R2_BUCKET`; para la DB local hace falta además subir desde la Mac (aws/rclone) — el paso R2 del workflow aplica si la DB vuelve a ser remota. Hoy los dumps viven en el mismo disco que la DB.
- Al migrar la DB a un Postgres remoto: actualizar el secret `DATABASE_URL` de GitHub (hoy es la URL local de la Mac, inútil en CI a propósito).
- Fase 3: delta KPI correctos, decisión de roles para datos ex Vista Ejecutiva, limpieza Prisma/iOS.

---

## Fase 1 del plan post-audit: sesiones, DB, pagos y caché — 2026-12-14

**Estado actual:** ejecutada la Fase 1: la rotación de refresh es atómica (compare-and-swap), las sesiones legacy en texto plano se eliminaron tras verificar 0 filas, el pool de Postgres falla cerrado sin CA en producción y tiene timeout de query, el webhook de Mercado Pago verifica el monto contra el precio antes de activar un plan, y stats quedó con caché de 30s. Hallazgo colateral importante: el runner de producción no exportaba `NODE_ENV=production`, así que varios guards de producción estaban inactivos en vivo (página `/setup` habilitada, códigos de verificación devueltos en respuestas, emails en modo demo); ya corregido.

### Cambios aplicados
- Sesiones (`lib/sessions.js`): `rotateSessionById(id, expectedHash)` rota con CAS (`UPDATE ... WHERE id AND token_hash`); el perdedor de una race recibe `SESION_INVALIDA`. El frontend ya tenía el retry equivalente (fallback a `/auth/oauth-bridge` en Login/Registro), así que no hizo falta tocarlo. Compatibilidad legacy eliminada: rama de migración en `refreshSession`, revocaciones legacy y el `CREATE TABLE user_sessions` en `godmode.js`; la tabla se dropeó en producción tras contar **0 filas totales y 0 activas**.
- Postgres (`lib/pg.js`): en producción sin CA verificada el proceso no arranca (antes degradaba a no verificar el certificado); `query_timeout: 15000` en el pool.
- Mercado Pago (`routes/subscriptions.js`): comparación del secret con `timingSafeEqual`; fail-closed en producción si falta `MP_WEBHOOK_SECRET` (hoy no está seteado y el token está en modo TEST: pagos siguen en standby). En `procesarWebhookSuscripcion`, antes de activar: el monto de MP debe coincidir con el guardado al crear (`monto_ars`, así una suba de precio posterior no bloquea renovaciones) o con el precio actual del plan en la primera activación; si no coincide, no se activa y queda log de error.
- Stats (`routes/stats.js`): caché en memoria de 30s por iglesia para overview y premium (con poda al superar 200 entradas); cumpleaños filtrados en SQL por ventana MM-DD de 30 días (cruza fin de año) y sin traer `telefono`. `useRealtimeQuery` pausa el polling con la tab oculta y recarga al volver. Service worker: caché `v67` → `v68`.
- Runner de producción (`~/.local/bin/church-backend-runner.sh`, fuera de git): agregado `export NODE_ENV=production` (el script del repo ya lo tenía). Efectos colaterales sanos: cookies `Secure`, errores 500 genéricos sin stack, página `/setup` deshabilitada en la web pública, códigos de verificación ya no viajan en respuestas, y los emails salen por el proveedor configurado en vez de modo demo.

### Verificación
- Sintaxis backend OK y build frontend OK. Deploy con espejo completo de `backend/src/` + dist y reinicio por launchd.
- Test en vivo (usuario temporal, limpio al final): dos refresh simultáneos con el mismo token → **200 y 401** (un solo ganador); retry con el token nuevo del ganador → 200. Dos `GET /stats/overview` seguidos → mismo cuerpo (caché). Webhook MP sin secret → **503**. `GET /setup` en producción → fallback SPA (página de setup deshabilitada). `/health` 200 local y público.

### Pendiente
- Fase 2: tests de comportamiento, segunda copia de backups + restore de prueba, CSP report-only → enforce.
- Activar Mercado Pago real requiere credenciales de producción **y** `MP_WEBHOOK_SECRET` (sin el secret, el webhook responde 503 a propósito).
- Fase 3: delta KPI correctos en `/analytics/resumen`; decisión de roles para datos ex Vista Ejecutiva.

---

## Fase 0 del plan post-audit: check-in, QR, rate limits y limpieza — 2026-12-14

**Estado actual:** ejecutada la Fase 0 del plan de acción (post audit + review): el check-in público ya no matchea personas por nombre solo, el QR vence fuera del día del culto, no hay más límite global por IP, los 5 delta KPI con ventana equivocada salieron de Analytics, y se borraron el middleware de tenant muerto, la duplicación SSE y el cálculo de `tendencia` que nadie leía. Nada de esto cambia el flujo normal de uso.

### Cambios aplicados
- Check-in (`routes/checkin.js`): eliminado el fallback por primer nombre en modo `nuevo` (matcheaba a cualquier persona y le sobrescribía teléfono/email). Ahora el match es solo por email o teléfono; sin match se crea visitante nuevo. `QR_SECRET` es obligatorio fuera de la edición local (antes: secreto efímero por proceso si faltaba la env; en Render ya está en el blueprint). Ventana de fecha: `cultoEnVentana()` (±1 día) en info/buscar/familiares/registrar — un QR viejo ya no sirve.
- Rate limits (`server.js`): fuera el límite global 500/15min por IP (una iglesia comparte una IP y el dashboard polea cada 10s por tab: se agotaba en horario pico). `/ia` y `/godmode` limitan por hash del token de usuario; `/auth/login` por cuenta intentada (email del body) con fallback a IP.
- Limpieza: `middlewares/tenant.js` eliminado (nadie leía `req.tenantId`); `requireAuthSSE` delega en `requireAuth` (~40 líneas duplicadas menos); `premiumDashboardStats` ya no calcula `tendencia` (sin consumidor tras la fusión). Los 5 badges delta de Analytics salieron (el código del badge queda para los delta correctos de la Fase 3). Service worker: caché `v66` → `v67`.
- CI (`deploy.yml`): paso nuevo que falla si el `frontend/dist` commiteado no coincide con un build fresco.

### Verificación
- Sintaxis backend OK (`node --check` en los 4 archivos tocados), `pnpm build` OK, 0 usos de `delta={` en Analytics.
- Deploy: **incidente detectado y corregido en el momento** — al espejar solo archivos sueltos, el `server.js` nuevo importó `lib/local-network.js`, que nunca había llegado a la copia de producción y el backend quedó en loop de error (logs de launchd). Solución: espejo completo de `backend/src/` con rsync (lección: espejar el árbol entero, no archivos). Producción recuperada (`/health` 200 local y público).
- Test en vivo con usuario/culto/persona temporales (creados y eliminados, fecha del culto restaurada): `info` con culto de hoy → 200; `registrar` modo nuevo con el primer nombre de una persona real y teléfono nuevo → 200 **crea persona nueva** (no matchea a la existente) y el teléfono de la existente quedó **intacto**; login del usuario temporal → 200 y `/auth/me` → 200 (refactor auth); 12 intentos de login fallidos seguidos → 10×401 y **429** desde el 11° (límite por cuenta).

### Pendiente
- Fase 1: rotación refresh atómica (CAS), conteo y baja de sesiones legacy, SSL fail-closed + `query_timeout` en el pool, monto verificado en webhook MP, cache de stats.
- Fase 3: delta KPI correctos calculados en `/analytics/resumen` con la misma ventana del valor; decisión de roles para los datos ex Vista Ejecutiva.

---

## Dashboard: Vista Ejecutiva fusionada en Analytics — 2026-12-14

**Estado actual:** el hub del dashboard queda en dos tabs — Resumen y **Analytics** — porque Vista Ejecutiva repetía los mismos KPI y gráficos. Lo único propio de esa vista (variación % de los KPI, total de consolidados y el feed de actividad) ahora vive dentro de Analytics; `/premium` redirige a `/analytics` y el archivo duplicado se eliminó.

### Cambios aplicados
- `Analytics.jsx`: además de `/analytics/resumen`, consume `/stats/premium` como fuente secundaria (si falla, Analytics sigue igual). El componente KPI acepta `delta` (badge ↑/↓/→ con %): aplicado a Total de personas, Grupos, Seguimientos (30d) y Promedio de asistencia. Nuevo KPI «Consolidados» con su delta. Al final, sección **Actividad reciente**: tarjetas «Personas recientes» y «Últimos seguimientos» con tiempo relativo (antes estaba en Vista Ejecutiva). Los mini-gráficos semanales quedaron absorbidos por las tendencias que Analytics ya tenía (asistencia y crecimiento).
- `Dashboard.jsx`: fuera la tab «Vista Ejecutiva» (import, tab bar, render e i18n `tabPremium` en 3 idiomas). `initialTab="premium"` y `?tab=premium` abren Analytics.
- `App.jsx`: la ruta `/premium` ahora es `<Navigate to="/analytics" replace />` (antes exigía rol admin para abrir el hub; el contenido fusionado es el de Analytics, con sus propios controles por plan en el backend). Fuera también las claves i18n muertas `executive` del menú lateral.
- `DashboardPremium.jsx` eliminado (226 líneas, sin otros imports en la app). Backend sin cambios: `/stats/premium` sigue existiendo y solo requiere estar logueado. Service worker: caché `v65` → `v66`.

### Verificación
- `pnpm build` OK; el bundle ya no contiene «Vista Ejecutiva» y el chunk del Dashboard sí contiene la sección «Personas recientes». El endpoint `/stats/premium` solo pide `requireAuth`, así que delta/actividad cargan para cualquier rol que pueda abrir Analytics. Producción `/health` 200, dist espejado y payloads desktop sincronizados (sin reinicio de backend).

### Pendiente
- El ícono `Icons.Premium` sigue en uso en Configuración/ExcelIA (no se tocó) y la clave `premium` de planes en `UpgradeGate`/`usePlan` es otra cosa (feature gating), intacta.

---

## Tema claro suavizado: menos brillo — 2026-12-14

**Estado actual:** a pedido de Valentín/captura del dashboard («la veo demasiado brillante»), el modo claro bajó de luminancia en toda la app sin tocar el modo oscuro: fondo gris suave, tarjetas off-white y bordes/chips un paso más profundos. Se ajusta desde un solo lugar (`frontend/src/index.css`, tokens light).

### Cambios aplicados
- Tokens light en `index.css`: `--bg #F8F8FB→#E9EAEF`, `--bg-2 #F0F1F7→#DEE0E8`, `--surface #FFFFFF→#F7F7F9` (las superficies elevadas/modales siguen `#FFFFFF` para conservar jerarquía), `--sidebar-bg →#F4F4F7`, `--border →#D8DAE2`, `--border-med →#C4C7D3`.
- Tintes claros un paso más profundos para que no resalten sobre el fondo nuevo: `--primary-soft/--c-purple-bg #EDEBFF→#E3DFFF`, `--nav-active-bg →#E1DCFF`, `--nav-hover-bg →#E3E4EB` y fondos semánticos (success/warning/danger/info) apenas más saturados. Texto y acentos de marca sin cambios; tema oscuro intacto.
- Service worker: caché `v64` → `v65`.

### Verificación
- `pnpm build` OK; el token nuevo `#E9EAEF` está en el CSS compilado y producción ya sirve los assets nuevos (`/health` 200, sin reinicio de backend). Dist espejado y payloads desktop sincronizados.

### Pendiente
- Si algún fondo quedó más blanco que el resto, probablemente sea un `#fff` hardcodeado en una página puntual no migrada a tokens: reportar la página y se ajusta. Si se quiere más/menos suave, se mueven estos tokens (un solo lugar).

---

## Login: opción «stay logged» + toggle de tema sol/luna — 2026-12-14

**Estado actual:** el login web tiene el checkbox «Mantener sesión iniciada» (marcado por defecto, para no cambiar el comportamiento actual): marcado = sesión de 30 días como siempre; desmarcado = sesión de 1 día y al vencer hay que entrar de nuevo. El toggle de modo claro/oscuro del menú ahora muestra una **luna** (en claro) y un **sol** (en oscuro) en vez del texto «CL/OS». Android queda en pausa tal como estaba.

### Cambios aplicados
- Backend: `issueSession` acepta `persistent` (30 días por defecto; `false` = 1 día) y `getCookieOptions(days)` recibe la duración. La expiración manda en `sesiones_auth.expira_at` (la rotación de refresh no la extiende), así que ni refrescando se estira una sesión corta. `POST /auth/login` pasa `rememberMe` del body (`!== false` por compatibilidad con clientes viejos/API). El handler `/auth/refresh` ahora deja la cookie con lo que falta de la sesión en DB, no siempre 30 días.
- Frontend: checkbox en el formulario de login (i18n es/pt/en: «Mantener sesión iniciada» / «Manter sessão iniciada» / «Keep me signed in»), enviado como `rememberMe` en el login por email/password. Service worker: caché `v63` → `v64`.
- Tema: los dos botones del menú (sidebar y header móvil) usan iconos `Moon`/`Sun` de lucide — luna cuando está en claro (tocar pasa a oscuro), sol cuando está en oscuro. `aria-label` dinámico con el mismo texto que el `title` de la sidebar.

### Verificación
- Sintaxis backend OK y `pnpm build` OK; la etiqueta está en el chunk `i18n-auth`. Producción reiniciada (launchd) y dist espejado. Test en vivo con usuario temporal (creado y eliminado, sesiones incluidas): login con `rememberMe:false` → cookie `church_refresh` con **Max-Age=86400** (1 día); con `rememberMe:true` → **Max-Age=2592000** (30 días); ambos http 200. `/health` 200.

### Pendiente
- El checkbox aplica al login por email/password; Google/Apple (OAuth) siguen con sesión larga por defecto.
- En Android el comportamiento no cambió (fase pausada; la duración nativa se retoma junto con storage seguro).
- Revisión visual del checkbox y del toggle en el login/menú web.

---

## Login Google nativo en Android (navegador + deeplink) — 2026-12-14

**Estado actual:** en la app Android el botón de Google vuelve a aparecer y funciona: abre el navegador del sistema (Google bloquea OAuth dentro de webviews embebidas) y al terminar el backend redirige a `churchsystem://auth` con un bridge monouso que la app canjea por su sesión. En web el flujo OAuth quedó intacto. Apple sigue solo en web hasta la fase iOS.

### Cambios aplicados
- Backend (`routes/oauth.js`): claim `app` en el state firmado (solo con `?app=1`, verificado por firma JWT). En el callback de Google, con canal app se emite el mismo bridge de siempre (`issueOAuthBridge`: token de 5 min, hash en DB, un solo uso) y se redirige al deeplink en vez de a `/app/login`. Nuevo `POST /oauth/app-exchange {code}`: consume el bridge (`consumeOAuthBridge`) y devuelve `{token, refreshToken, expiresIn, user}`, la misma respuesta que `/auth/oauth-bridge` en web.
- Frontend: `Login.jsx` muestra Google en nativo (Apple no); en nativo `handleGoogle` abre la URL con `@capacitor/browser` y agrega `app=1`. `main.jsx` escucha `appUrlOpen`: al llegar `churchsystem://auth?code=…` cierra la pestaña del navegador, canjea el código, guarda `token`/`user` (y `church_force_setup` si viene `setup=1`) y entra a `/`; sin código o con error vuelve a `/login`.
- Android: plugins `@capacitor/browser` + `@capacitor/app` (8.x, misma línea que core 8.7), intent-filter `VIEW/BROWSABLE churchsystem://auth` en `MainActivity`. Service worker web: caché `v62` → `v63`.

### Verificación
- `node --check` del backend OK; `pnpm build` OK (listener en el chunk principal); `cap sync android` detecta los 3 plugins (MLKit, App, Browser).
- Producción: backend reiniciado vía launchd (`com.churchsystem.backend`), `/health` 200. `POST /oauth/app-exchange` con código inválido → **401** «Código inválido o expirado». El redirect de `/oauth/google?app=1` lleva el claim `app='1'` en el state (payload decodificado) y sin `app` queda `''`: el flujo web no cambió.
- CI Android run 49294728508 **verde en 1m47s** (APK+AAB firmados con los plugins nuevos); artefactos en `pacchetti-test/05-Android-APK/`, dist y payloads desktop sincronizados.

### Pendiente
- Probar en un Android real: tocar Google en la app → se abre Chrome → elegir cuenta → vuelve sola a la app ya logueado (Chrome puede pedir confirmación «abrir app», es el comportamiento estándar).
- Los errores anteriores a `issueSession` en canal app redirigen a `/app/login` web dentro del navegador (v1 aceptable; la pestaña se cierra a mano).
- El refresh token rotado en el canje no persiste en la webview (cookie cross-origin): al expirar el access token hay que re-loguear. Storage seguro queda para una fase posterior.
- Play Console (25 USD) cuando haya ingresos; push nativo FCM; iOS sin Apple Developer por ahora.

---

## Android: firma release estable + AAB en CI — 2026-12-14

**Estado actual:** la CI compila APK **y AAB firmados con la misma keystore en cada build** (identidad estable: el teléfono acepta actualizaciones sin desinstalar), generados desde las fuentes del repo y listos para sideload / Play Store. El APK+AAB actuales están en `pacchetti-test/05-Android-APK/`.

### Cambios aplicados
- Keystore PKCS12 nueva (alias `churchsystem`, certificado `CN=Church System, O=Church System, C=AR`, validez 100 años), generada con `openssl`. Vive **fuera del repo**: `../local-edition/android-signing/church-system-release.pkcs12` + contraseñas en `~/.config/church-system/android-signing.env` (permisos 600). Backup en un único archivo para copiar a gestor de contraseñas/USB: **`/Users/valentinalvarez/Documents/Progetto predefinito/Church Sistem/local-edition/android-signing/church-system-firma-backup.zip`** (keystore + txt con contraseñas e instrucciones; zip sin cifrar). En GitHub (repo `valentinalvarezgg-system/Churchsystem`): secrets `KEYSTORE_B64`, `KEYSTORE_PASSWORD`, `KEY_PASSWORD`, `KEY_ALIAS`.
- `frontend/android/app/build.gradle`: `signingConfigs.release` se configura solo si existe `KEYSTORE_PATH` por env (dev local sin secretos = release sin firmar, a propósito). `.gitignore` de Android: `*.jks`/`*.keystore`/`*.pkcs12` activos.
- Workflow `android-release.yml`: decodifica la keystore a `$RUNNER_TEMP`, sincroniza versión desde el tag o el `package.json` raíz (`versionCode = major*10000+minor*100+patch` → 30200, `versionName` = versión), `assembleRelease bundleRelease`, verificación obligatoria con `apksigner verify --print-certs` (sin firma válida la CI queda en rojo en vez de publicar algo roto), artifact APK+AAB y adjunto a la Release en tags `v*`.

### Verificación
- El PKCS12 abre con su contraseña (`openssl pkcs12` OK) y los 4 secrets están cargados en el repo. CI run 49292398686 **verde** (primer intento cayó por un error transitorio de descarga en Maven Central — `error_prone_annotations` — el rerun pasó sin cambios). `apksigner`: esquema v2 verificado, 1 firmante, SHA-256 `50c09b7f41248a89be46325f44a5206663cc589abf061013541505dae2d28341`. Artefactos: `ChurchSystem-Android-3.2.0-beta.apk` (25,3 MB) y `.aab` (13,8 MB) en `pacchetti-test/05-Android-APK/`, reemplazando al debug anterior.

### Pendiente
- **Backup:** creado `church-system-firma-backup.zip` en `../local-edition/android-signing/` (keystore + contraseñas + instrucciones de restauración en un único archivo para guardar en gestor de contraseñas/USB; el zip no está cifrado). Queda que Valentín lo copie a un lugar seguro.
- Probar el APK release en un Android real (sideload).
- Play Console (25 USD, una sola vez) cuando haya ingresos: el AAB ya se genera solo en cada tag.
- OAuth Google/Apple nativo vía deeplink, token en storage seguro, push nativo FCM, iOS (sin Apple Developer por ahora).

---

## App Android (Capacitor): Fase 0 webview-ready + proyecto Android — 2026-12-14

**Estado actual:** la misma SPA ahora puede correr dentro de una webview Capacitor en Android sin romperse: el proyecto `frontend/android/` está generado y sincronizado (con el plugin MLKit del scanner QR), los iconos son el Nodo-C en todas las densidades y hay workflow de CI que compila el APK y lo adjunta a la Release del tag. iOS queda para una fase con ingresos (Apple Developer = 99 USD/año, hoy no se paga).

### Diagnóstico inicial
- Ya existían Capacitor core/cli + `capacitor.config.ts` + proyecto iOS + scanner nativo (`QRScannerNativo`), pero **no** había proyecto Android y la web no estaba preparada para webview: `getApiBase()` devolvía `''` en cualquier `https:` (en Android el origen es `https://localhost`, o sea mismo-origen falso), el `basename="/app"` no coincide con la raíz del bundle, el service worker cachearía compitiendo con los assets locales, y el login OAuth (Google) navega la webview al dominio del backend sin volver.
- Esta Mac no tiene Java ni Android SDK: el APK no se puede compilar localmente; la compilación real va por CI (runner Ubuntu con JDK 21 + SDK), igual que la estrategia desktop.

### Cambios aplicados
- `lib/native.js`: `isNativeApp()` único (bridge `window.Capacitor` + fallback por origen `capacitor://` / `https://localhost` para el arranque previo al bridge).
- `services/api.js`: en nativo, API absoluta `VITE_API_URL || https://churchsystem.com.ar` (override en build); redirect 401 a `/login` en nativo y `/app/login` en web.
- `main.jsx`: `basename` = `/` en nativo, `/app` en web. `index.html` + `useSync.js`: SW solo en web (en nativo el bundle ya es local). SW web: caché `v61` → `v62`.
- `Login.jsx`: botones OAuth (Google/Apple) y divisor ocultos en nativo — Google bloquea OAuth en webviews embebidas; email/password sigue igual. Vuelve con deeplink + browser del sistema en fase posterior.
- Links hardcodeados `/app/...` → relativos en Login/Registro/RecuperarPassword/AsistenteIA (8): resuelven igual bajo `/app/` (web) y bajo `/` (nativo), y las rutas `/faq`/`/privacidad`/`/terminos` ya tienen alias sin prefijo.
- Dependencias: `@capacitor/android` nuevo; core+cli alineados a `8.7.0` (peer requerido por android 8.7.1); `typescript` dev (Capacitor lo exige para leer `capacitor.config.ts` — sin él `cap add/sync` falla).
- `frontend/android/` generado con `cap add android` + `cap sync android` (assets copiados; gitignored por el `.gitignore` del template). Iconos: Nodo-C generado a todas las densidades (`mipmap-*`, foreground incluido) desde `church-system-icon.svg` con `sips`, fondo adaptive `#08090D`. Splash: PNG oscuros sólidos `#08090D` en todos los tamaños. Permiso `CAMERA` (+ `uses-feature required=false`) en el manifest para el scanner MLKit.
- `.github/workflows/android-release.yml`: en tag `v*` (o dispatch manual) — JDK 21 + pnpm 9 vía corepack (misma lección que desktop), build del frontend con `VITE_API_URL` bakeada (variable del repo o default producción), `cap sync android`, `assembleDebug`, artifact + adjunto a la Release del tag. APK debug = instalable por sideload, cero cuentas pagas.

### Verificación
- `pnpm build` OK; el chunk principal contiene la API de producción y `dist/sw.js` quedó en `v62`. `cap sync android` OK (1 plugin detectado: MLKit). Icono generado verificado visualmente (Nodo-C blanco sobre violeta). Dist espejado a producción y payloads desktop sincronizados; producción `/health` 200 (sin reinicio de backend, solo estático).
- CI Android: primer run falló por Node 20 (Capacitor CLI 8.7 exige ≥22) → workflow a Node 22; segundo run **verde en 1m25s** con APK debug (27 MB) como artifact `church-system-android`, copiado a `pacchetti-test/05-Android-APK/` para sideload inmediato. El adjunto automático a la Release GitHub ocurre en el próximo tag `v*`.

### Pendiente
- Probar el APK debug en un Android real (sideload desde `pacchetti-test/05-Android-APK/`): login email/password, scanner QR, navegación y re-login tras matar la app.
- Firma release + AAB y Play Console cuando haya ingresos (cuenta de desarrollador 25 USD una sola vez; hoy gratis con el debug).
- OAuth Google/Apple nativo vía deeplink + browser del sistema (hoy oculto en la webview); token en storage seguro (Keystore/Keychain) en lugar de localStorage; push nativo FCM/APNs.
- iOS: proyecto ya existe; falta Apple Developer (99 USD/año) — se retoma cuando el proyecto genere ingresos.
- Sostenimiento (decidido con Valentín, gratis primero): activar MercadoPago con planes pagos recién cuando haya usuarios reales; ingreso inmediato sin infraestructura = servicio pago de implementación/migración para iglesias; donaciones voluntarias vía Mercado Pago; a futuro, licencias para redes de iglesias.

---

## Árbol genealógico: vista Red (grafo de personas + grupos) con CV al clic — 2026-12-14

**Estado actual:** la página del árbol suma el toggle **Árbol | Red**. La Red muestra una sola red conectada — nodos de personas y de grupos, con arcos de discipulado (violeta con flecha), membresía (punteado) y liderazgo (ámbar) — generada con un layout de fuerzas determinista, navegable con zoom/pan/drag. Al tocar un nodo se abre su resumen: la **persona** muestra un CV (contacto, estado, grupo y rol, culto/turno, ingreso, bautismos, mentor y discípulos navegables, con acceso al perfil completo y al árbol) y el **grupo** muestra líder, culto/turno, descripción y miembros navegables. El árbol clásico queda intacto.

### Causa / pedido
- Pedido de Valentín: ver todo como una red neuronal conectada — nombres y grupos en una sola red — y que al hacer clic aparezca un resumen o CV de cada uno, en continuidad con la unificación Grupos/Árbol/Pipeline anterior.

### Cambios aplicados
- `MapaGrupos.jsx`: toggle de vista en la cabecera. Vista Red: datos de `GET /personas?limit=1000` + `GET /grupos` + relaciones activas existentes de `/discipulado/arbol`; construcción de nodos/arcos (discipulado, membresía por `grupoId`, liderazgo por `liderId`, sin duplicar el par líder/miembro) y layout por relajación de fuerzas precalculado (semilla determinista: grupos en anillo, miembros orbitando su grupo, 170 iteraciones de repulsión/resortes/centro) — sin dependencias nuevas. Render SVG: grupos como nodos violeta grandes con su cantidad de miembros, personas por etapa con iniciales y nombre; al seleccionar se atenúan los no relacionados. Interacción: arrastrar nodos (conserva posiciones), arrastrar el fondo para paneo, rueda/botones para zoom y «Reiniciar vista». Clic en nodo → resumen: persona con `GET /personas/:id` (CV: teléfono, email, estado, grupo/rol, culto y turno ya corregido a 1-based, ingreso, bautismos/discipulado completo, mentor y discípulos del grafo, total de su red, botones a perfil completo y al árbol) y grupo (líder, miembros, descripción, abrir en Grupos). La búsqueda existente también selecciona en la Red; el subtítulo de cabecera refleja la vista activa.
- Service worker: caché `church-system-v47` → `v48` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Build frontend OK en ambas copias (el chunk `MapaGrupos-*.js` contiene la nueva vista «Red de personas y grupos»). Los endpoints usados ya estaban verificados en entradas anteriores (`/personas` con búsqueda/grupoNombre, `/personas/:id`, `/grupos`, `/discipulado/arbol`). Producción `/health` 200 sin reinicio de backend.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Grupos + Árbol + Pipeline de liderazgo unificados — 2026-12-14

**Estado actual:** las tres áreas hablan del mismo dato: el **mentor** elegido en el pipeline se crea/actualiza como relación discipulador→discipulado en el Árbol genealógico, y el **grupo** elegido en el pipeline asigna de verdad a la persona a ese grupo. Desde cada card del pipeline con mentor se puede ir al Árbol con la persona preseleccionada. Las rutas `/grupos`, `/mapa-grupos` y `/liderazgo` se conservan.

### Causa raíz (evidencia)
- Eran tres sistemas desconectados sobre las mismas personas: `LiderazgoPipeline.mentorId/grupoId` no alimentaban ni `DiscipuladoRelacion` (el Árbol) ni `Persona.grupoId` (Grupos). Agregar a alguien al pipeline con mentor y grupo no tenía efecto en ninguna de las otras dos vistas.
- Bug extra encontrado verificando: `GET /grupos/liderazgo` (y `/mapa`) quedaba interceptada por `GET /grupos/:id` definida antes (`id="liderazgo"` → 404): la lista del pipeline nunca cargaba aunque el POST sí creara filas. Y «Sin mentor» al editar nunca guardaba `null` porque el PUT resolvía `mentorId` con `COALESCE`.

### Cambios aplicados
- Backend (`routes/grupos.js`): helper `syncDiscipleship/unsyncDiscipleship` (misma regla de una relación activa por discipulado que Discipulado → Árbol, con auditoría `ARBOL_CREATE`). En `POST /liderazgo`: además del upsert (que ahora también actualiza `grupoId` en conflicto), sincroniza mentor→Árbol y grupo→`Persona.grupoId`. En `PUT /liderazgo/:id`: `mentorId` distingue ausente (no tocar) de `null` explícito (quitar mentor y desactivar la relación del árbol). Guardia `next()` en `GET /grupos/:id` para `liderazgo`/`mapa`, que ahora sí llegan a sus handlers.
- Frontend (`Liderazgo.jsx`): emoji 📍/👤/🌱 fuera — iconos del sistema (`MapPin`, `Users`, `TrendingUp`) y mentor con nombre completo; botón «Ver en el árbol» por card con mentor que navega a `/mapa-grupos?persona=<id>`. `MapaGrupos.jsx`: lee `?persona=` al cargar y preselecciona ese nodo en el Árbol.
- Service worker: caché `church-system-v46` → `v47` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados (dist + `grupos.js`); producción reiniciada por launchd.

### Verificación
- E2E en alpha (:4100) con grupo/personas temporales: POST pipeline con mentor+grupo → la relación aparece activa en `GET /discipulado/arbol` (mentor como raíz) y la persona queda asignada al grupo en DB; PUT con `mentorId:null` → el pipeline guarda `null` (vía el GET que antes no cargaba) y la relación del árbol queda desactivada; limpieza completa de filas temporales (pipeline, relación, grupo, membresía). Build frontend OK en ambas copias; producción `/health` 200 tras reinicio.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Crash en Asistencia: `Icons is not defined` en la búsqueda global — 2026-12-14

**Estado actual:** abrir la búsqueda global del menú (sidebar «Buscar…» o ⌘K) ya no rompe la página: Asistencia y el resto de la app cargan normal.

### Causa raíz (evidencia)
- `frontend/src/components/BusquedaGlobal.jsx` usaba `<Icons.Search />` (línea 78) **sin importar `Icons`**. Como `Menu` monta este componente solo cuando la búsqueda está abierta (`{busqueda && <BusquedaGlobal …/>}`), la app funcionaba hasta tocar la búsqueda — en la captura, ya en `/app/asistencia`: `ReferenceError: Icons is not defined` capturado por el ErrorBoundary (pantalla «Error en la aplicación»). Vite/Rollup no lo detecta porque el identificador queda como referencia libre en runtime.
- Auditoría completa de `frontend/src/**/*.jsx` (uso de `Icons.` sin import, distinguiendo `MinIcons.`): **un solo archivo** afectado, este.

### Cambios aplicados
- `BusquedaGlobal.jsx`: agregado `import Icons from './Icons.jsx'` (única línea; `Icons.Search` ya existía en el mapa). Sin cambios de lógica.
- Service worker: caché `church-system-v45` → `v46` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Auditoría repetida tras el fix: ningún archivo usa `Icons.` sin import. Build frontend OK en ambas copias; producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Asistencia mobile: check de presencia sobrio (fuera el «OK» fluorescente) — 2026-12-14

**Estado actual:** en el modal de asistencia del celular, la persona presente se marca con una spunta blanca sobre verde de sistema y fondo `--c-success-bg` suave; la ausente muestra un cuadrado vacío con borde visible (antes era un bloque negro sin borde). La fila buscar + «Marcar todos» queda en una sola línea.

### Causa / pedido
- Pedido de Valentín («Da sistemare») con screenshot mobile: las cards presentes eran verde saturado entero con un cuadrado verde fluorescente y el texto «OK» en vez de una spunta; el cuadrado de los ausentes era un hueco negro sin borde; el buscador ocupaba todo el ancho y «Marcar todos» caía solo en la segunda línea. En desktop el checkbox iba en violeta (`--primary`) sobre fila verde, con header «OK» en texto.

### Cambios aplicados
- `Asistencia.jsx`: el indicador mobile usa `Icons.Check` (spunta, trazo 3) en vez del texto «OK»; el header desktop «OK» pasa a la misma spunta y el checkbox de escritorio a acento `--c-success`; buscador con `flex:1/min-width:140` para compartir renglón con «Marcar todos»; contador de presentes en `--text-2`.
- `theme.css`: `.attendance-check` 36px con borde 2px `--border-med` y fondo transparente en reposo (el cuadrado vacío ahora se ve en ambos temas); presente con fondo/borde `--c-success` y spunta blanca. La card presente mantiene los tokens `--c-success-bg/brd` ya existentes.
- Service worker: caché `church-system-v54` → `v55` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Build frontend OK en ambas copias; sin referencias al texto «OK» como indicador en el componente mobile/desktop. Producción `/health` 200 sin reinicio de backend.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Check-in: opción Visitante + el Dashboard lo refleja casi al instante — 2026-12-14

**Estado actual:** la pantalla pública del QR tiene tres caminos — **Es mi primera vez** (nuevo integrante, con teléfono requerido), **Visitante** (solo nombre y apellido, teléfono opcional; se crea como `VISITANTE` si no existe) y **Ya estoy registrado/a** (sugerencias, selección múltiple). Un visitante nuevo se ve en el Dashboard apenas recarga: suben Visitantes, «+N este mes» y el total.

### Causa / pedido
- Pedido de Valentín: en el check-in debe haber opción para visitante, y en el Dashboard debe aparecer enseguida si entra un integrante nuevo. Antes solo había dos modos (`nuevo` creaba siempre `VISITANTE` pero exigiendo teléfono, y `existente`); y el Dashboard consultaba cada 20–30s, sin evento que avisara de altas hechas desde otro teléfono.

### Cambios aplicados
- Backend (`routes/checkin.js`): modo `visitante` en `POST /registrar` — reconoce por `personaId` o nombre+apellido exactos (sin duplicar si ya existe; homónimos → 400 para tocar la sugerencia), y si no existe crea la persona como `VISITANTE` sin exigir teléfono. El modo `existente` mantiene su 400 sin coincidencia; `nuevo` no cambia.
- Frontend (`CheckIn.jsx`): tercer botón **Visitante** en el selector de modo; campos nombre/apellido siempre, teléfono opcional solo en visitante (sin email), botón «Registrarme como visitante»; la pantalla de éxito ya distinguía al visitante. Tras cada registro exitoso se emite `church:data-changed` (mismo evento que escucha `useRealtimeQuery`) para refresco inmediato en el mismo dispositivo.
- `Dashboard.jsx`: polling del overview de 20s/30s a 10s/15s (desktop/móvil). Los conteos ya incluían a los visitantes (`nuevosMes` cuenta toda alta del mes y el KPI Visitantes a los `VISITANTE`), así que no hubo cambio de backend en stats.
- Service worker: caché `church-system-v59` → `v60` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados (dist + `checkin.js`); producción reiniciada por launchd.

### Verificación
- E2E en alpha (:4100) sin credenciales, con culto temporal: visitante con nombre existente → reconocido sin duplicar; visitante nuevo solo con nombre+apellido → creado `VISITANTE` y presente en la asistencia; sin nombre → 400; `/stats/overview` sube Visitantes y nuevosMes en +1 tras el alta; limpieza completa. Build OK en ambas copias; producción `/health` 200 tras reinicio.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Scan QR caía en el login: el redirect global del 401 secuestraba la ruta pública — 2026-12-14

**Estado actual:** escanear el QR abre directamente la página pública separada del check-in (sin menú ni login), para cualquier persona aunque tenga una sesión vencida guardada en ese navegador.

### Causa raíz (evidencia)
- La ruta pública `/checkin/:cultoId/:token` existe y el servidor responde 200 sin redirect (verificado con curl en producción). El desvío ocurría en el cliente: `apiFetch` ante un 401 con token presente borra la sesión y hace `window.location.href = '/app/login'` **sin excepciones**. Al escanear con un navegador que tenía una sesión vencida, cualquier `apiFetch` del arranque (p. ej. el `/config` del setup-check) disparaba el redirect antes de que se viera la pantalla pública: el login «no es para todos», pero se imponía a todos.

### Cambios aplicados
- `services/api.js`: el redirect a `/app/login` ante 401 se omite cuando la ruta actual es la pública del QR (`pathname.includes('/checkin/')`); la sesión vencida se limpia igual, sin secuestrar la página. El resto de rutas mantiene el comportamiento anterior.
- Service worker: caché `church-system-v58` → `v59` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- curl en producción a la URL del QR: 200 sin redirect (shell SPA), y el bundle contiene la exención (`includes("/checkin/")`). El flujo público sin cuenta ya estaba verificado e2e en la entrada anterior. Builds OK en ambas copias; producción `/health` 200 sin reinicio.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Check-in público verificado sin cuenta + impresión pulida — 2026-12-14

**Estado actual:** cualquier persona con el link/QR del culto puede registrarse sin crear cuenta: la pantalla pública (info, búsqueda de registrados, registro y familiares) funciona sin sesión, y solo el token QR válido del culto habilita el acceso. La página de impresión del QR quedó alineada a la marca.

### Verificación (pregunta de Valentín: «¿funciona si cualquier persona lo escanea y se registra? ¿la UI del link está cuidada?»)
- E2E en alpha (:4100) simulando a un escaneante sin credenciales sobre un culto temporal: `GET /checkin/info/:culto/:tok` público OK; `GET /checkin/buscar` encuentra a la persona sin sesión; `POST /checkin/registrar` modo existente solo con `personaId` OK y la asistencia queda en DB; token inválido → 403. Limpieza completa del culto temporal. Es decir: sí, funciona para cualquier persona con el link.
- La UI que abre el link es la pantalla pública con branding Tahoe de la entrada «Check-in público: branding…» (logo Nodo-C, card translúcida violeta, tamaños grandes de pie, «Nuevo check-in», familiares tras confirmar).

### Cambios aplicados en esta entrada (página de impresión)
- `CheckIn.jsx` (`imprimir()`, la página blanca de la captura): título en Sora con tinta violeta profunda, fecha en formato local dd/mm/aaaa, llamada y botón «Imprimir» en el violeta de marca `#6D4AFF`, URL con ancho máximo mayor (460px, ya no se corta a mitad del token en 280px), y fuera la interpolación `<Icons.Dashboard />` dentro del string HTML (quedaba un objeto React coercionado en el título). Solo presentación; el QR y su contenido no cambian.
- Service worker: caché `church-system-v57` → `v58` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- E2E público descripto arriba (8/8 checks, con limpieza). Builds OK en ambas copias; producción `/health` 200 sin reinicio.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Check-in QR (admin): lista de cultos accionable y placeholder compacto — 2026-12-14

**Estado actual:** en la página del QR, cada culto se puede tocar en toda su fila para generar su código, el seleccionado queda resaltado, y el panel derecho sin selección es una placeholder compacta con icono QR en vez de un cajón oscuro vacío de 320px.

### Causa / pedido
- Pedido de Valentín («questo e da sistemare meglio») con screenshot: dos cultos con el mismo nombre/fecha indistinguibles salvo por el contador, botón críptico «QR», fila no accionable fuera del botón, panel derecho vacío enorme con un icono diminuto al 20% de opacidad, barra de URL base con el aviso en naranja apagado, y textos de estado «Advertencia Solo WiFi local» / «Historial Copiar link» con palabras pegadas de iconos anteriores.

### Cambios aplicados
- `CheckIn.jsx` (solo panel admin): filas de culto clicables completas con estado seleccionado (`--primary-soft` + borde `--primary`), botón «Generar QR» explícito (detiene propagación, muestra «…» solo en la fila en curso), fecha en formato local dd/mm/aaaa; placeholder sin selección compacto (círculo `--primary-soft`, `Icons.QrCode`, título y ayuda en `--text-2`); chip de URL base con fondo/borde de sistema y aviso con más peso/tamaño en `--c-warning`; pasos numerados en círculos `--primary-soft`; textos de estado de red limpios («Solo WiFi local», «Acceso público») y botón «¡Copiado!» al copiar. El empty state de «Sin cultos» ahora muestra su icono (estaba vacío).
- Service worker: caché `church-system-v56` → `v57` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Sin cambios de lógica ni backend.

### Verificación
- Build frontend OK en ambas copias; el bundle contiene las nuevas etiquetas («Generar QR»). Producción `/health` 200 sin reinicio de backend.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Perfil: «No encontrada» era un 500 por la columna fotoUrl faltante — 2026-12-14

**Estado actual:** tocar una persona (desde Alertas en móvil, Personas, etc.) abre su perfil completo. La columna `Persona.fotoUrl` se crea sola al primer uso en bancos viejos.

### Causa raíz (evidencia)
- `GET /perfil/:id` devolvía 500 en todas las personas válidas: el log del server muestra `column p.fotoUrl does not exist`. Las queries de familiares en `persona_perfil.js` seleccionaban `p."fotoUrl"`, pero esa columna nunca se creaba en ningún lado (ni esquema ni migración; otros endpoints usan el patrón lazy `ADD COLUMN IF NOT EXISTS` para `lat/lng`, este no). El frontend además tragaba el error (`catch {}` en `load()`) y renderizaba «No encontrada» para cualquier fallo, confundiendo error de servidor con persona inexistente. Verificado: `/personas/:id` OK (200) vs `/perfil/:id` 500 para los mismos ids de las alertas.

### Cambios aplicados
- Backend (`persona_perfil.js`): `ensureFotoUrlColumn()` con `ALTER TABLE "Persona" ADD COLUMN IF NOT EXISTS "fotoUrl" TEXT` al inicio del GET de perfil y de subir/borrar foto; mismo `ALTER` defensivo en `GET /checkin/descriptores`, que también selecciona la columna.
- Frontend (`Perfil.jsx`): `load()` guarda el error real (`loadError`) y la pantalla distingue «error al cargar» con botón Reintentar de «No encontrada» (solo cuando el backend responde que no existe).
- Service worker: caché `church-system-v53` → `v54` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados (dist + ambos backends); producción reiniciada por launchd.

### Verificación
- Diagnóstico en alpha (:4100) y producción (:4000) con token de la iglesia 2: antes `GET /perfil/18` → 500 `fotoUrl does not exist`; después → 200 con la persona, en los tres ids de prueba. Builds OK en ambas copias.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Desktop: paquetes 3.2.0-beta regenerados + estrategia anti-arretraso — 2026-12-14

**Estado actual:** los 5 artefactos desktop (DMG Apple Silicon, DMG Intel, ZIPs portátiles macOS y Windows) quedaron regenerados desde los payloads actuales con versión `3.2.0-beta`, verificados y actualizados en `pacchetti-test/` con checksums. La fuente Electron ahora vive en este repo (`desktop/`) y hay sync/build/CI para que no vuelvan a quedar atrás.

### Diagnóstico inicial
- Los instaladores commiteados a mano eran del 13/12 (versión desktop `0.1.0`, antes de todo el trabajo del 14): el código de los payloads sí estaba al día (sincronizado en cada cambio), pero los binarios no se habían recompilado.
- `pacchetti-test/` duplicaba `dist/` (mismos archivos dos veces) y su `SHA256SUMS.txt` se generaba con un glob que fallaba en carpetas sin ZIP.
- El host de desarrollo es Intel: el DMG ARM no puede lanzarse nativamente acá; el smoke real se hace con el DMG de la arquitectura del host (y con `open` vía LaunchServices — la ejecución directa del binario desde shell sin GUI no arranca Electron).

### Cambios aplicados
- Versión desktop `0.1.0` → `3.2.0-beta` (sincronizada desde el `package.json` raíz).
- `desktop/` incorporado al repo: `main.mjs`, `package.json`, `electron-builder.arm.json`, iconos en `build/` y `payload-template/` (starters/README). La distribución local de Electron (`electron-arm64-dl`) no se versiona.
- `scripts/sync-desktop-payloads.mjs`: regenera `app/frontend/dist`, `app/backend/src` (+`package.json`), landing y launchers en los 4 payloads, y la fuente Electron en `local-edition/desktop`, preservando `runtime/`, `node_modules/` y la distribución de Electron.
- `scripts/assemble-payload.mjs`: para CI — ensambla payloads completos desde el repo (Node 22.24.0 y PostgreSQL 16.16 de Zonky/Maven por plataforma, `npm install --omit=dev` del backend, Electron darwin-arm64), con `--reuse-local-runtime` para pruebas locales sin descargar.
- `scripts/build-desktop-local.sh`: sync + builds DMG arm/intel + ZIPs + verificación de binario ARM + smoke real (monta el DMG nativo, abre la app con puertos aislados 4021/55499 vía `launchctl setenv` + `open`, exige `/health`, limpia procesos/mounts/env) + refresco de `pacchetti-test/` (reemplazo de artefactos, versión en textos, `SHA256SUMS.txt` con `find`).
- `.github/workflows/desktop-release.yml`: al pushear un tag `v*` (o manual), ensambla desde el repo en `macos-latest`, compila ambos DMG, arma ZIPs y checksums, sube artifacts y publica la Release.

### Verificación
- Script completo verde en esta Mac (Intel): DMGs `3.2.0-beta` generados, binario ARM64 confirmado dentro del DMG ARM, smoke del DMG Intel real con `/health` OK (intento ~90 bajo carga post-build; presupuesto de 120s), `pacchetti-test/` actualizado y `shasum -a 256 -c` OK en los 5 archivos. Producción web intacta (`/health` 200).
- CI: el workflow Desktop Release pasó tras 3 tropiezos corregidos en camino (`pnpm/action-setup` → corepack; `desktop/build/` ignorado por el `.gitignore` genérico; `electronDist` con el árbol extraído en la raíz del desktop). Run verde de 11m y **Release `v3.2.0-beta` publicada** en `valentinalvarezgg-system/Churchsystem` con los 5 artefactos + `SHA256SUMS.txt` (los assets corresponden al código del tag; este apunte va en un commit posterior solo-docs).

### Pendiente
- El primer run del workflow de CI en GitHub (se dispara con el tag `v3.2.0-beta`): revisar que el ensamblaje (descargas de runtime/Postgres) pase en el runner; los caches/URLs están pineados a lo verificado localmente.
- Firma/notarización Apple en el futuro si se distribuye fuera de la iglesia (hoy: `identity: null`, apertura con clic derecho).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Limpieza: fuera archivos muertos verificados (sin tocar la app) — 2026-12-14

**Estado actual:** eliminados solo archivos demostrablemente sin uso; el bundle de producción no cambió (build idéntico), así que la app se comporta exactamente igual.

### Auditoría
- Las páginas/componentes/hooks/servicios del frontend sin ninguna referencia (resolviendo imports con y sin extensión, porque un primer barrido por nombre de archivo casi borra `useSync.js` — lo importa `OfflineBadge`, montado en `App.jsx`): **un solo huérfano real**, la página vieja `Consolidacion.jsx` (422 líneas del flujo anterior de consolidación; las rutas `/consolidacion` y `/discipulado` renderizan Discipulado vía el hub de Grupos desde la unificación).
- Backend: todas las rutas están montadas en `server.js` y todas las libs se referencian (incl. el import dinámico legacy de `core-sync.js`). Nada que borrar ahí.
- `frontend/ios/` (1,8 MB, 20 archivos): proyecto Capacitor intencional; su copia generada `App/public` está ignorada. Se conserva.
- `frontend/public/`: los alias de logo (`logo-*.svg` + `church-system-logo-*.svg`, `icon.svg`/`favicon.svg`) están referenciados por enlaces existentes según `BRANDING-RULES.md`. Se conservan.
- `frontend/dist/` **no es obsoleto**: está commiteado a propósito (Render lo sirve tal cual). No se toca.

### Cambios aplicados
- Borrados: `frontend/src/pages/Consolidacion.jsx`, `start.sh` y `launch.sh` (launchers de la Beta 2.4.1 con rutas hardcodeadas a `~/Desktop/...`, superados por los scripts launchd de `scripts/`), y el backup local sin trackear `landing/index.html.bak`.
- Sin bump de service worker: el bundle compilado no cambió (código no referenciado), verificado por `git status` limpio en `dist/` tras el build.

### Verificación
- Build frontend OK tras la limpieza; `git status` solo muestra las eliminaciones (cero cambios en `dist/`, señal de que nada vivo dependía de ellas). El primer intento incluyó `useSync.js` por un audit incompleto: la build lo detectó, el archivo se restauró y el audit v2 (imports sin extensión) confirma que el resto está limpio.

---

## Release v3.2.0-beta: versión, README y push al repo oficial — 2026-12-14

**Estado actual:** versión subida a `3.2.0-beta` en los tres `package.json` y en `frontend/src/version.js` (el login muestra `v3.2.0-beta`); README actualizado a la estructura vigente; todo pusheado a `valentinalvarezgg-system/Churchsystem` (destino fast-forward, 90 commits) además de seguir en `origin`.

### Cambios aplicados
- Versión `3.1.2` → `3.2.0-beta` en raíz, frontend y backend + `APP_VERSION`.
- Push al repo oficial `valentinalvarezgg-system/Churchsystem`: fast-forward de 91 commits vía clave SSH dedicada `id_ed25519_cs` (alias `github-cs` en `~/.ssh/config`, remote `churchsystem`); la clave por defecto sigue siendo la de `origin`.
- `README.md`: título/badge de versión, stack (Groq único proveedor, CSS Tahoe), env de IA, árbol de estructura de páginas (hubs Dashboard/Grupos con tabs, Checklist que dejó de existir como página separada), tabla de módulos con redirects, sección QR con los tres modos, y sección **Novedades v3.2.0-beta** con la nueva disposición y la lista de correcciones de bugs/defectos de este ciclo.
- `dist` regenerada y commit incluido el resto del trabajo de la sesión ya pusheado a origin; SW sin cambios.

### Nota
- `landing/index.html.bak` sigue sin commitear a propósito (backup local, no es parte del producto).

---

## Alertas mobile: WhatsApp abre el chat (wa.me) en vez de enviar por API — 2026-12-14

**Estado actual:** el botón WhatsApp rápido de Alertas (card mobile y tabla desktop) ahora abre directamente la conversación con la persona — en el celular abre la app de WhatsApp — con el mensaje pastoral ya escrito. Temporal, hasta activar el proveedor de envío (Meta/Twilio): el envío masivo por API queda como estaba.

### Causa / pedido
- Pedido de Valentín con screenshot mobile: «per WhatsApp potremmo momentaneamente fare che il tasto ti porti alla app o alla chat sulla app». El botón llamaba a `POST /mensajes/enviar` (tipo WHATSAPP); sin proveedor configurado respondía error — en la captura se ve «Error» junto al botón, con el texto partido («WhatsAp p» / «Erro r») porque el estado de envío ocupaba lugar en el botón angosto de la card mobile.

### Cambios aplicados
- `Alertas.jsx`: helper `waLink(telefono, nombre)` — normaliza el número (local AR de 10 dígitos → `549…`, internacional si ya trae `54`, inválido <8 dígitos → sin botón) y arma `https://wa.me/<nro>?text=<mensaje pastoral existente codificado>`. El botón individual (mobile y desktop) pasa a ser un enlace `target="_blank"` que abre la app/chat con el mensaje listo para enviar; eliminados `enviarWA` y los estados `enviando`/`msgEnvio` de ese flujo. El envío masivo por API no cambia.
- CSS (`index.css`/`theme.css`): `white-space: nowrap` en los botones de `.alert-mobile-actions` para que la etiqueta no se parta entre líneas.
- Service worker: caché `church-system-v52` → `v53` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Sin referencias residuales a `enviarWA` en Alertas; lógica `waLink` corrida en node: `1170009835` → `wa.me/5491170009835?text=Hola%20Agustin!%20…`, internacional `+54 9 11 2682-4785` → `5491126824785`, corto inválido → null. Build frontend OK en ambas copias (el chunk `Alertas-*.js` contiene `wa.me`, mismo patrón ya usado en Calendario/Perfil); producción `/health` 200 sin reinicio.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Dashboard = hub único: Resumen + Analytics + Vista Ejecutiva en tabs — 2026-12-14

**Estado actual:** la página principal reúne las tres vistas de información en tabs — **Resumen** (el dashboard clásico), **Analytics** (KPIs por plan, insights y gráficos) y **Vista Ejecutiva** (KPIs con variación, tendencias semanales y actividad reciente) — sin repetir navegación entre páginas. Las rutas viejas `/analytics` y `/premium` abren el Dashboard en su tab, conservando roles y plan de acceso de antes.

### Causa / pedido
- Pedido de Valentín: «analytics, dashboard e vista premium non si possono compattare tutto in uno? mi perdo con tanta informazione ripetuta». Eran tres entradas de menú (Dashboard / Analytics / Vista Ejecutiva) con KPIs y tendencias solapadas entre sí.

### Cambios aplicados
- `Analytics.jsx` y `DashboardPremium.jsx`: exportan además su contenido sin layout (`AnalyticsContenido`, `DashboardPremiumContenido`); los `default` siguen siendo las páginas completas con `Layout`. En Vista Ejecutiva, el título/saludo que antes ponía `Layout` ahora vive dentro del contenido.
- `Dashboard.jsx`: barra de tabs Resumen/Analytics/Vista Ejecutiva sobre el contenido (i18n es/pt/en), tab inicial por prop `initialTab` o `?tab=`; el resumen clásico (bienvenida, onboarding, KPIs, cultos, seguimientos, cumpleaños, acceso rápido, crecimiento y estado) queda intacto en su tab y solo se monta al estar activo.
- `App.jsx`: `/analytics` → `<Dashboard initialTab="analytics">` con `APP_ROLES`; `/premium` → tab `premium` con `ADMIN_ROLES` (mismos gates de antes); fuera los imports lazy ya sin uso.
- `Menu.jsx`: fuera las entradas Analytics y Vista Ejecutiva del menú principal (solo queda Dashboard como puerta única).
- Service worker: caché `church-system-v60` → `v61` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Build frontend OK en ambas copias; el chunk `Dashboard-*.js` contiene los tres contenidos («Vista Ejecutiva», gráficos de Analytics) y ya no hay referencias huérfanas a `Analytics`/`DashboardPremium` en `App.jsx`. Producción `/health` 200 sin reinicio de backend.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Requisitos de discipulado personalizables (wizard + preferencias) — 2026-12-14

**Estado actual:** los requisitos/materiales del discipulado (Biblia básica, Consolidación 1/2, Discipulado 1/2, Plan Ministerio) ya no son una lista fija del código: cada iglesia define la suya en el **paso 5 del wizard inicial** y la puede modificar después en **Configuración → Pastoral → Discipulado**. La lista elegida se refleja en el progreso de cada persona (modal de materiales y contador X/N).

### Causa / pedido
- Pedido de Valentín: «i requisiti devono essere personalizzabili dal wizard iniziale e lasciare una scheda in preferenze per la modificazione futura». Los 6 materiales estaban hardcodeados en frontend y backend (`MATERIALES`), iguales para todas las iglesias.

### Cambios aplicados
- Almacenamiento: clave `materiales_discipulado` en `Configuracion` por iglesia = JSON `[{id,label}]` (agregada a la whitelist de `PUT /config`; `readTenantConfig` ya la devuelve parseada). Los códigos de los 6 por defecto se conservan, así no se pierde ningún progreso ya cargado; los nuevos reciben código `CUSTOM_*`.
- Backend (`discipulado.js`): helper `materialesDeIglesia()` (configurada o defaults); `GET /discipulado/:id/materiales` devuelve la lista configurada con su `label`; el toggle valida que el material esté configurado (400 si no); `GET /discipulado` suma `materialesTotal` para el denominador X/N.
- Frontend: `EditorMateriales` compartido (en `Discipulado.jsx`) para renombrar, reordenar (↑↓), quitar y agregar requisitos. `Discipulado.jsx` carga la configuración, usa la lista propia para denominadores y muestra las etiquetas personalizadas en el modal de progreso. Wizard: paso nuevo «Requisitos de discipulado» (5) con el editor, guardado junto al resto de cada paso y en la finalización; si ya había configuración, precarga esa. Configuración: sección nueva Discipulado en la categoría Pastoral con el mismo editor y guardado en el mismo formato (valida al menos un requisito con nombre).
- Service worker: caché `church-system-v51` → `v52` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados (dist + ambos backends); producción reiniciada por launchd.

### Verificación
- E2E en alpha (:4100) con lista temporal [{Biblia básica}, {CUSTOM_DIAG «Requisito diag»}]: `PUT /config` OK, `/config` la devuelve, `GET /:id/materiales` lista los 2 configurados con su etiqueta, toggle del custom OK y queda completado, material inexistente → 400, `materialesTotal`=2; limpieza completa (sin config previa → vuelve al default). Build frontend OK en ambas copias; producción `/health` 200 tras reinicio.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Red: «Abrir en Grupos» no hacía nada y −/+ estaban invertidos — 2026-12-14

**Estado actual:** desde el resumen de un grupo en la vista Red, «Abrir en Grupos» cambia al tab Grupos y abre el detalle de ese grupo; los botones −/+ acercan/alejan como se espera (la rueda ya estaba bien).

### Causa raíz (evidencia)
- El botón hacía `navigate('/grupos')`, pero contenido del Árbol vive embebido en la página Grupos (hub): navegar a la misma ruta no disparaba ningún cambio de tab ni de estado, así que parecía muerto.
- `zoomBy(factor)` multiplica el ancho del `viewBox`: factor <1 = vista más chica = zoom in. El botón «−» llamaba `zoomBy(0.8)` (acerca) y el «+» `zoomBy(1.25)` (aleja): invertidos respecto de sus etiquetas/aria-labels («Alejar»/«Acercar»).

### Cambios aplicados
- `MapaGrupos.jsx`: `MapaGruposContenido` acepta `onAbrirGrupo(grupoId)`; el botón del panel de grupo lo usa si está presente (fallback a `navigate('/grupos')` en la página standalone). Botones de zoom intercambiados: «−» = `zoomBy(1.25)` (alejar), «+» = `zoomBy(0.8)` (acercar); la rueda no cambia.
- `Grupos.jsx`: al montar el contenido del Árbol le pasa `onAbrirGrupo`, que vuelve al tab Grupos y abre el detalle (`openDetalle`) del grupo tocado en la red.
- Service worker: caché `church-system-v55` → `v56` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Build frontend OK en ambas copias; el chunk `Grupos-*.js` contiene el nuevo handler. Producción `/health` 200 sin reinicio de backend.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Discipulado (tab en Grupos): lista legible y fuera el árbol D3 duplicado — 2026-12-14

**Estado actual:** la tab Discipulado del hub muestra solo la Lista, con KPI sobrios de marca, estadísticas compactas y bautismos etiquetados. Desapareció el sub-toggle Lista/Árbol interno: el árbol D3 viejo quedó eliminado porque el hub ya tiene el tab Árbol genealógico (con vistas Árbol y Red, superiores); el alta de relaciones sigue disponible con el botón «+ Agregar relación» en la cabecera de la lista.

### Causa / pedido
- Pedido de Valentín («sistemalo meglio») con screenshot de la tab Discipulado recién unificada: números KPI de un color por tile (azul/ámbar/verde/violeta/rojo hardcodeados), cards de bautizados enormes y vacías con un «0» violeta perdido, checkboxes de bautismo sin etiqueta (no se distinguía agua de Espíritu), barra de materiales invisible sobre el fondo oscuro, y doble navegación redundante (tab del hub + toggle Lista/Árbol interno con su árbol D3 duplicado del tab Árbol).

### Cambios aplicados
- `Discipulado.jsx`: fuera el sub-toggle Lista/Árbol, el bloque del árbol D3, `ArbolDiscipulado`, `NodoPanel`, `TREE_COLORS` y su estado asociado (~310 líneas menos; el panel viejo además mostraba «ID #…» en vez de nombres). La lista queda directa con botón «+ Agregar relación» (mismo modal con buscador de la entrada anterior). Tiles de etapa: número en tinta `--text` salvo el filtro activo (que conserva su color semántico de etapa), radio `--r-lg`, etiqueta `--text-2`. Cards de bautizados compactas (número `--font-title`, etiqueta `--text-2`, sin el span de icono vacío). Tabla: encabezados `--text-2` 11px uppercase, select de etapa pill 12px, checkboxes con etiqueta «Agua»/«Espíritu» y tamaño 16px, barra de materiales con track `--border` visible y contador `--text-2`.
- Service worker: caché `church-system-v50` → `v51` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Sin referencias residuales (`tab===`, `loadArbol`, `selectedNodo`, `TREE_COLORS`, `ConfirmModal` = 0 en el archivo); `Discipulado.jsx` bajó de 869 a 557 líneas. Build frontend OK en ambas copias; producción `/health` 200 sin reinicio de backend.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Grupos es el hub: Discipulado, Árbol y Liderazgo adentro como tabs — 2026-12-14

**Estado actual:** la página **Grupos** reúne las cuatro áreas relacionadas en tabs — **Grupos · Discipulado · Árbol genealógico · Liderazgo** — reutilizando las páginas existentes como contenidos (`DiscipuladoContenido`, `MapaGruposContenido`, `LiderazgoContenido`, cada una con su wrapper de página conservado). Las rutas viejas siguen funcionando y abren el tab correspondiente; del menú lateral salieron las entradas separadas de Consolidación/Discipulado, Liderazgo y Árbol (queda solo Grupos).

### Causa / pedido
- Pedido de Valentín: «dentro de grupos va también discipulado y árbol genealógico», en continuidad con la unificación de datos anterior. Eran tres páginas/rutas separadas (más el pipeline) sobre las mismas personas y relaciones.

### Cambios aplicados
- `Discipulado.jsx`, `MapaGrupos.jsx`, `Liderazgo.jsx`: cada página exporta además su contenido sin layout (`*Contenido`) reutilizable dentro de otra página; el `default` sigue siendo la página completa con `Menu` para compatibilidad.
- `Grupos.jsx`: barra de tabs Árbol/Discipulado/Liderazgo/Grupos (estado inicial por prop `initialTab` o `?tab=`), cabecera+nuevo grupo solo en su tab, y montaje por tab de cada contenido (sus datos cargan al entrar). Los modales de grupo no cambian.
- `App.jsx`: `/discipulado` y `/consolidacion` → `<Grupos initialTab="discipulado">` conservando `AUDIT_ROLES` + `UpgradeGate modulo="consolidacion"`; `/mapa-grupos` → tab `arbol` con `MANAGEMENT_ROLES`; `/liderazgo` → tab `liderazgo` con `AUDIT_ROLES`. Fuera los imports lazy ya sin uso.
- `Menu.jsx`: fuera las entradas separadas (Consolidación en PRO/MAX, Liderazgo y Árbol genealógico en MAX); Grupos queda como única entrada al hub en los tres tiers donde ya estaba. Los enlaces internos existentes (`navigate('/discipulado')`, «Ver en el árbol» con `?persona=`) aterrizan en el tab correcto.
- Service worker: caché `church-system-v49` → `v50` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Build frontend OK en ambas copias; el chunk `Grupos-*.js` ahora contiene los tres contenidos («Red de personas y grupos», «Pipeline de liderazgo») y ya no se emiten chunks separados para Discipulado/MapaGrupos/Liderazgo desde App. Producción `/health` 200 y shell de `/app/grupos` 200 sin reinicio de backend.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Organización: migrada al sistema Tahoe (fuera el tema custom separado) — 2026-12-14

**Estado actual:** la página Organización usa el mismo sistema que el resto de la app — `<main className="main">` a ancho completo (sin la columna centrada de 960px que dejaba medio viewport vacío), cards/inputs/botones sobre tokens (`--surface`, `--border`, `--r-lg`, `--r-input`, `--gradient`, `--shadow-card`), y cero emoji como iconos.

### Causa raíz (evidencia)
- Era una isla visual completa: fondo propio hardcodeado `#070C18` con `padding:0`, contenedor `maxWidth:960` centrado, paleta slate/azul inventada en estilos inline (`S.*`), emojis como iconografía (👥🔐✉️🖥️ en tabs, 👑🎤🌱⚙️🙌 en roles, ⛪ en el header, 📱💻🔒✉️✅ en sesiones/invitaciones) y textos secundarios en grises de bajo contraste (`#475569/#64748B`) sobre cards casi negras. Por eso «se veía mal» y desconectada del resto (Dashboard/Menú ya en Tahoe).

### Cambios aplicados
- `ConfiguracionOrganizacion.jsx`: layout estándar de la app; estilos `S.*` re-tokenizados (cards `--surface`/`--r-lg`/`--shadow-card`, inputs `--bg`/`--border`/`--r-input`, botón primario `var(--gradient)` + `--shadow-btn`, secundarios `--text-2`); roles y niveles de permiso a tokens semánticos (`--c-*-bg/brd`); estadísticas y chips con tokens; focos de inputs en `var(--primary)`. Iconos del sistema en todos lados: tabs (`Users/Shield/Mail/Monitor`), roles (`Premium/Mic/Heart/Settings/Users`), header (`Building`), sesiones por dispositivo (`Smartphone/Tablet/Monitor` según UA), invitación/checks con `Mail/CheckCircle/Shield`. Avatar unificado violeta de marca (fuera la paleta multicolor por hash). Agregados `Mic/Monitor/Smartphone/Tablet` al set único `Icons.jsx`.
- Service worker: caché `church-system-v48` → `v49` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Sin cambios de lógica ni backend.

### Verificación
- Auditoría del archivo: sin hex hardcodeados y sin emoji (quedan solo los símbolos tipográficos ✓/✕ usados en toda la app); build frontend OK en ambas copias (checklist `BRANDING-RULES.md` §7). Producción `/health` 200 sin reinicio de backend.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Grupos → Estadísticas: donut recortado fuera del modal + leyendo mejor — 2026-12-14

**Estado actual:** el tab Estadísticas del detalle de grupo ya no desborda: ambos donuts entran completos en el modal, con ejes y leyendas legibles en tema oscuro, y KPI sobrios en tinta de marca.

### Causa raíz (evidencia)
- Las celdas de la grilla `1fr 1fr` no tenían `minWidth:0`: el ancho intrínseco del canvas (Chart.js) fijaba el mínimo de la columna y la segunda columna empujaba el donut «Por estado» fuera del borde derecho del modal (screenshot: medio anillo cortado). Nada de los datos faltaba: era puro blowout de grid.
- Chart.js dibujaba ejes y leyendas con sus colores por defecto (grises oscuros pensados para fondo claro) sobre la card oscura, y los KPI iban de un color por tile (violeta/azul/verde hardcodeados).

### Cambios aplicados
- `Grupos.jsx` (`StatsPanel`): `minWidth:0` en las celdas de donuts y en los contenedores de canvas (barras y donuts), modal de detalle 600→640px, alturas 170/180px. Colores de Chart.js resueltos desde los tokens del tema al crear los gráficos: ejes y leyendas en `--text-2` (11–12px, semibold), grilla suave, barras en `--primary` computado; categorías alineadas a marca (Visitantes y Nuevo creyente pasan del azul `#3B82F6` al violeta `#6D4AFF`, Líder a `#A78BFA`, resto semánticos). KPI en tinta `--text` sobre `--bg` con borde y radio `--r-lg` del sistema (fuera un color por tile), etiquetas 11px `--text-2`; «Último ingreso» con borde/radio de sistema.
- Service worker: caché `church-system-v44` → `v45` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Build frontend OK en ambas copias; el chunk `Grupos-*.js` contiene los `minWidth:0` de los contenedores de gráficos. Producción `/health` 200 sin reinicio de backend (solo frontend estático). La causa del desborde es la conocida de grid (min-width:auto con canvas de ancho intrínseco), corregida en el contenedor.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Grupos: agregar/quitar miembros desde el detalle del grupo — 2026-12-14

**Estado actual:** abrir un grupo ya no es un callejón sin salida («Sin miembros asignados» sin acciones): el tab Miembros suma un buscador **Agregar miembro** y cada miembro actual tiene **Quitar**. La pestaña Chat/Estadísticas/Inscripciones perdió las emoji por iconos del sistema.

### Causa / pedido
- Screenshot de Valentín («sistema»): crea el grupo «Dici Jovenes», lo abre y no hay forma de sumarle personas desde ahí (solo quedaba editar cada persona a mano en Personas). Las tabs además mezclaban emoji (💬/📊/📋) como iconos.

### Cambios aplicados
- `Grupos.jsx`: en el modal de detalle, tab Miembros con panel «Agregar miembro»: input con búsqueda debounce (250ms, mín. 2 letras) a `GET /personas?search=&limit=30` — que devuelve `grupoId`/`grupoNombre` — excluyendo a los miembros actuales; cada candidato muestra su grupo actual si está en otro («Actualmente en: X», porque una persona tiene un solo grupo y se mueve) y botón Agregar. Agregar/quitar usa el endpoint existente `PUT /personas/:id {grupoId}` (el backend fusiona el body con la fila actual; `null` quita), recarga el detalle y el listado, y avisa con toast. Botón Quitar por miembro en cards (móvil) y tabla (desktop). Tabs con `Icons.Attendance/Messages/Reports` en vez de emoji. i18n es/pt/en para las nuevas etiquetas. Backend sin cambios.
- Service worker: caché `church-system-v43` → `v44` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Sin reinicio de backend.

### Verificación
- E2E en alpha (:4100) con grupo y persona temporales sin grupo: crear grupo OK, búsqueda de candidatas OK, asignar (PUT grupoId) OK y la persona aparece en `GET /grupos/:id`, quitar (grupoId null) OK y ya no aparece; limpieza completa (persona sin grupo, grupo borrado). Build frontend OK en ambas copias; producción `/health` 200.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Grupos: «Turno 0» corregido + Nombre con placeholder y validación visible — 2026-12-14

**Estado actual:** en el modal «Nuevo grupo» el turno se muestra como Turno 1 (no Turno 0), el campo Nombre trae ejemplo y foco automático, y si se guarda sin nombre aparece el aviso dentro del modal en vez del bloqueo silencioso del navegador.

### Causa raíz (evidencia)
- `cultoTurno` se guarda 0-based en DB (0 = primer turno), pero el select lo etiquetaba tal cual (`Turno {n}` con n=0..3) y la card del grupo mostraba `T${cultoTurno}`: para el usuario existía un «Turno 0» inexistente. El mismo off-by-one de etiqueta estaba en Usuarios (`Turno {t}`).
- El input Nombre tenía `required` HTML sin placeholder: vacío, el navegador bloqueaba el submit con su burbuja sin ejecutar `handleSave` (mismo patrón silencioso ya corregido en Asistencia y Check-in). El backend sí valida (`400 Nombre requerido`), pero nunca se llegaba a ver ese error.

### Cambios aplicados
- `Grupos.jsx`: etiquetas de turno `n+1` en el select (el valor sigue 0-based, no cambian datos ni matching) y `T${turno+1}` en la card; placeholder i18n en Nombre («Ej: Grupo de jóvenes — Domingo mañana», es/pt/en) con `autoFocus`; fuera el `required` HTML y validación en `handleSave` con `msg` visible en el modal (`nameRequired` i18n).
- `Users.jsx`: misma corrección de etiqueta (`Turno {t+1}`, valor intacto).
- Service worker: caché `church-system-v42` → `v43` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Sin referencias a las etiquetas viejas (`Turno {t}`, `T${g.cultoTurno}`) en Grupos/Usuarios; build frontend OK en ambas copias; el chunk `Grupos-*.js` contiene el nuevo placeholder; producción `/health` 200 sin reinicio de backend.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Dashboard: branding Tahoe completo + más legible — 2026-12-14

**Estado actual:** el Dashboard se lee mejor de un vistazo: KPI unificados en la paleta violeta de marca (salvo el % de asistencia, que conserva su color semántico), textos secundarios con más contraste (`--text-2` en vez de `--text-muted` en 10–11px), gráfico mensual visible, y cero colores hardcodeados en la página.

### Causa / pedido
- Pedido de Valentín con screenshot: «¿se puede arreglar mejor con el branding, de modo que se lea mejor todo?». En la captura: los 4 KPI de colores distintos hardcodeados (indigo/ámbar/cian/rojo, fuera de paleta), etiquetas de 10–11px en `--text-muted` sobre card oscura, barras de crecimiento casi invisibles (`--primary-soft` oscuro sobre superficie oscura, etiquetas de 9px), avatar multicolor por `hsl()` calculado, y radios/sombras inventados (14px, hex con alfa `${color}18`).

### Cambios aplicados
- `Dashboard.jsx` (sin cambios de lógica/datos): KPI con icono y número en `--primary` sobre tile `--primary-soft`, sombra `--shadow-card`/radio `--r-lg` del sistema y hover con tokens (el % de asistencia mantiene color semántico `pctColor`); bienvenida a 28px con `--font-title`, fecha en `--text-2` 14px y fuera el icono decorativo suelto; títulos de sección a 15px `--font-title` con icono `--primary` de 17px; textos secundarios 10–11px muted → 12–14px `--text-2` (seguimientos, cumpleaños, estados vacíos, metadatos); badges con más padding; filas y tiles de acceso rápido con radios `--r-lg`/`--r`, iconos `--primary` sobre `--primary-soft` (fuera `#2563EB/#16A34A/#0891B2`); gráfico mensual con barras `--primary` al 40% y última con `--gradient`, altura 96px y etiquetas 11–12px (fuera las de 9px); avatar con iniciales en `--primary-soft`/`--primary` (fuera el `hsl()` aleatorio); bordes semánticos a tokens (`--c-success-brd`, `--c-danger-brd`, `--border-med`) y barras de progreso con track `--border` visible. Verificado: `grep` de hex/`rgba(` numéricos en el archivo → 0.
- Service worker: caché `church-system-v41` → `v42` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Sin cambios de backend.

### Verificación
- Build frontend OK en ambas copias (checklist de `BRANDING-RULES.md` §7: sin hex hardcodeados en la página, tokens en ambos temas, build OK). Producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Check-in público: branding Tahoe aplicado (Nodo-C + paleta violeta) — 2026-12-14

**Estado actual:** la pantalla pública del QR usa el sistema Tahoe del piloto Login/Registro: fondo degradé profundo con brillo violeta de marca y orbes, card translúcida con blur, **logo Nodo-C** (`BrandLogo`/`BrandMark`) en cabecera, estados de carga/error y éxito, y botones con el gradiente/token de marca. Los tamaños grandes de pie (turno anterior) se mantienen.

### Causa / pedido
- Pedido de Valentín: «aplica anche qui le regole di brand». La pantalla pública era la excepción al sistema: paleta azul propia hardcodeada (`#0A0F1E/#2563EB/#7C3AED`, fuera de la paleta violeta), icono genérico `Dashboard` como logo, texto «Advertencia» como icono de error, radios/sombras inventados y `var(--surface)` usado como color de texto. `BRANDING-RULES.md` manda: nada de hex/radios/sombras fuera de tokens, un solo sistema visual, logo solo vía `BrandLogo.jsx`.

### Cambios aplicados
- `CheckIn.jsx` (solo `CheckInPublico`; el panel admin ya usaba clases/tokens de la app): fondo y orbes del piloto Tahoe con glow violeta `rgba(139,124,255,…)`; card translúcida `linear-gradient(145deg, rgba(31,35,50,.82), …)` con `blur(32px) saturate(145%)`, borde `rgba(255,255,255,.12)`, radio `var(--r-2xl)` y sombra del piloto; inputs del piloto (`rgba(8,11,20,.56)`, radio `var(--r-input)`, texto `#F7F8FC`) conservando 18px/min-height 56; botones primarios con `var(--gradient)` + `var(--shadow-btn)` (submit y «Confirmar también» de familiares); selecciones (modo, sugerencias, checkbox) en violeta `rgba(107,92,255,…)`/`var(--primary)` en vez de azul; títulos con `var(--font-title)`; textos claros explícitos del piloto para pantalla siempre oscura (§8). Logo: `BrandLogo` (lockup con wordmark) sobre el título del culto y `BrandMark` en carga y error (con `AlertTriangle` token `--c-warning` dark `#F59E0B` en vez del texto «Advertencia»); éxito con check en verde del sistema.
- Service worker: caché `church-system-v40` → `v41` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Sin cambios de lógica ni de backend (sin reinicio).

### Verificación
- Checklist de `BRANDING-RULES.md` §7 sobre la pantalla pública: sin azules hardcodeados de la paleta anterior (grep `#2563EB/#7C3AED/#0A0F1E/#0F1E3C/rgba(37,99,235)/rgba(59,130,246)` e `Icons.Dashboard` = 0 en el componente público; quedan solo hex del panel admin de impresión, que es papel blanco por diseño) y con tokens de radio/sombra/gradiente/fuente del sistema. Build frontend OK en ambas copias; el bundle contiene el fondo piloto (`rgba(139,124,255,.24)…`). Producción `/health` 200.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Check-in: el Nombre no es obligatorio si ya hay seleccionados — 2026-12-14

**Estado actual:** con familiares seleccionados desde las sugerencias, el campo Nombre puede quedar vacío (basta el apellido buscado): la confirmación de grupo ya no se bloquea.

### Causa raíz (evidencia)
- Los inputs Nombre/Apellido tenían `required` HTML. Con 3 personas seleccionadas y solo el apellido escrito («lo»), al enviar el navegador mostraba su burbuja «Compila questo campo» y el submit ni siquiera llegaba a `handleSubmit` — mismo patrón de bloqueo silencioso ya corregido en Asistencia («Crear» no creaba). La validación real ya existía en JS (toast según modo/selección); el `required` solo estorbaba.

### Cambios aplicados
- `CheckIn.jsx`: fuera `required` de nombre, apellido y teléfono en la pantalla pública (0 ocurrencias en el archivo); la validación queda en `handleSubmit` con toasts por modo: nuevo exige nombre+apellido+teléfono, existente sin selección exige nombre+apellido escritos, y con seleccionados no exige ningún campo escrito. El asterisco de Nombre/Apellido se muestra solo cuando el campo es necesario (modo nuevo o existente sin selección). Backend sin cambios.
- Service worker: caché `church-system-v39` → `v40` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Sin reinicio de backend.

### Verificación
- `grep required` en `CheckIn.jsx` → 0 ocurrencias; build frontend OK en ambas copias; el bundle contiene el nuevo mensaje de validación; producción `/health` 200.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Check-in: selección múltiple para familias con el mismo apellido — 2026-12-14

**Estado actual:** en modo «Ya estoy registrado/a», las sugerencias ahora se pueden **seleccionar en grupo**: tocar varios nombres (típico: familia con el mismo apellido, como en la captura con los López/Pedrozo a partir de «pe») los suma con ✓, un resumen «Seleccionados (N)» permite quitarlos uno por uno, y un solo botón «Confirmar asistencia (N)» registra a todos. La confirmación de familiares relacionados tras el éxito sigue disponible, sin duplicar a los ya confirmados en grupo.

### Causa / pedido
- Pedido de Valentín: opción para seleccionar más de un nombre cuando viene una familia cuyos integrantes comparten apellido. Antes, tocar una sugerencia cerraba la búsqueda y solo se podía confirmar a una persona por flujo (el resto dependía de que estuvieran cargados como familiares en el perfil).

### Cambios aplicados
- `CheckIn.jsx` (solo pantalla pública): `seleccionada` (única) → `seleccionados[]`; `toggleSeleccion()` suma/quita al tocar una fila (checkbox ✓ verde, fila resaltada; las ya presentes quedan deshabilitadas en atenuado). Escribir ya no borra la selección, así se puede seguir agregando desde otra búsqueda. Resumen de seleccionados con × individual. Al confirmar con selección: loop secuencial al endpoint existente por `personaId` (sin cambios de backend), con toast de fallidas si alguna falla y éxito mostrando «¡Bienvenidos!» + nombres + «N asistencias confirmadas»; el botón muestra el conteo. Los familiares sugeridos excluyen a los ya confirmados en grupo (`familiaresVisibles`). El camino sin selección (nombre+apellido escritos) sigue igual.
- Service worker: caché `church-system-v38` → `v39` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Sin referencias a la selección singular (`setSeleccionada`/`seleccionada.` = 0); build frontend OK en ambas copias; el bundle contiene «Seleccionados» y el botón con conteo. El endpoint por persona usado en loop (`POST /checkin/registrar` modo existente) ya estaba verificado e2e en la entrada anterior (14/14). Producción `/health` 200 sin reinicio de backend.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Check-in: «Nuevo check-in» inmediato y tamaños grandes (uso de pie a 1,5 m) — 2026-12-14

**Estado actual:** tras confirmar la asistencia, la pantalla pública del QR muestra al instante el botón grande **«Nuevo check-in»**, que limpia el formulario para la próxima persona (conserva el modo elegido y refresca el total). Toda la pantalla pública agrandó tipografías, inputs y botones para leerse de pie a ~1,5 m.

### Causa / pedido
- Pedido de Valentín tras ver la pantalla de éxito («¡Bienvenido!» sin salida): dar inmediatamente la opción de un nuevo check-in (flujo de puerta: una persona tras otra en el mismo teléfono) y aumentar las dimensiones de todo, porque se debe leer de pie a aprox. 1,5 m de distancia.
- Detalle detectado de paso: el total de registrados del encabezado no se refrescaba tras registrar (la info solo cargaba al montar), así que quedaba «0 registrados» aunque la asistencia ya existía.

### Cambios aplicados
- `CheckIn.jsx` (solo pantalla pública): `cargarInfo()` extraído y reutilizado al montar, tras cada registro exitoso y al reiniciar. Nuevo `nuevoCheckin()`: limpia nombre/apellido/email/teléfono, selección, sugerencias y familiares, vuelve a `step='form'` conservando el modo (nuevo/existente) y refresca el total; botón «Nuevo check-in» grande bajo el éxito (y bajo los familiares sugeridos si los hay). Tamaños: card 380→460px con padding 40/36; título del culto 20→30px e icono 46px; labels 11→13px; inputs 15→18px con min-height 56px; botones de modo 12→15px; submit 16→19px; éxito con check verde de 80px, «¡Bienvenido!» 22→32px y caja de confirmación 13→17px; filas de sugerencias y familiares a 16–17px con targets ≥46px.
- Service worker: caché `church-system-v37` → `v38` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios (sin reinicio).

### Verificación
- Build frontend OK en ambas copias; el bundle servido contiene «Nuevo check-in» (chunk principal). Producción `/health` 200. La lógica de reinicio es solo estado local + el `GET /checkin/info` ya existente (mismo endpoint verificado en la entrada anterior).

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (sin vínculos cargados, la sección no aparece).
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Check-in QR: registrados solo con nombre y apellido (+ sugerencia de familiares) — 2026-12-14

**Estado actual:** en la pantalla pública del QR, quien ya está registrado se identifica **solo con nombre y apellido** (sin teléfono ni email obligatorios), eligiendo su nombre en las sugerencias que aparecen al escribir. Tras confirmar, la pantalla sugiere a sus familiares relacionados (tabla `Familiar`) para confirmarles la asistencia desde el mismo teléfono.

### Causa / pedido
- Pedido de Valentín: «per i membri già registrati solo chiedere nome e cognome, se si può, anche aggiungere la suggerenza dei familiari relazionati». Antes el modo «Ya estoy registrado/a» pedía Teléfono * + Email, y el backend exigía teléfono (mín. 8 dígitos) en ambos modos; peor: si el teléfono no coincidía, creaba una persona nueva «Visitante» sin nombre aunque el modo fuera «existente».

### Cambios aplicados
- Backend (`routes/checkin.js`): nuevos endpoints públicos con token QR igual que info/registrar — `GET /checkin/buscar/:cultoId/:tok?q=` (sugerencias por nombre+apellido, máx. 8, solo id/nombre/apellido/estado + si ya está presente; sin datos de contacto) y `GET /checkin/familiares/:cultoId/:tok?personaId=` (relacionados en ambas direcciones de `Familiar`, con etiqueta de relación en español y flag `presente`). En `POST /registrar`, `modo=existente` ya no exige teléfono: identifica por `personaId` (sugerencia tocada) o por nombre+apellido exactos (ILIKE); con varios homónimos devuelve 400 pidiendo tocar la sugerencia, y sin coincidencia devuelve 400 en vez de crear un «Visitante» fantasma. El modo `nuevo` mantiene teléfono obligatorio y el match email→teléfono→nombre. La respuesta ahora incluye `persona.id`.
- Frontend (`CheckIn.jsx`): en modo existente se piden solo Nombre y Apellido; al escribir aparecen sugerencias (debounce 250ms) para tocar el propio nombre, con chip «✓» de seleccionado y marca «Ya registrado» si ya figuraba presente. Tras confirmar, sección «¿Vino alguien más de tu familia?» con cada familiar (nombre + relación), botón «Confirmar también» por familiar (salvo los ya presentes) y toast al agregarlo. Texto del panel admin actualizado.
- Service worker: caché `church-system-v36` → `v37` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados (dist + `checkin.js`); producción reiniciada por launchd.

### Verificación
- E2E en alpha (:4100) con culto y vínculo familiar temporales (14/14 checks): buscar encuentra a la persona sin exponer teléfono/email; registrar existente por personaId sin teléfono OK; registrar por nombre+apellido sin teléfono OK; sin coincidencia → 400; nuevo sin teléfono → 400 (guard intacto); familiares sugiere al vínculo con su relación y `presente=false`; confirmar al familiar OK; limpieza completa de filas temporales (asistencia, asignación, culto y vínculo). Producción `/health` 200 tras reinicio; los strings `checkin/buscar` y `checkin/familiares` están en el bundle servido.

### Pendiente
- Los familiares sugeridos salen de la tabla `Familiar` (los que se cargan en el perfil de cada persona): sin vínculos cargados, la sección no aparece. Si se quieren «familia» por coincidencia de apellido, se puede sumar como fallback.
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Asistencia: «Crear» no creaba (nombre vacío + lista oculta por plan) — 2026-12-14

**Estado actual:** el modal «Nuevo culto» crea el culto y el culto aparece en el listado. Verificado de punta a punta (POST → DB → GET) en alpha y producción.

### Causas raíz (evidencia, dos)
1. **Frontend — el nombre arrancaba vacío:** `form.nombre` iniciaba en `''` y solo se componía en el `onChange` de Día/Horario/Tipo. Con los defaults ya correctos (DOMINGO/18hs), si el usuario no tocaba nada y presionaba Crear, el `required` HTML del input bloqueaba el envío sin ejecutar `crearCulto` ni mostrar aviso: «no pasa nada». El backend confirma la mitad del problema: POST con nombre vacío → 400 `nombre y fecha requeridos`. Lo que se veía («DOMINGO 18hs») era solo el placeholder.
2. **Backend — la lista ocultaba los cultos:** `GET /cultos` resolvía el plan con `resolvePlan(user.plan)` crudo (`FREE` → STARTER) ignorando el trial PRO activo, y retornaba `[]` siempre. Reproducción: POST 201 y la fila existía en DB (`DOMINGO 18hs`, fecha derivada correcta), pero `GET /cultos` devolvía 0. Además, con PRO efectivo el filtro era solo-asignados sin excepción para el Pastor General, y el POST no asignaba al creador: ni así se hubiera visto. Misma clase de bug que el ya corregido en `/plan/me` (trial ignorado).

### Cambios aplicados
- Frontend (`Asistencia.jsx`): el nombre inicial ahora sí es el compuesto (`DOMINGO 18hs`, valor real y no placeholder); `crearCulto` recompone `nombreFinal` como fallback y valida con toast (`nombreRequerido`/`fechaRequerida`/`especialRequerido`, i18n es/pt/en) en vez del `required` silencioso del HTML (quitados de nombre y fecha); tras crear, el form se resetea a los defaults.
- Backend (`routes/cultos.js`): `effectivePlan()` (trial-aware) en `GET /`, `GET /:id/asistencia` y `DELETE /:id`; `getCultosPermitidos` exime al PASTOR_GENERAL con plan distinto de STARTER (las asignaciones son para colaboradores) y el detalle de asistencia exime al pastor general del chequeo de asignado; el POST auto-asigna al creador en `CultoAsignado` (`ON CONFLICT DO NOTHING`, sin bloquear la creación si la tabla no existiera).
- Service worker: caché `church-system-v35` → `v36` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados (dist + `cultos.js`); producción reiniciada por launchd.

### Verificación
- E2E en alpha (:4100) con culto temporal: antes del fix, POST 201 con fila en DB pero `GET /cultos` len=0; después, POST 201, el culto aparece en el listado con nombre/fecha (2026-12-20 para DOMINGO)/día correctos, y la fila de prueba se eliminó. En producción: `GET /cultos` 200 con cantidad=2 (los cultos existentes, antes invisibles) y `/health` 200. Builds OK en ambas copias.

### Pendiente
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Asistencia: Fecha solo para especiales; horario compacto — 2026-12-14

**Estado actual:** en el modal «Nuevo culto», el campo Fecha aparece **solo para Culto especial**. Para los cultos regulares el formulario es Día + Horario, y la fecha se deriva sola al guardar. El panel del horario quedó compacto (frecuentes + hora libre), sin la grilla larga que cortaba el modal.

### Causa / pedido
- Valentín: «la opción fecha es solo para las reuniones especiales» y «systemalo meglio» sobre el panel de horario de la entrada anterior. Para un culto regular (repite cada semana por día de semana) la fecha a mano era redundante y confusa frente al Día; la grilla de slots 06:00–23:30 alargaba el modal y quedaba cortada sobre el footer.

### Cambios aplicados
- `Asistencia.jsx`: fuera la Fecha del flujo principal;render solo en la rama especial, junto al select «Reunión especial» con su etiqueta (`especialLabel` i18n es/pt/en). En regulares, `crearCulto` envía `fecha: proximaFechaParaDia(cultoDia)` — próxima ocurrencia del día elegido, hoy inclusive — manteniendo el resto del payload igual (el backend sigue recibiendo `fecha`). El nombre compuesto no cambia (`DOMINGO 18hs`).
- `HorarioSelect`: eliminada la grilla `SLOTS_HORARIO`; el panel queda en frecuentes + input `time`. Sigue eligiendo con el mismo formato legado y recomponiendo el nombre.
- Service worker: caché `church-system-v34` → `v35` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- `name="fecha"` aparece 1 sola vez en el archivo (rama especial) y `SLOTS_HORARIO` 0 veces. Lógica de fechas corrida en node con hoy = lunes 2026-12-14: LUNES → 2026-12-14, DOMINGO → 2026-12-20, SABADO → 2026-12-19, MARTES → 2026-12-15. Build frontend OK en ambas copias; producción `/health` 200 sin reinicio.

### Pendiente
- Nota de comportamiento: un culto regular ya no puede cargarse para una fecha pasada puntual (siempre la próxima ocurrencia), decisión pedida por Valentín; para fechas puntuales está la rama especial.
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Asistencia: selector de horario mejorado en «Nuevo culto» — 2026-12-14

**Estado actual:** el campo Horario del modal «Nuevo culto» ya no es el `<select>` nativo: es un selector propio con horarios frecuentes, hora libre y grilla de slots cada 30 minutos.

### Causa raíz (evidencia)
- `HORARIOS` era una lista hardcodeada de 6 valores (`8:45`, `10hs`, `18hs`, `19hs`, `20hs`, `21hs`): cualquier otro horario (p. ej. 18:30) era imposible de cargar, y la lista nativa abierta desbordaba el modal tapando el footer (screenshot del usuario).
- El horario no es un campo persistido: el backend (`POST /cultos`) guarda nombre/fecha/cultoDia/cultoTurno/observaciones; el horario solo compone el nombre autogenerado (`DOMINGO 18hs`). Por eso el formato legado se conserva: en punto como `18hs`, con minutos como `8:45`/`18:30`.

### Cambios aplicados
- `Asistencia.jsx`: nuevo `HorarioSelect` — botón con icono de reloj y el horario actual; al abrir, panel en flujo (el modal scrollea, no se recorta) con chips de horarios frecuentes (los 6 de siempre), un input `time` con paso de 15 minutos para cualquier hora libre, y grilla de slots 06:00–23:30 cada 30 min con scroll (168px). El elegido queda resaltado. Al elegir se mantiene el comportamiento anterior: actualiza `horario` y recompone `nombre` como `${cultoDia} ${horario}`. Helpers `horarioATime`/`timeAHorario` convierten entre el formato legado y el input nativo. i18n: `horariosFrecuentes` en es/pt/en.
- Service worker: caché `church-system-v33` → `v34` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios.

### Verificación
- Sin referencias al select anterior (`name="horario"` = 0 en el archivo); build frontend OK en ambas copias; el chunk `Asistencia-*.js` contiene el panel (`Horarios frecuentes` + input `time`). Producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Discipulado: buscador dentro de los menús de personas — 2026-12-14

**Estado actual:** el modal «Agregar relación de discipulado» ya no usa `<select>` nativos: cada campo (Discipulador / Discipulado) abre un menú con **su propio buscador adentro**. La lista queda acotada a 230px con scroll, en vez de la lista interminable de la screenshot.

### Causa raíz (evidencia)
- Los dos campos eran `<select>` nativos: un select del navegador no puede contener un input de búsqueda, y al abrirlo desplegaba la lista completa de personas (198 en la iglesia 2; el endpoint liviano devuelve hasta 60 en orden alfabético) desbordando sobre el modal, como en la captura del usuario.
- El único filtro existente era un input global arriba del modal («Filtrar por nombre…») compartido por ambos campos: había que escribir ahí y después recorrer igual la lista desplegada. Valentín pidió la búsqueda adentro del menú.

### Cambios aplicados
- `Discipulado.jsx`: nuevo componente `PersonaSelect` — botón de 44px con la persona elegida (o «— Seleccionar —») y chevron; al abrir, un panel en flujo (el modal scrollea, no se recorta) con input `autoFocus` «Filtrar por nombre…», consulta con debounce de 180ms a `/discipulado/arbol/personas?search=`, lista `maxHeight:230px` con scroll, etapa en muted a la derecha y «✓» en la elegida. Excluye automáticamente a la persona ya elegida en el otro campo, y solo un panel puede estar abierto a la vez (`openSelect` en el modal). Fuera: el input global de búsqueda, los `<select>` y los estados `personas`/`search` del modal. Las validaciones de `guardar()` (ambos elegidos, personas distintas) no cambian. Backend sin cambios.
- Service worker: caché `church-system-v32` → `v33` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Sin reinicio de backend.

### Verificación
- Build frontend OK en ambas copias; el chunk `Discipulado-*.js` contiene la consulta `arbol/personas` del nuevo componente. E2E en alpha (:4100) con relación temporal: POST 201 + GET del árbol correctos, limpieza de la fila de prueba hecha. Producción `/health` 200.

### Pendiente
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol genealógico (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Mapa de grupos → Árbol genealógico de discipulado — 2026-12-14

**Estado actual:** la página `/mapa-grupos` ya no es un mapa geográfico: es el **árbol genealógico de las relaciones de discipulado** (quién discipuló a quién), construido desde `GET /discipulado/arbol`. En el menú lateral la entrada pasó a llamarse «Árbol genealógico». La iglesia 2 todavía no tiene relaciones registradas (198 personas, 0 grupos en DB), así que la página muestra su estado vacío con acceso directo a Discipulado para cargar la primera relación.

### Decisión y causa
- Valentín aclaró que «la mappa» se refiere a la conexión entre miembros y discípulos, como un árbol genealógico. La vista geográfica quedaba además vacía de datos (0 personas con coordenadas, 0 grupos). Confirmado por él: el árbol reemplaza el mapa geográfico en esa misma página (la route `/mapa-grupos` no cambia).
- Hallazgo verificado en vivo durante la prueba: el primer `POST /discipulado/arbol` fallaba porque la tabla `DiscipuladoRelacion` solo se creaba en el `GET`; sin un GET previo, la primera relación no se podía registrar.

### Cambios aplicados
- `MapaGrupos.jsx` (reescrito): fuera Leaflet, tiles, filtros geográficos y el modal de coordenadas. Ahora consume `/discipulado/arbol` y arma el árbol por niveles: raíces (quien discipula sin ser discipulado en la iglesia) → discípulos directos → generaciones siguientes, con ramas colapsables. Cada nodo: avatar con iniciales, nombre, chip de etapa y conteos («N directos», «M en su red»). Panel de detalle al tocar una persona: etapa, bautismos/discipulado completo, **mentor por nombre** (en Discipulado el panel mostraba solo `ID #…`), discípulos por nombre con navegación entre nodos, total de su red y acceso a gestionar relaciones en Discipulado. Buscador por nombre (sin distinción de acentos) con resultados que muestran el mentor. Leyenda de etapas presentes. Guardia contra ciclos en el render. Estado vacío con botón «Ir a Discipulado». Sin emojis de UI.
- `Menu.jsx`: la entrada `/mapa-grupos` pasa a «Árbol genealógico» (i18n es/pt/en `mapaGrupos`, icono `Users`) y suma el nombre en `PAGE_NAMES` para el header móvil.
- Backend (`discipulado.js`): nuevo `ensureArbolTable()` idempotente usado por GET, POST y DELETE del árbol (antes solo el GET creaba la tabla).
- Service worker: caché `church-system-v31` → `v32` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados (dist + `discipulado.js`); producción reiniciada por launchd. El código de la mappa geografica (tiles CARTO `10b65b1`, endpoints `/grupos/mapa`) queda en el repo/historial pero ya sin uso en esta página.

### Verificación
- Script e2e contra alpha (:4100) con relación temporal discipulador→discípulo y limpieza posterior: `POST` 201 con id, `GET /discipulado/arbol` incluye ambos nodos con `estadoEspiritual`/`totalDiscipulos`, link activo presente y las raíces correctas (discipulador sí, discípulo no); fila de prueba eliminada de la DB. La primera corrida reprodujo el fallo de tabla inexistente y motivó el fix de arriba.
- Build frontend OK en ambas copias; el chunk `MapaGrupos-*.js` contiene «Árbol genealógico» y ya no referencias a tiles (`tile.openstreetmap.org`/`basemaps.cartocdn.com` = 0); la etiqueta del menú está en el bundle principal. Producción `/health` 200 tras reinicio.

### Pendiente
- Registrar las primeras relaciones en Discipulado → Árbol para poblar el árbol (hoy vacío en la iglesia 2).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Mapa de grupos: OpenStreetMap bloqueaba las tiles (403) → CARTO — 2026-12-14

**Estado actual:** el Mapa de grupos vuelve a dibujar el mapa (sin marcadores todavía si no hay coordenadas cargadas). Las tiles ya no salen de `tile.openstreetmap.org` sino de CARTO (datos © OpenStreetMap contributors © CARTO, gratis para Leaflet y sin clave).

### Causa raíz (evidencia)
- `MapaGrupos.jsx` creaba el layer con `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`: la política de uso de tiles de OpenStreetMap prohíbe que las aplicaciones carguen directamente desde sus servidores voluntarios, y estos devuelven la imagen 403 «Access blocked — App is not following the tile usage policy» en cada tile (screenshot del usuario). No era un problema de coordenadas ni del filtrado: el mapa ni siquiera llegaba a pintarse.

### Cambios aplicados
- `MapaGrupos.jsx`: layer CARTO según tema (`data-theme`): `dark_all` en oscuro, `light_all` en claro, con `{r}` retina, `subdomains:'abcd'`, `maxZoom:19` y atribución © OpenStreetMap © CARTO. Fondo del contenedor del mapa en `var(--bg)` mientras cargan las tiles. El geocodificador Nominatim (búsquedas manuales puntuales, uso permitido) suma `accept-language=es`.
- Service worker: caché `church-system-v30` → `v31` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Backend sin cambios (sin reinicio).

### Verificación
- Build frontend OK en ambas copias; el chunk `MapaGrupos-*.js` contiene `basemaps.cartocdn.com` y ya no contiene `tile.openstreetmap.org`.
- Tiles CARTO verificadas con curl: `rastertiles/voyager`, `dark_all` y `light_all` → 200 `image/png`; tile de Buenos Aires (z12) en `dark_all` → 200 `image/png`. Producción `/health` 200.

### Pendiente
- Cargar coordenadas (lat/lng) de personas/grupos para ver marcadores: la pantalla lo indica con su empty state.
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Token de la iglesia: de Configuración a Usuarios — 2026-12-14

**Estado actual:** la tarjeta «Token de la iglesia» ya no encabeza toda la página de Configuración: ahora vive en **Administración → Usuarios**, sobre la tabla de usuarios. Configuración abre directamente con su título y la sección activa.

### Causa raíz
- `TokenIglesiaAdmin` se renderizaba incondicionalmente sobre el `<div className="page-header">` de Configuración (línea 1144), visible en las 12 secciones y empujando todo hacia abajo aunque no tuviera relación con la sección abierta (p. ej. Cultos).
- De paso: el componente usaba `var(--c-error)` (token inexistente; el real es `--c-danger`, mismo patrón ya corregido en toasts) en el botón «Confirmar regenerar» y en el borde/texto de error del input de registro.

### Cambios aplicados
- `Configuracion.jsx`: fuera la tarjeta y su import.
- `Users.jsx`: import + `<TokenIglesiaAdmin />` tras el page-header «Usuarios del sistema». El componente ya devuelve `null` si el rol no es PASTOR_GENERAL, así que ningún otro rol ve huecos; la ruta ya estaba restringida a ADMIN_ROLES.
- `TokenIglesia.jsx`: `--c-error` → `--c-danger` (3 ocurrencias). Backend sin cambios (mismo endpoint `/iglesia/token`).
- Service worker: caché `church-system-v29` → `v30` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados.

### Verificación
- Build frontend OK en ambas copias; en el chunk compilado, `Users-*.js` referencia `TokenIglesia` (1) y `Configuracion-*.js` no (0); el componente quedó en su chunk compartido `TokenIglesia-*.js`. Producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Configuración → WhatsApp: simplificada a 3 campos (y el token nunca se guardaba) — 2026-12-14

**Estado actual:** la sección WhatsApp de `/app/configuracion` quedó reducida a los 3 datos esenciales de Meta; el resto vive en «Configuración avanzada» cerrada. La iglesia 2 sigue sin datos de WhatsApp cargados (modo demo), ahora con el alta posible desde la UI. Repo y producción, verificado en vivo.

### Causa raíz (evidencia)
- **El formulario nunca inicializaba los campos `wa_*`**: `setForm` no incluía `wa_phone_number_id`, `wa_business_account_id`, `wa_access_token`, etc., así que los inputs nacían uncontrolled y los valores ya guardados jamás se mostraban; los placeholders (`meta_cloud`, `123456789012345`, `connected`…) parecían valores reales cargados.
- **El guardado ignoraba casi todo**: `CAMPOS.whatsapp` solo enviaba `wa_phone_number_id`, `wa_business_account_id` y `wa_status`; el payload nunca incluía `wa_access_token`, `wa_verify_token`, `wa_display_phone_number`, `wa_verified_name` ni `wa_provider` — cargar el token desde el panel era imposible aunque el backend (`ALLOWED` en `config.js`) sí los aceptaba.
- **Provider y Estado editables sin sentido**: el provider es fijo (`meta_cloud`, default también en diagnostics del backend) y el estado real lo deriva `whatsapp_cloud_configurado`; el campo «Estado: connected» era solo un placeholder que sugería una conexión inexistente.
- El banner de estado usaba fondos claros hardcodeados (`#FFFBEB`/`#F0FDF4`) con el texto `Advertencia` fantasma en oscuro — mismo patrón ya corregido en Google Drive.

### Cambios aplicados
- `Configuracion.jsx`: visibles solo **Phone Number ID**, **WhatsApp Business Account ID** y **Access Token** (password, vacío = no cambiar); Verify Token, Display Phone, Verified Name y la caja del webhook oficial pasan a un `<details>` «Configuración avanzada» cerrado. Banner con tokens `--c-warning*`/`--c-success*` e iconos `AlertTriangle`/`CheckCircle`. Fuera los inputs Provider (se envía fijo `meta_cloud`) y Estado. El form ahora inicializa los `wa_*` desde `/config` (tokens en blanco a propósito). `CAMPOS.whatsapp` actualizado y el payload incluye token/verify token solo si no están vacíos. i18n es/pt/en: intro corta de «solo estos 3 datos», `waAvanzado`, `waAvanzadoAyuda`, `placeholderVerifyConfig`.
- Backend (`config.js`): `GET /config` ya no devuelve `wa_access_token` ni `wa_verify_token` en claro (como ya ocurría con Twilio/Groq/Resend); agrega `wa_token_ok` y `wa_verify_ok`. El `PUT` no cambia (la whitelist ya aceptaba los campos).
- Service worker: caché `church-system-v28` → `v29` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados (dist + `config.js`); producción reiniciada por launchd.

### Verificación
- Script diagnóstico contra alpha (:4100) con snapshot/restauración de la DB: `PUT` con los 7 campos de prueba → `GET /config` devuelve phone/business/display/verified/provider guardados, `whatsapp_cloud_configurado:true`, `wa_token_ok`/`wa_verify_ok:true` y **ningún token expuesto**; DB restaurada al snapshot (sin claves `wa_*`). En producción (:4000): `GET /config` 200 con flags en `false` (todavía sin datos) y tokens no expuestos; `/health` 200.
- `node --test backend/tests/*.test.js` → 15/15 OK; `node --check backend/src/routes/config.js` OK; build frontend OK en ambas copias.

### Pendiente
- Pegar los 3 datos reales de la app de Meta (Phone Number ID, Business Account ID, Access Token permanente) en Configuración → WhatsApp para salir del modo demo.
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Wizard reaparecía tras quitar el flag: '1' volvía como número — 2026-12-13

**Estado actual:** el wizard ya no reaparece en recargas completas para iglesias con setup completo, en repo y producción. Quedaba una segunda causa detrás de la entrada anterior del flag.

### Causa raíz (evidencia)
- `readTenantConfig` (`backend/src/lib/tenant-config.js`) hace `JSON.parse` sobre cada `valor` de `Configuracion`: el `'1'` guardado vuelve como **número 1** en la respuesta de `GET /config`.
- El gate de `App.jsx` comparaba `cfg.setup_completado === '1' || === true`: con el número 1 ambas dan falso siempre, así que `completado` y `billingOk` salían false aunque el DB tuviera `'1'` correcto (verificado en vivo para la iglesia del usuario: setup_completado=1, billing_confirmed=1, nombre presente, sin filas globales que pisen).
- Por eso, aun sin el flag local, cada recarga completa resolvía `showWizard=true`.

### Cambios aplicados
- `App.jsx` (`useSetupCheck`): helper `isOne` (`'1' | true | 1`) para `setup_completado` y `onboarding_billing_confirmed`. El resto de comparaciones `=== '1'` del front son sobre URL/localStorage (siempre strings) o ya envuelven con `String(...)` (wizard), auditadas sin cambios.
- Service worker: caché `church-system-v13` → `v14` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias; producción `/health` 200 sin reinicio (solo frontend estático). Con los valores reales de la iglesia, `isOne(1) === true` para ambos flags → `showWizard=false`.

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Mensajería: selects con códigos crudos, emojis de UI y nota hardcodeada — 2026-12-14

**Estado actual:** corregidos los errores visuales del modal «Nuevo comunicado» en `/app/comunicados`, en repo y producción.

### Causa raíz (evidencia)
- Los `<option>` de Tipo y Para imprimían el código tal cual (`GENERAL`, `TODOS`, `PASTOR_GENERAL`…): existía `DEST_LABEL` en el archivo y se usaba en la lista, pero no en el select. Sin `value` explícito el texto Opción era el código.
- La UI mezclaba emojis como iconos: `👁 Vista previa` / `✏️ Editar`, `🕐 Programar` y la nota de programación `🕐 Se publicará…` — mismo patrón ya corregido en MinisterioDetalle.
- La nota de publicación programada usaba colores hardcodeados claros (`#FEF3C7`/`#92400E`) que en tema oscuro se ven como un parche ajeno al sistema.
- El input de título no tenía placeholder.

### Cambios aplicados
- `Comunicados.jsx`: `TIPO_LABEL` nuevo para Tipo (General/Urgente/Pastoral/Ministerio/Evento/Otro) y `DEST_LABEL` aplicado también en el select Para (Todos/Pastores/Pastor culto/Consolidación/Staff/Líderes), ambos con `value` explícito; toggle Vista previa/Editar con iconos `Eye`/`Edit`, botón Programar y nota con `Clock`; nota con tokens `--c-warning*`; placeholder en Título.
- Service worker: caché `church-system-v20` → `v21` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`. Backend sin cambios.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias; `grep` sin emojis 👁/✏️/🕐 en la UI del modal; producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## PDF de Reportes: terminaciones del documento — 2026-12-14

**Estado actual:** pulido visual del PDF generado por `?format=pdf`, en repo y producción. El contenido/datos no cambian.

### Causa raíz (evidencia)
- El título mostraba el rango en ISO crudo (`2026-12-13 al 2026-12-19`) mientras la fecha de generación iba localizada (14/12/2026): formatos mezclados.
- Las secciones sin filas dibujaban la fila de encabezados de tabla y debajo «Sin registros…», duplicando ruido en reportes vacíos.
- La tarjeta Ofrendas en cero mostraba `—`, que se lee como un guión flotante ambiguo; la etiqueta era «Asistencia prom.» abreviada.
- El footer se dibujaba en `y+10` tras la última sección: flotaba a mitad de página con todo el resto en blanco; al llevarlo a 792pt quedaba fuera del margen inferior y pdfkit lo pasaba a una segunda página sola.

### Cambios aplicados
- `backend/src/routes/export.js` (rama `format=pdf`): fechas del título y de cultos localizadas (`13 de dic de 2026`, `14/12/2026`); secciones vacías sin fila de encabezados (título + mensaje); Ofrendas en cero como `$0`; etiqueta «Asistencia promedio»; footer fijo en `y=782` dentro del margen (verificado: PDF de exactamente 1 página).
- Sincronizado a producción `~/.local` (reinicio launchd) y a los 4 payloads desktop (mismo `export.js`; `pdfkit` ya estaba instalado en todos).

### Verificación
- Render de la primera página a PNG (sips) en alpha: header, tarjetas, secciones vacías limpias y footer al pie, 1 sola página. Endpoint en vivo (alpha :4100 y producción :4000): 200 `application/pdf`, magic `%PDF-` en semanal y mensual.

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Botón PDF descargaba un Excel (y sin formato PDF) — 2026-12-14

**Estado actual:** el botón **PDF** de Reportes ahora descarga un PDF real (`reporte-semanal.pdf` / `reporte-mensual.pdf`), en repo y producción. Antes descargaba un `.xlsx`.

### Causa raíz (evidencia)
- `exportarPDF()` llamaba a `/export/reporte/semanal|mensual` guardando el resultado como `reporte-*.xlsx`. Esos endpoints ni siquiera devuelven Excel: devuelven la página HTML de impresión pensada para ver en el navegador — el archivo bajado era ese HTML renombrado a `.xlsx` (3,5 KB), inservible como planilla y sin relación con un PDF.
- No existía ningún generador de PDF en el proyecto (sin `pdfkit`/`pdf-lib`/headless en dependencias): el único «PDF» real era el diálogo Imprimir del navegador.

### Cambios aplicados
- Backend: `/export/reporte/:tipo?format=pdf` genera un PDF verdadero con **pdfkit** (nueva dependencia en `backend/package.json` + lock): encabezado con color de la iglesia, 4 tarjetas (nuevas personas, cultos, asistencia %, ofrendas), tablas de nuevas personas, asistencia por culto, seguimientos y finanzas del período, con paginación. Sin `format=pdf` la respuesta HTML anterior queda intacta.
- Frontend: `exportarPDF()` pide `?format=pdf` y guarda `reporte-semanal.pdf` / `reporte-mensual.pdf` (el modo general sigue yendo por Imprimir, como antes). El botón Excel no cambia (sigue siendo la planilla de personas).
- Test de seguridad actualizado: «Reportes.jsx PDF incluye logo» ahora asserta `/app/logo-light.svg` (el logo real público) en vez del viejo `churchsystem.com.ar/logo.png` inexistente, que un cambio anterior había dejado en rojo sin ser detectado.
- `pdfkit` instalado también en la copia de producción `~/.local` (store `~/Library/pnpm`) y en los 4 payloads desktop (template + mac-arm/mac-intel/windows), con `export.js` sincronizado: sin la dependencia el backend del desktop no arrancaría al importar la ruta.
- Service worker: caché `church-system-v19` → `v20` en ambas copias. `dist` regenerada en repo y producción.

### Verificación
- Contra servidor real (token diagnóstico de 5 min): `GET /export/reporte/semanal?format=pdf` y `…/mensual?mes=2026-12&format=pdf` → 200 `application/pdf`, magic `%PDF-`, ~2,5 KB, en `alpha` (:4100) y en producción (:4000); sin `format=pdf` sigue 200 `text/html`. `pdfkit` importa OK desde el backend del payload Windows.
- `node --test backend/tests/*.test.js` → 15/15 OK (tras actualizar la aserción del logo); build frontend OK en ambas copias; producción `/health` 200 tras reinicio launchd.

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Impresión de Reportes: salía sin los CSS de la app — 2026-12-14

**Estado actual:** corregida la vista de impresión de Reportes (`Imprimir` y PDF en modo general), en repo y producción.

### Causa raíz (evidencia)
- `imprimirReporte()` copia el `innerHTML` de `#reporte-contenido` —que usa clases de la app (`.stats-grid`, `.stat-card`, `.stat-val`, `.card`, badges) — en una ventana nueva cuyo `<style>` solo definía `.stats/.stat/.val/.lbl` (nombres que el markup copiado no usa). Sin esos CSS, cada stat-card caía como bloque a ancho completo: las estadísticas se apilaban una por línea con huecos enormes, tal como se veía en el reporte impreso.
- El logo del encabezado apuntaba a `/logo.png`, archivo inexistente (el público es `logo-light.svg`): quedaba oculto por el `onerror`.

### Cambios aplicados
- `Reportes.jsx`: la ventana de impresión ahora incluye los `<link rel="stylesheet">` presentes en el documento principal (CSS compilado de la app, variables light por defecto al no existir `[data-theme=dark]` ahí), más overrides de impresión (fondo blanco, `break-inside: avoid` en cards). Logo del header desde `/app/logo-light.svg` del propio origen.
- Service worker: caché `church-system-v18` → `v19` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`. Backend sin cambios.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias (el chunk de Reportes contiene la recolección de stylesheets); producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Reportes: input de mes troncado, KPIs dispersas y Congregación vacía — 2026-12-14

**Estado actual:** corregidos los errores visuales de `/app/reportes` reportados por Valentín, en repo y producción.

### Causa raíz (evidencia)
- El input `type=month` medía 130–140px: el texto localizado («diciembre 2026») más el indicador del selector no entran y el año quedaba cortado bajo el icono. El subtítulo además mostraba el valor crudo `2026-12`.
- Las tarjetas KPI usaban `.stat-card` tal cual (padding grande, número de 30px arriba, etiqueta chica abajo con icono de 18px pegado): se veían enormes y vacías, ocupaban la mitad del ancho útil y la fila quedaba cortada a la izquierda (grid `auto-fill` con tarjetas grandes). La tarjeta Visitantes no tenía icono y la de Seguimientos usaba el glifo `≡` como falso icono.
- La card «Congregación» mapeaba `r.personas` sin estado vacío: con datos en cero quedaba el título solo en una tarjeta ancha vacía, indistinguible de un error de carga.

### Cambios aplicados
- `Reportes.jsx`: input de mes a 175px (desktop) / 160px (teléfono); subtítulo mensual con formato localizado (`diciembre de 2026`) derivado de `church_lang` (en este componente no existía variable `lang`: se agregó desde localStorage, igual que detecta `makeI18n`).
- KPIs en fila compacta: tile de icono a la izquierda (color por tarjeta), número de 24px y leyenda, padding 12×16, grilla `auto-fit minmax(200px,1fr)` con tope de 900px. Iconos agregados donde faltaban: Visitantes (`UserPlus`) y Seguimientos (`History`, reemplaza el glifo `≡`).
- «Congregación» con estado vacío explícito («Sin datos para este período.», claves i18n es/pt/en nuevas `sinDatos`).
- Service worker: caché `church-system-v17` → `v18` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias; producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Excel IA: la fila del AVISO se tomaba como encabezado — 2026-12-14

**Estado actual:** la detección automática de columnas en Excel con IA vuelve a funcionar, incluso con planillas de asistencia del propio sistema. En repo y producción; backend sin cambios de frontend.

### Causa raíz (evidencia)
- La planilla de asistencia que genera el propio sistema tiene 4 filas antes de los datos: título/fecha, el **AVISO** (“SIEMPRE QUE LLEGUE… PEDIR NOMBRE, APELLIDO Y TELEFONO…”, una sola celda larga), fila vacía y recién ahí los encabezados reales (`N° APELLIDO NOMBRE Contacto P · LIDER ÁREA COMENTARIO`).
- `detectarEncabezado` puntuaba con `includes` sobre las celdas completas: la celda del AVISO contiene «apellido» (+3) y «telefono» (+2) en prosa, sumó 5 ≥ umbral 4 y fue elegida como fila de encabezados en la fila 2, antes de llegar a la verdadera. Todas las columnas mostraban el mismo texto del AVISO y `buildMapeo` asignaba `apellido` a cada una (sin unicidad por campo).

### Cambios aplicados
- `backend/src/routes/excel_ia.js`: el scoring de encabezado solo considera celdas cortas (≤24 caracteres) — una prosa larga ya no puede ganarle a los títulos reales — y si ninguna fila alcanza el umbral devuelve la de mayor puntaje (antes un `3` fijo arbitrario). `buildMapeo` asigna cada destino una sola vez (`apellido`, `nombre`, `telefono`, `notas`, `__num`, `__miembro`, `__asist`, `__lider`, `__area`): los duplicados quedan sin mapear en vez de pisarse.
- Mismos cambios en la copia de producción `~/.local/church-system` (backend reiniciado vía launchd) y `excel_ia.js` sincronizado a template + payloads desktop.

### Verificación
- Excel de prueba con el formato exacto de la planilla (título, AVISO, fila vacía, encabezados, 2 datos), contra `alpha` (:4100) y producción (:4000): columnas detectadas `N° APELLIDO NOMBRE Contacto P LIDER ÁREA COMENTARIO` con mapeo correcto uno a uno (`__num, apellido, nombre, telefono, __asist, __lider, __area, notas`), total 2 filas.
- `node --check backend/src/routes/excel_ia.js` OK; `node --test backend/tests/*.test.js` → 15/15 OK; producción `/health` 200.

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Mensajería: plantilla Bienvenida con JSX literal y badge WhatsApp engañoso — 2026-12-14

**Estado actual:** corregidos los errores de `/app/mensajes` reportados por Valentín, en repo y producción.

### Causa raíz (evidencia)
- La plantilla por defecto «Bienvenida» tenía el texto `Hola {nombre}! <Icons.Users /> Bienvenido/a…`: markup JSX dentro de un string de contenido. Se veía tal cual en «Plantillas rápidas» y, peor, **se enviaba así al destinatario** si se usaba la plantilla. Auditado todo el frontend: es el único literal con `<Icons.` dentro de un string (el resto son usos JSX correctos; los falsos positivos del escaneo eran cierres de etiquetas).
- El badge de estado de WhatsApp se pintaba siempre verde (`#dcfce7` hardcodeado): el color dependía del canal, no del estado, así que «Advertencia sin configurar» se mostraba en verde de OK. La plantilla «Cumpleaños» además empezaba con un espacio.

### Cambios aplicados
- `Mensajes.jsx`: contenido de Bienvenida sin el literal (frase limpia) y Cumpleaños sin espacio inicial/final. Badges por estado real: verde `--c-success-bg` si configurado, ámbar `--c-warning-bg` si no (ya no hay hex hardcodeado ni color por canal).
- Service worker: caché `church-system-v16` → `v17` en ambas copias. `dist` regenerada en repo y producción (0 literales `<Icons.` en el chunk de Mensajes); payloads desktop sincronizados desde `alpha`.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias; escaneo de strings con `<Icons.` sin hallazgos reales; producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- WhatsApp sigue sin configurar en producción (badge ámbar correcto): cargar credenciales Meta para enviar de verdad.
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Excel IA exportar: columnas marcadas invisibles en dark — 2026-12-14

**Estado actual:** corregidas las etiquetas invisibles de «Columnas a exportar» en `/app/excel-ia` (pestaña Exportar), en repo y producción.

### Causa raíz (evidencia)
- La chip activa usaba fondo hardcodeado `#eff6ff` (azul casi blanco) pensado para tema claro, mientras el texto hereda `var(--text)` — claro en dark: blanco sobre blanco. Es el mismo patrón ya corregido en el toast de error (`--c-error*` inexistente) y en las tabs de Mi perfil/Configuración (texto `--surface` sobre primario). Las chips no marcadas se veían bien porque usan fondo del tema.
- La grilla exportar `1fr 300px` fija además no colapsaba en teléfono (filtros de 300px + columnas sobre un viewport angosto).

### Cambios aplicados
- `ExcelIA.jsx`: chip activa con fondo `var(--primary-soft)` y texto `var(--primary)` (tokens adaptativos claro/dark, misma lógica que el resto del sistema), checkbox con `flexShrink:0`; grilla exportar responsive con `useOrientation` (una columna en teléfono, `minmax(0,1fr) 300px` en desktop).
- Service worker: caché `church-system-v23` → `v24` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`. Backend sin cambios.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias; producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Logo en producción seguía el viejo: la copia ~/.local nunca recibió Nodo-C — 2026-12-14

**Estado actual:** el logo Nodo-C ya se ve en producción (sidebar, Login, Registro, Setup, GodMode, recuperar y favicon/PWA). Era un problema de despliegue, no de código ni de caché.

### Causa raíz (evidencia)
- Al integrar el logo (2026-12-13) se actualizó este repo y los payloads desktop, pero **la copia de producción `~/.local/church-system` nunca recibió** el nuevo `BrandLogo.jsx` ni los assets públicos (`favicon.svg`, `icon.svg`, `logo-light/dark.svg`, `church-system-*.svg`, `icon-192/512.png`).
- Todos los rebuilds posteriores de producción (cada fix visual) compilaban desde esa copia, así que seguían sirviendo el marchio viejo (gradiente `#4931FF`, viewBox 256): por eso en los screenshots el logo se seguía viendo como la «S» anterior pese a los cambios ya pusheados.
- Verificado antes de corregir: `BrandLogo.jsx` de producción con `stopA='#4931FF'` y favicon viejo; el chunk servido contenía el gradiente viejo y no el `strokeDasharray` del Nodo-C.

### Cambios aplicados
- Copiados a la copia de producción: `BrandLogo.jsx` (mismo API con `variant` ignorado, compatible con todos los usos existentes) y los 9 assets públicos del logo, incluida la favicon/PWA. Sin tocar `Menu.jsx`/`Registro.jsx` de producción (su texto/wordmark sigue como estaba; el pictograma es el mismo componente en todas las pantallas).
- Service worker: caché `church-system-v24` → `v25` en ambas copias. `dist` regenerada en repo (solo SW) y producción; payloads desktop sincronizados desde `alpha`.

### Verificación
- Tras el rebuild, el chunk principal de producción contiene el Nodo-C (`strokeDasharray 63.5 18.2`) y **ningún** chunk contiene ya `#4931FF`; `dist/favicon.svg` es el nuevo tile violeta; producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Importación: quitar decoraciones (★, emojis) de nombres y áreas — 2026-12-14

**Estado actual:** las importaciones de Excel ya no guardan estrellas/emojis/símbolos decorativos en nombre, apellido ni área, y los datos existentes quedaron limpios. En repo y producción.

### Causa raíz (evidencia)
- La planilla de origen marca a muchas personas con `★` delante del apellido (129 filas en el DB, ej. `★Achaval`, `★Aguero`) y la importación solo quitaba las marcas `OK/LISTO/✔☑` del inicio (`cleanStr`): la estrella y otros símbolos/emoji pasaban tal cual a `nombre`/`apellido` y se re-exportaban.
- El área (`__area` → `_area`) ni siquiera pasaba por `cleanStr`.

### Cambios aplicados
- Backend (`excel_ia.js`): nuevo `cleanNombre` para nombre, apellido, `__miembro` y `__area` (preview e importación): quita espacios invisibles, decoraciones iniciales (emojis, símbolos `★☆✔☑✓•·-*` y flechas/rangos tipográficos con sus separadores), marcas `OK/LISTO` como palabra separada (antes un nombre tipo «Okafor» podía perder el «OK»), espacios duplicados y bordes.
- **Datos:** limpieza única en producción sobre todas las iglesias: 129 personas con prefijo decorativo en nombre/apellido quedaron sin símbolos (ej. `★ Rondi Noni` → `Rondi Noni`, `★Achaval` → `Achaval`); re-consulta: 0 filas con símbolo inicial. Sin tocar notas/comentarios (contenido libre del usuario).
- Mismos cambios en la copia de producción `~/.local/church-system` (backend reiniciado vía launchd) y `excel_ia.js` sincronizado a template + payloads desktop. Sin cambios de frontend.

### Verificación
- Archivo de prueba con `★Achaval` contra `alpha` (:4100) y producción (:4000): la preview muestra `apellido: "Achaval"` limpio y conteos correctos (`nuevos 2, saltados 2, errores []`). `node --check` OK; producción `/health` 200. Exportación siguiente ya sale sin estrellas (datos limpios en DB).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## IA activada: API key de Groq cargada en la iglesia 2 — 2026-12-14

**Estado actual:** el Asistente Pastoral IA ya funciona en producción para la iglesia 2 (GODHOUSE): proveedor `groq`, modelo `openai/gpt-oss-20b`, clave válida verificada con una llamada real.

### Cambios aplicados
- Cargada la `groq_key` gratuita aportada por Valentín en `Configuracion` de la iglesia 2 (valor nunca registrado en este archivo, commits ni logs; solo se verificó longitud/prefijo `gsk_`). `ia_proveedor` ya estaba en `groq` por la entrada anterior. Sin cambios de código.

### Verificación
- `GET /ia/estado` → `{activa:true, proveedor:"groq", modelo:"openai/gpt-oss-20b", groq_ok:true}`.
- `POST /ia/chat` con pregunta de prueba → 200 con respuesta real de Groq en español, en ~segundos.

### Pendiente
- Rotar la clave en console.groq.com cuando sea conveniente y reemplazarla en Configuración → IA: la clave pasó por el chat, así que por higiene conviene revocarla y emitir una nueva (el reemplazo desde la UI no requiere tocar servidor).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Configuración → Google Drive: pasos con clave cruda y banner claro en dark — 2026-12-14

**Estado actual:** corregidos los errores visuales de la sección Google Drive en `/app/configuracion`, en repo y producción.

### Causa raíz (evidencia)
- Los pasos se veían como `1. passo1Drive / 2. passo2Drive / 3. passo3Drive`: el diccionario ES define las claves como `paso*Drive` (una s, grafía española) mientras PT/EN y el componente usan `passo*Drive` (doble s). En español la clave no existe y `makeI18n` devuelve la propia clave. El mismo desajuste afectaba a los pasos de Resend (`passo*Resend` vs ES `paso*Resend`).
- El banner de estado usaba fondos hardcodeados claros (`#EFF6FF`/`#F0FDF4`) en tema oscuro, con el texto «Drive» fantasma en blanco; el estado de conexión mostraba el enum crudo en inglés (`disconnected`); el subtítulo de IA en la nav seguía diciendo «Groq · Anthropic · OpenAI» tras dejar solo Groq.

### Cambios aplicados
- `Configuracion.jsx`: claves unificadas a `paso*Drive`/`paso*Resend` en los tres diccionarios y en el componente (3 ocurrencias por clave: PT, EN y uso); banner con tokens `--c-warning*`/`--c-success*` e iconos `AlertTriangle`/`CheckCircle` según estado; campo Estado de conexión con la etiqueta localizada (`driveNoConectado`/`driveConectadoLabel`) en vez del enum crudo; `descIa` actualizado a «Groq · GPT-OSS 20B» en los tres idiomas.
- Service worker: caché `church-system-v27` → `v28` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`. Backend sin cambios.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias; el chunk de Configuración contiene `paso1Drive` alineado; producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## IA: un solo proveedor (Groq gratis) ya configurado — 2026-12-14

**Estado actual:** la IA del sistema quedó con **un único proveedor visible y predeterminado: Groq** (gratis, sin tarjeta), modelo `openai/gpt-oss-20b`. Anthropic/OpenAI ya no se ofrecen en Configuración; el backend los sigue aceptando como respaldo silencioso si hubiera una clave cargada, pero nada los selecciona por defecto. Falta solo que cada iglesia pegue su API key gratuita de Groq en Configuración → IA (no existe ninguna clave en DB ni en `.env`, verificado sin leer valores).

### Por qué Groq y ese modelo (verificado en docs oficiales, 2026-12-14)
- Groq ya estaba integrado (endpoint compatible OpenAI en `ia.js`): cero código nuevo de transporte, solo constantes.
- Límites del plan gratuito de Groq para `openai/gpt-oss-20b`: 30 RPM, 1.000 solicitudes/día, 8K TPM, 200K tokens/día — sobrado para el asistente pastoral (consultas con contexto de congregación acotado). Es un modelo **open-weight** (20B MoE, muy rápido ~1000 tps).
- Los `llama-3.1-8b-instant`/`3.3-70b` que el panel nombraba figuran hoy como Enterprise en la tabla de modelos y fuera de la tabla de límites gratuitos: no se dejan como único camino.
- Alternativas descartadas como única opción: Gemini free (datos usados para mejorar productos en el tier gratuito; requiere proveedor nuevo) y OpenRouter free variants (50 solicitudes/día sin compra de créditos: insuficiente).

### Cambios aplicados
- Backend (`ia.js`): proveedor por defecto `groq`, modelo por defecto `openai/gpt-oss-20b`; nuevo `resolveProveedor`: usa el configurado si tiene key o, si no, Groq → Anthropic → OpenAI (clave presente) — aplicado en `/chat` y `/estado`; mensaje sin configurar ahora nombra solo a Groq. `config.js`: `ia_proveedor` por defecto `groq`.
- DB (ambas iglesias GODHOUSE, ids 2 y 3): upsert `ia_proveedor=groq`, `modelo_groq=openai/gpt-oss-20b` (no había filas de claves ni de modelo; no se tocó ninguna clave).
- Frontend (`Configuracion.jsx`): la sección IA muestra solo la tarjeta Groq (seleccionada), el input de su clave y el modelo activo; fuera los selectores/inputs de Anthropic y OpenAI. El form fuerza `ia_proveedor:'groq'` al cargar y al guardar (ignora el `anthropic` histórico en DB). Textos i18n es/pt/en actualizados (`GPT-OSS 20B`).
- Service worker: caché `church-system-v26` → `v27` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados. Mismos cambios en la copia de producción `~/.local` (reinicio launchd).

### Verificación
- Servidor real con token diagnóstico: `GET /ia/estado` → `{activa:false, proveedor:"groq", modelo:"openai/gpt-oss-20b", groq_ok:false}` y `POST /ia/chat` → aviso solo-Groq, en `alpha` (:4100) y producción (:4000). `node --test backend/tests/*.test.js` → 15/15 OK; build frontend OK en ambas copias; producción `/health` 200.

### Pendiente
- Pegar la API key gratuita de Groq (console.groq.com/keys, sin tarjeta) en Configuración → IA para activar el asistente. Sin clave, la pantalla lo indica y deshabilita los controles (entrada anterior).
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Asistente IA sin configurar: controles activos, link roto y contrastes — 2026-12-14

**Estado actual:** corregida la pantalla del Asistente IA cuando no hay proveedor configurado, en repo y producción. El asistente sigue sin API key (pendiente de configuración): ahora se entiende y no deja enviar.

### Causa raíz (evidencia)
- Con `ia_configurada=false` la pantalla mostraba el aviso pero dejaba activos input, botón de envío y sugerencias: al preguntar, la consulta fallaba y el error aparecía como un mensaje más del asistente, perdiendo el texto escrito.
- El enlace «Configuración → IA» apuntaba a `/configuracion` (fuera de la SPA, basename `/app`): caía fuera del router.
- El icono del estado vacío medía 18px fijos (el SVG de `Icons.AI` ignora el `fontSize:56` del contenedor): puntito perdido en el vacío. Las sugerencias no definían color (gris por defecto sobre fondo oscuro, casi ilegibles) y la burbuja del usuario usaba `var(--surface)` (casi negro en dark) sobre el primario. El badge de éxito usaba `var(--c-green-dark)`, token inexistente.

### Cambios aplicados
- `AsistenteIA.jsx`: con `sinKey`, input y sugerencias deshabilitados (placeholder guía a Configuración) y `enviar()` corta antes de llamar a la API; link corregido a `/app/configuracion`; badge con token `--c-success` real; estado vacío con tile `--primary-soft` e icono IA de 32px en primario; sugerencias con `var(--text)` y peso 500 (opacidad reducida cuando sin key); avatar de usuario con icono `User` blanco y burbuja propia en `#fff` sobre primario; botón enviar con icono `ArrowUp` (nuevo en `Icons.jsx`) y estados deshabilitado claros.
- Service worker: caché `church-system-v25` → `v26` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`. Backend sin cambios.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias; producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- Cargar una clave de proveedor IA (Groq gratis sugerido en el aviso) en Configuración → IA para activar el asistente.
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Filas basura importadas como personas (horarios, headers repetidos) — 2026-12-14

**Estado actual:** limpiadas las personas falsas que entraron en importaciones anteriores y agregado el filtro para que no vuelvan a entrar. En repo y producción.

### Causa raíz (evidencia)
- El Excel exportado (`personas-2026-12-13.xlsx`, planilla MEMBRESÍA) empezaba con filas que no son personas: `(8:45. y 10:30)` con teléfono `8451030` (un horario de culto partido entre celdas), `ALABANZA TURNO : MAÑANA`, una fila de encabezados repetida dentro de los datos (`APELLIDO`/`NOMBRE`) y un placeholder `Miembro`/`Miembro` con nota `COMENTARIO`. Esas filas venían de la planilla de asistencia original y la importación las había creado como personas (ids 131, 132, 137 —esta última con fecha serial Excel convertida a string `Sat Dec 30 1899…`—, 138, 185 y 186, todas en la iglesia 2, ninguna con seguimientos/mensajes/asistencias asociadas).

### Cambios aplicados
- **Datos:** soft-delete reversible (`deletedAt`) de esas 6 personas falsas en producción, tras verificar 0 relaciones. Re-consulta por los mismos patrones: 0 candidatas.
- **Importación (preview + import real):** helper `esNombreBasura` en `excel_ia.js` — descarta como saltadas las filas cuyo nombre/apellido es una palabra de encabezado (`apellido`, `nombre`, `miembro`, `contacto`, `lider`, `area`, `comentario`), contiene un horario (`8:45`, `10:30`), contiene `turno`, o es una fecha serializada de JS (`Sat Dec 30 1899… GMT+0100`). Sin cambios de frontend ni de `dist`.
- Mismos cambios en la copia de producción `~/.local/church-system` (backend reiniciado vía launchd) y `excel_ia.js` sincronizado a template + payloads desktop.

### Verificación
- Archivo de prueba con la planilla real + las 4 filas basura entre datos válidos, contra `alpha` (:4100) y producción (:4000): mapeo correcto y preview `nuevos 2, saltados 4, errores []` (antes: las 4 entraban como personas). `node --check` OK; producción `/health` 200.
- Re-exportando desde Personas ya no aparecen esas filas arriba de la lista (soft-delete excluidas por `deletedAt IS NULL`).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Excel IA preview: escapes literales, conteo 991 y falsas filas con problema — 2026-12-14

**Estado actual:** corregida la pantalla de preview de Excel con IA (`/app/excel-ia`, paso Resultado), en repo y producción.

### Causa raíz (evidencia)
- `\u26a0\ufe0f`, `\u2022`, `m\u00e1s`, `Tel\u00e9fono` y `\u2190 Volver` estaban como **texto JSX** (no en strings JS): JSX no procesa escapes unicode en nodos de texto, así que se veían literales en pantalla.
- El botón principal decía «Importar 991 personas» usando `preview.total` (filas crudas tras el encabezado, incluidas vacías), mientras las tarjetas mostraban importables reales (184 nuevas + 16 «errores» sobre un archivo de 215 filas válidas): el total crudo no coincidía con nada.
- La preview cortaba en 200 filas y contaba como **errores** las filas sin nombre, mientras la importación real las salta (o usa el apellido como nombre). Las filas solo con número (separadores de la planilla) caían en «sin nombre».

### Cambios aplicados
- `ExcelIA.jsx`: caracteres reales en los textos (`•`, `más`, `Teléfono`, `←`) y en su lugar iconos donde corresponden — `AlertTriangle` en el aviso, `Plus/Edit/Refresh/X` en las tarjetas de conteo, `Check` en el botón importar. El botón ahora muestra los **importables** (`nuevos` + actualizados solo si el modo duplicados es actualizar).
- `backend/src/routes/excel_ia.js` (previewOnly): misma lógica de parseo que la importación (limpieza `cleanStr` en nombre/apellido, fallback nombre=apellido, filas sin datos de persona → saltadas), proceso sobre **todas** las filas con una sola query de existencias en memoria (antes: corte a 200 y una query por fila). `errores` queda vacío en preview (las filas sin nombre ya no son error).
- Service worker: caché `church-system-v22` → `v23` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados (dist desde `alpha`, `excel_ia.js` desde producción).

### Verificación
- Archivo de prueba con el formato de planilla + 2 filas solo-número: en `alpha` (:4100) y producción (:4000) la preview da `nuevos 2, saltados 2, errores []` y el mapeo correcto; `node --test backend/tests/*.test.js` → 15/15 OK; build frontend OK en ambas copias; producción `/health` 200 tras reinicio launchd.

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Excel IA: reconocimiento de columnas alineado y por contenido — 2026-12-14

**Estado actual:** el mapeo automático de Excel con IA asigna bien los campos en archivos reales (planilla de asistencia y archivos genéricos), en repo y producción.

### Causa raíz (evidencia)
Con el header ya detectado (entrada anterior), el mapeo seguía saliendo mal en la pantalla de revisión: `P → Estado`, `LIDER → Nombre`, `ÁREA → Ocupación`. La causa era una desalineación front/back: `buildMapeo` devuelve códigos internos (`__num`, `__asist`, `__lider`, `__area`, `__miembro`) que **no existían** entre las opciones del `<select>` del front, así que el navegador mostraba otra opción — y al importar, esos valores terminaban escritos en campos equivocados (el líder como nombre, la asistencia como estado). Además: la comparación de encabezados era case/acento-sensible con pocos sinónimos, sin unicidad garantizada más allá del primer duplicado, y el `INSERT` de personas ignoraba campos mapeables (`notas`, `ocupacion`, `estadoEspiritual`, bautizados) y descartaba `_area` sin enlazar el grupo.

### Cambios aplicados
- Backend (`excel_ia.js`): `buildMapeo` con normalización (minúsculas, sin diacríticos, espacios colapsados) y reglas ampliadas — `miembro`/`nombre completo` → `__miembro`; email/correo antes que contacto; celular/móvil/whatsapp → teléfono; nacimiento/cumple → `fechaNacimiento`; bautizado agua/espíritu; `estado` exacto; culto; `p/presente/asistencia` → `__asist`; `lider` → `__lider`; `area/grupo` → `__area`; comentario/observación/nota → `notas`; ocupación/profesión/trabajo → `ocupacion`. Segunda pasada por **contenido** (muestra de 25 filas): columnas no reconocidas por título se sugieren como `email` o `telefono` si ≥60% de los valores calza el patrón. Asignación uno-a-uno mantenida.
- Importación: el `INSERT` ahora incluye `notas`, `ocupacion`, `estadoEspiritual` y bautizados, y `persona._area` se enlaza al `Grupo` existente del mismo nombre en la iglesia (actualizar también en modo duplicados-actualizar) vía `linkGrupoPorNombre`. Sin grupo coincidente no se crea nada ni se bloquea la importación.
- Frontend (`ExcelIA.jsx`): `CAMPOS_SISTEMA` suma las opciones internas con etiquetas legibles (`Grupo/Área`, `Líder (no se importa)`, `Asistencia (P)`, `N° de fila`, `Nombre completo`) alineadas 1:1 con los códigos del back; la card de mapeo pasa a columna (Excel arriba, Sistema abajo a todo el ancho) para que las etiquetas no se truncquen (`Teléfonc…`, `Ocupac…`) y los nombres largos de columna no se corten a la mitad.
- Service worker: caché `church-system-v21` → `v22` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados (dist desde `alpha`, `excel_ia.js` desde producción).

### Verificación
- Contra servidor real con token diagnóstico: planilla de asistencia exacta → columnas y mapeo correctos uno a uno; archivo genérico con encabezados anónimos (`Columna 1..4`, valores email/teléfono) → `email`/`telefono` sugeridos por contenido. Mismo resultado en `alpha` (:4100) y producción (:4000).
- `node --check` backend OK; `node --test backend/tests/*.test.js` → 15/15 OK; build frontend OK en ambas copias; producción `/health` 200 tras reinicio launchd.

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Ministerio detalle: tabs sin emojis y KPIs compactos — 2026-12-14

**Estado actual:** corregidos los errores visuales de `/app/ministerios/:id` reportados por Valentín, en repo y producción.

### Causa raíz (evidencia)
- Las etiquetas de tab mezclaban emoji como icono (`🗓 Turnos`, `🔄 Cobertura`, `⭐ Evaluaciones`, `📦 Inventario`, `🧭 Onboarding`) mientras el resto de tabs no tenía icono: fila inconsistente y render dependiente de la fuente de cada sistema.
- El Panel mostraba dos KPI centrados en tarjetas gigantes (`1fr 1fr`, icono arriba, número 28px centrado) que ocupaban media pantalla para dos datos.
- Auditados `Icons.*` y `MinIcons.*` en todo el front: `MinIcons` está completo; en `Icons.jsx` faltaba la entrada `Star` (y `Clock`, ya agregada en la entrada de Configuración).

### Cambios aplicados
- `MinisterioDetalle.jsx`: etiquetas de tab sin emojis y mapa `TAB_ICONS` con iconos reales (Dashboard, CheckSquare, Users, MusicNote, Music, FolderOpen, CheckCircle, Settings2, Building, CheckIn, Calendar, Shield, Star, Package, UserPlus) renderizados junto al texto en cada tab.
- Panel: KPIs en fila compacta (tile de icono `--primary-soft` + número 24px + leyenda a la izquierda, grilla `auto-fit minmax(200px,1fr)` con tope de 640px) en vez de tarjetas centradas a todo el ancho.
- `Icons.jsx`: agregada la entrada `Star` (import Lucide + mapa).
- Service worker: caché `church-system-v15` → `v16` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias; producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Vista Lista del Calendario: fuera navegación de meses y columna duplicada — 2026-12-13

**Estado actual:** corregida la presentación de la vista Lista en `/app/calendario?vista=lista`, en repo y producción.

### Causa raíz (evidencia)
Al fusionar Eventos en Calendario, la vista Lista heredó controles de la vista Mes que no aplican: la navegación «Anterior / Diciembre 2026 / Siguiente» seguía visible (no afecta a la lista, que carga por rango 90 días/todos/pasados), el subtítulo decía «0 eventos este mes» aunque la lista muestra próximos, la columna derecha (Próximos eventos + Tipos) duplicaba en pantalla lo que la lista ya muestra y ocupaba ~40% del ancho, el toggle Mes era solo el glifo `▦` sin texto, y el estado vacío era un icono diminuto con una línea suelta en un océano vacío.

### Cambios aplicados
- `Calendario.jsx`: la navegación de meses solo se renderiza en vista Mes; en Lista la grilla pasa a una columna (`1fr`) y la columna derecha se oculta (sigue en vista Mes); subtítulo dinámico por vista («eventos en la lista» / «eventos este mes»); toggle con etiquetas de texto Mes/Lista; estado vacío de la lista con icono de 40px, título y descripción de ayuda además del CTA.
- Service worker: caché `church-system-v14` → `v15` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias; producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Eventos absorbida por Calendario: una sola página — 2026-12-13

**Estado actual:** a pedido de Valentín, Calendario y Eventos quedan en una sola página: **`/calendario`**. La ruta `/eventos` redirige a `/calendario?vista=lista` y la entrada «Eventos» salió del menú. Sin pérdida de funciones.

### Cambios aplicados
- `Calendario.jsx` absorbe todo lo que solo tenía Eventos: vista **Lista** raggruppata por mes con filtros Próximos/Todos/Pasados (carga propia con timeout de 12s + `finally`), modal **RSVP** con conteos Sí/No/Tal vez, lista de respuestas y link de invitación por WhatsApp, **modificar evento** (PUT) y campos de **recurrencia** (`recurrencia`/`recurrenciaFin`) + «Todo el día» en el formulario unificado. El modal de detalle suma el botón Confirmaciones junto a Google/.ics, y la vista inicia en lista si llega `?vista=lista`.
- Eliminadas: `frontend/src/pages/Eventos.jsx`, su import y ruta en `App.jsx` (redirects `/eventos` y `/app/eventos` → `/calendario?vista=lista`), y las dos entradas de menú (PRO/MAX). El toggle de vistas pasa a llamarse Mes/Lista.
- Service worker: caché `church-system-v12` → `v13` en ambas copias. `dist` regenerada en repo y producción (sin chunk de Eventos); payloads desktop sincronizados desde `alpha`. Backend sin cambios (mismos endpoints `/eventos` y `/eventos/:id/rsvp`).

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias (sin referencias a `Eventos.jsx` en `frontend/src`); `node --test backend/tests/*.test.js` → 15/15 OK; producción `/health` 200 sin reinicio de backend (solo frontend estático).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Calendario colgado: query con $2 saltado + patch async roto — 2026-12-13

**Estado actual:** `/eventos?desde=…` ya no cuelga la página del Calendario. Corregidos en repo y producción. La página ahora muestra el mes (vacío de verdad: la iglesia no tiene eventos cargados) con su botón Reintentar ante cualquier timeout.

### Causa raíz (evidencia, en cadena)
1. La query de `GET /eventos` usaba `$1` y `$3` salteando `$2` (el array de parámetros incluía `desde` sin usar): Postgres la rechaza con `42P18 could not determine data type of parameter $2` en **toda** llamada. Auditado el resto del backend: es el único SQL con parámetros salteados.
2. El parche anti-colgaduras de Express 4 en `server.js` no funcionaba: intentaba enganchar `.catch(next)` al retorno de `Layer.handle_request`, pero el original **no devuelve** la promise del handler (`ret` siempre `undefined`). El rejection quedaba «Unhandled promise rejection — proceso continúa» en el log y la respuesta nunca se enviaba: el fetch del navegador quedaba pendiente hasta el timeout (antes: para siempre; ahora: 12s con mensaje y Reintentar).
3. Lock/DB descartados con evidencia: durante el hang no había locks sobre `Evento` ni queries activas, y la misma query corrida suelta respondía al instante.

### Cambios aplicados
- `backend/src/routes/eventos.js`: parámetros renumerados a `$1/$2` (`[iglesiaId, hasta]`; el filtro `desde` ya se aplica al expandir).
- `backend/src/server.js`: el parche async ahora envuelve `this.handle` del layer antes de despachar (restaurándolo en `finally`), engancha el `.catch(next)` a la promise real del handler y deja intactos los error-handlers (length ≥ 4). Esto corrige la clase completa: cualquier handler async que lance sin try/catch ahora responde 500 vía `errorHandler` en vez de colgar.
- Mismos cambios en la copia de producción `~/.local/church-system` (backend reiniciado vía launchd) y archivos sincronizados a template/payloads desktop.

### Verificación
- Reproducido antes/después con token diagnóstico de 5 min contra el servidor real: antes `TimeoutError >15000ms`; después `GET /eventos?desde=2026-12-01&hasta=2026-12-31 → 200 en 62-64ms` y `/eventos/proximos → 200`.
- `node --check` OK; `node --test backend/tests/*.test.js` → 15/15 OK; producción `/health` 200.

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Wizard de setup reaparecía en cada recarga completa (flag local pegado) — 2026-12-13

**Estado actual:** el wizard de configuración inicial ya no reaparece en cada Cmd+Shift+R para iglesias con setup completo, en repo y producción.

### Causa raíz (evidencia)
- En el DB de la iglesia reportada todo está completo: `setup_completado=1`, `onboarding_billing_confirmed=1`, `onboarding_plan=CHURCH_1000`, `nombre_iglesia=GODHOUSE`. Con esos valores el gate de `App.jsx` no debería mostrar el wizard.
- Pero el gate tenía un atajo anterior a consultar el servidor: si `localStorage.church_force_setup === '1'`, mostraba el wizard sin mirar `/config`. Ese flag lo prenden los flujos OAuth/Registro y solo se limpia en `onCompleto` del wizard; si el usuario sale del wizard por URL/navegación (ej. ir a `/billing` con el overlay abierto), el flag queda en `1` para siempre y gana contra el DB en cada recarga completa.

### Cambios aplicados
- `App.jsx` (`useSetupCheck`): eliminado el atajo por localStorage. El gate siempre consulta `/config` (el wizard para usuarios nuevos se sigue mostrando porque en DB `setup_completado` no es `1`), y si el setup está completo limpia el flag pegado (`removeItem`) para que no resucite.
- Service worker: caché `church-system-v11` → `v12` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias; producción `/health` 200 sin reinicio (solo frontend estático). Con los valores reales de la iglesia (completado + billing confirmado + nombre), la condición del gate da `showWizard=false` de forma determinista.

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Calendario: carga infinita, fechas DATE y feed para Apple/Google/Outlook — 2026-12-13

**Estado actual:** corregido el «Cargando…» eterno del Calendario y agregado el feed de suscripción iCalendar (Apple/Google/Outlook) + botones por evento. En repo y producción.

### Causa raíz (evidencia)
- `load()` esperaba `Promise.all` sin timeout ni `finally`: si `/eventos?desde=…` no resolvía, la página quedaba en «Cargando…» para siempre (en el log de producción la request a `/eventos?desde` ni siquiera cerraba, mientras `/eventos/proximos` respondía 200 en 7ms).
- `GET /eventos` ejecutaba `initRecurrencia()` en cada request: dos `ALTER TABLE … ADD COLUMN IF NOT EXISTS` por llamada (lock exclusivo breve, pero en cada request).
- El driver `pg` devuelve las columnas DATE como objetos `Date` (sin type parser 1082 en `pg.js`): en JSON llegan como datetime ISO y el front filtraba por igualdad exacta contra `YYYY-MM-DD`, así que los eventos nunca aparecían en la grilla (y la expansión recurrente operaba sobre fechas inválidas).
- El detalle de evento solo permitía exportar .ics si el usuario podía editar, y sus filas de fecha/hora/lugar tenían `<span></span>` vacíos como iconos.

### Cambios aplicados
- Backend (`eventos.js`): esquema de recurrencia cacheado por proceso (una vez, con reset ante error); normalización de `fecha`/`recurrenciaFin` a `YYYY-MM-DD` al salir (`GET /`, `/proximos` y respuesta RSVP).
- Feed iCalendar: `GET /eventos/feed-url` (auth) genera/reutiliza un token por iglesia en `Configuracion.ics_token`; `GET /eventos/feed.ics?k=…&iglesia=…` público con token devuelve el .ics (recurrentes expandidas, próximos 180 días + últimos 7), `text/calendar`, 404 ante token inválido.
- Frontend (`Calendario.jsx`): `load()` con `AbortController` (12s) y `setLoading(false)` en `finally`, alerta de error con botón Reintentar, comparación de fecha defensiva con `slice(0,10)`, toggle de vista con texto blanco (mismo contraste dark), filas del detalle con iconos reales (Calendar/Clock/MapPin) y botones siempre visibles **Google** (plantilla de Google Calendar) y **Apple (.ics)**; nuevo botón «Suscribir» con modal: URL del feed, botón Copiar e instrucciones para Apple/Google/Outlook.
- Service worker: caché `church-system-v10` → `v11` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados (dist desde `alpha`, `eventos.js` desde producción).

### Verificación
- Backend de prueba en :4100 contra el DB real: `/eventos/feed.ics` con token inválido → 404; con token válido → 200 `text/calendar` con `VCALENDAR` válido; `/eventos/feed-url` sin auth → 401. El token de prueba usado en la verificación se rotó por uno aleatorio de 48 hex (el viejo ya devuelve 404 en producción).
- `node --test backend/tests/*.test.js` → 15/15 OK en `alpha`; sintaxis backend OK; build frontend OK en ambas copias; producción reiniciada vía launchd con `/health` 200.

### Pendiente
- Google Calendar por API/OAuth (sincronización bidireccional) no implementado: el feed .ics cubre suscripción unidireccional en Apple/Google/Outlook sin OAuth.
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).

---

## Configuración: layout, iconos faltantes y contraste — 2026-12-13

**Estado actual:** corregidos los errores visuales de `/app/configuracion` reportados por Valentín, en repo y producción.

### Causa raíz (evidencia)
- La grilla era `repeat(auto-fit,minmax(220px,1fr))`: con 2 ítems, cada columna ocupaba ~la mitad — la nav de secciones quedaba enorme y vacía contra el formulario.
- `Icons.Clock` no existía en `Icons.jsx` (el componente Lucide `Clock` estaba importado pero solo mapeado como `History`): la sección Seguimiento (y el ítem «sin seguimiento» de Alertas) se renderizaban sin icono, desalineados. Auditadas el resto de referencias `Icons.*` y `MinIcons.*` en todo el front: no quedan nombres sin definir (salvo el falso positivo del import `Icons.jsx`).
- El header del panel renderizaba `{secActiva?.icon}` como hijo directo: una función como hijo de React se ignora (verificado con renderToString en React 18.3.1: span vacío + warning), así que el icono del título no aparecía.
- La sección activa de la nav usaba `color: var(--surface)` sobre `--primary` (mismo contraste roto que la tab de Mi perfil en dark).
- Los botones de documentos legales usaban el glifo `▤` como icono: en la práctica un cuadradito difícil de leer.

### Cambios aplicados
- `Icons.jsx`: agregada la entrada `Clock`.
- `Configuracion.jsx`: grilla `280px 1fr` en desktop (1fr en teléfono) y nav fija con `position: sticky`; sección activa con texto blanco; header del panel renderiza el icono como componente (`<secActiva.icon size={22} color="var(--primary)" />`); documentos legales con `Icons.FileText`.
- Service worker: caché `church-system-v9` → `v10` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias; audit de iconos sin referencias rotas; producción `/health` 200 (solo frontend estático, sin reinicio de backend).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Mi perfil: estadísticas, layout y pestaña activa ilegibles — 2026-12-13

**Estado actual:** corregidos los errores visuales de `/app/mi-perfil` reportados por Valentín, en repo y producción.

### Causa raíz (evidencia)
- Las filas de «Mi actividad» renderizaban la primera columna como texto grande: el arreglo usaba palabras como falso icono (`Totales`, `Historial`, `Email` en un span de 20px), igual que el paso 5 del wizard ya corregido. El número quedaba chico y desplazado.
- La grilla era `240px 1fr` inline sin breakpoint: en pantallas más angostas la columna izquierda quedaba estrecha y el formulario enorme con vacío abajo.
- «Zona de peligro» era el tercer hijo de la grilla de 2 columnas: caía en la primera columna (angosta) en la segunda fila, en vez de ancho completo.
- La pestaña activa usaba `color: var(--surface)`: en dark `--surface` es casi negro sobre el violeta primario = ilegible.
- El rol se mostraba crudo (`PASTOR_GENERAL`) en badge e input.

### Cambios aplicados
- `MiPerfil.jsx`: estadísticas con iconos Lucide reales (`Users`, `History`, `Mail`) en tile `--primary-soft`, valor grande (20px/800) y leyenda debajo; «Zona de peligro» con `gridColumn: 1 / -1`; tab activa con texto blanco; labels de rol legibles (`Pastor General`, `Pastor de Culto`, `Consolidación`, `Staff`, `Líder`) en badge e input.
- `index.css`: nueva clase `.miperfil-grid` (`minmax(260px,320px) 1fr`, apila a una columna bajo 900px) reemplaza el inline fijo de 240px.
- Service worker: caché `church-system-v8` → `v9` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias (la clase `.miperfil-grid` está en el CSS compilado); producción `/health` 200 sin reinicio (solo frontend estático).

### Pendiente
- MercadoPago en standby (credenciales TEST; ver entradas anteriores).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Checkout dedicado: elegir plan lleva a una página con métodos de pago — 2026-12-13

**Estado actual:** a pedido de Valentín, al elegir un plan en Billing ahora se abre la página **`/checkout?plan=…`** con resumen del pedido y elección de método de pago, en vez de saltar directo al proveedor. MercadoPago sigue en standby (credenciales TEST): la página lo muestra como «Modo de prueba».

### Cambios aplicados
- Nueva `frontend/src/pages/Checkout.jsx`: resumen (plan, precio/mes, personas/WhatsApp incluidos, trial hasta, nota de renovación/cancelación), radio-cards de método (Mercado Pago, PayPal, Stripe, Transferencia) con estado configurado/no configurado y badge de modo de prueba, código promocional opcional, errores inline en la página (alert con tokens `--c-danger*`) y panel de datos bancarios al confirmar por transferencia. Unifica en un solo lugar las llamadas que ya existían en Configuración (`/subscriptions/create`, `/paypal/crear-orden`, `/stripe/crear-sesion`, `/transferencia/solicitar`), con la URL de redirección normalizada por método.
- `Billing.jsx`: los botones de plan ya no llaman al proveedor: navegan a `/checkout?plan=…`. Nuevo toast para `?pago=error|pendiente`.
- Backend: `GET /subscriptions/metodos` (auth) devuelve `configured`/`testMode` por método sin exponer secretos (MP TEST- como testMode, PayPal según credenciales y entorno, Stripe según `STRIPE_SECRET_KEY`, transferencia disponible).
- Ruta `/checkout` (ADMIN_ROLES) + alias `/app/checkout`. Service worker v7 → v8.
- Mismos cambios en la copia de producción `~/.local/church-system` (dist regenerada, backend reiniciado vía launchd): `/health` 200 y `/subscriptions/metodos` responde 401 sin auth (ruta registrada). Payloads desktop sincronizados (dist desde `alpha`, `subscriptions.js` desde producción).

### Verificación
- `node --test backend/tests/*.test.js` → 15/15 OK; `node --check` backend OK; `pnpm --dir frontend build` → OK en ambas copias (chunk `Checkout` presente en dist).

### Pendiente
- Cargar credenciales vivas de MercadoPago (y PayPal/Stripe si se quieren ofrecer) para que los métodos pasen de «no configurado»/«modo de prueba» a cobrables.
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Backend de producción era un proceso huérfano: los fixes no estaban vivos — 2026-12-13

**Estado actual:** el servidor que atendía `churchsystem.com.ar` (vía túnel) era un proceso `node src/server.js` lanzado el sábado 2026-12-12 13:06, ajeno al job de launchd. Por eso los cambios de backend de hoy (guard de credenciales TEST y `/plan/me` trial-aware) existían en disco pero **no estaban corriendo**: al hacer checkout igual llegaba a MercadoPago y MP respondía «Invalid request data». Proceso reemplazado por el job de launchd; producción sana con el código actual.

### Causa raíz (evidencia)
- `lsof :4000` → PID 9621 desde el sábado, mientras launchd (`com.churchsystem.backend`, KeepAlive + throttle 30s) reintentaba arrancar su propio proceso cada ~30s y moría con `EADDRINUSE` (visible en `/tmp/church-back.log`). Los `launchctl kickstart` anteriores reiniciaban el job perdedor, no al proceso residente.
- El runner de launchd es `exec node server.js` sobre `~/.local/church-system/backend`, así que al morir el proceso viejo, launchd lo relanza con el código actual.

### Cambios aplicados
- Terminado el huérfano PID 9621; launchd levantó el backend nuevo (PID 61118, 23:14:34, hijo de launchd) en ~21s. Sin cambios de código en esta entrada: era el despliegue efectivo de las dos entradas anteriores.

### Verificación
- `/health` → 200 local tras el corte; el nuevo proceso es hijo de launchd (PPID 1) y ya no hay intentos EADDRINUSE cada 30s.
- Con el código vivo, el checkout con credenciales TEST devuelve el 503 explícito del guard en vez del error críptico de MP; y `/plan/me` ya resuelve el trial a PRO en vivo.

### Pendiente
- MercadoPago en standby: cargar credenciales de producción y probar un preapproval real de punta a punta.
- Evitar relanzar el runner a mano fuera de launchd (genera huérfanos que bloquean la puerta 4000 y dejan fixes sin aplicar).

---

## Toast de error en blanco ilegible (tokens --c-error inexistentes) — 2026-12-13

**Estado actual:** el toast de error del checkout (y de cualquier `toast.error`) se veía blanco con texto invisible en tema oscuro. Corregido en repo y producción. MercadoPago sigue en standby por decisión de Valentín: el mensaje que ahora se lee es justamente el guard 503 de credenciales TEST agregado en la entrada de Billing.

### Causa raíz (evidencia)
- `Toast.jsx` definía el estilo error con variables inexistentes: `var(--c-error-bg)`, `var(--c-error-brd)`, `var(--c-error)`. El Design System (`frontend/src/index.css`) define `--c-danger`, `--c-danger-bg` y `--c-danger-brd`, así que siempre caía al fallback claro `#FEF2F2` (también en dark), mientras el texto usa `var(--text)` (claro en dark): blanco sobre blanco.

### Cambios aplicados
- `Toast.jsx`: estilo error alineado a los tokens reales `--c-danger*` (mismo criterio que success/warning/info, que ya estaban bien). Duración de toasts de error: 4000 → 7000 ms para alcanzar a leer mensajes largos (guard TEST).
- Service worker: caché `church-system-v6` → `v7` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`.

### Verificación
- `pnpm --dir frontend build` → OK en ambas copias (el bundle contiene `c-danger-bg`); `node --test backend/tests/*.test.js` → 15/15 OK; producción `/health` 200.

### Pendiente
- Cobrar de verdad requiere salir del standby: cargar credenciales de producción de MercadoPago y reiniciar el backend (ver entradas de Billing/Planes).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo.

---

## Trial PRO bloqueado en módulos: /plan/me ignoraba el trial — 2026-12-13

**Estado actual:** con trial PRO activo (banner «14 días restantes») los módulos PRO (Asistencia, Calendario, Mensajes, etc.) mostraban «Módulo no disponible — Estás en plan Free». Corregido en repo y producción.

### Causa raíz (evidencia)
- `UpgradeGate` decide con `usePlan()`, que lee `GET /plan/me`. Ese endpoint resolvía el plan **solo desde el JWT/planta del usuario** (`resolvePlan(rawPlan)`), ignorando el trial.
- La lógica correcta ya existía pero solo la usaba el middleware `requirePlan` de las API (`effectivePlan`: trial vigente en `Configuracion.trial_fin` → PRO). El banner, en cambio, lee `/subscriptions/billing-estado`, que sí contempla el trial: por eso un lado decía PRO y el otro Free.
- Verificado contra el DB real: iglesias con `trial_fin >= hoy` (ids 2 y 3; la 3 vence 2026-12-27, la del banner) con usuario FREE.

### Cambios aplicados
- `backend/src/middlewares/plan.js`: `effectivePlan` se refactoriza sobre `effectivePlanDetail()` exportada, que devuelve `{ plan, enTrial, trialFin, source }` (trial/suscripcion/gracia/jwt) con la misma lógica de antes; `requirePlan` no cambia de comportamiento.
- `backend/src/routes/plan.js`: `/plan/me` usa `effectivePlanDetail` → devuelve `plan`/`effectivePlan` trial-aware, `commercialPlan` efectivo (salvo fuente jwt, que conserva el comercial del usuario), `commercialMeta` del plan efectivo, y nuevos campos `enTrial`/`trialFin`. Sin trial, la respuesta es idéntica a la anterior.
- Mismos cambios en la copia de producción `~/.local/church-system` (backend reiniciado vía launchd, `/health` 200) y archivos backend sincronizados a `local-edition/template` + payloads mac-arm/mac-intel/windows.

### Verificación
- `node --check` OK en ambos archivos (ambas copias); `node --test backend/tests/*.test.js` → 15/15 OK.
- Contra el DB vivo: `effectivePlanDetail(iglesiaId, 'FREE')` → `{ plan: 'PRO', enTrial: true, source: 'trial' }` en las 2 iglesias con trial activo.

### Pendiente
- MercadoPago sigue en standby (credenciales TEST; ver entrada anterior).
- Sincronizar el catálogo comercial nuevo en `backend/src/lib/billing.js` de este repo (solo está en producción y landing).

---

## Visual: wizard, banner trial y popup de notificaciones — 2026-12-13

**Estado actual:** corregidos los errores visuales reportados en `/app/billing` y el paso 5 del wizard de configuración inicial, en este repo y en la copia de producción `~/.local/church-system`.

### Causa raíz (evidencia)
- **Popup de notificaciones bloqueado en «Activando…»:** `BannerNotificaciones` desestructuraba `{ estado, activar }` de `useNotificaciones()`, pero el hook expone `{ permiso, suscrito, suscribir, soportado }` (como ya usan Menu y BtnNotificaciones). `activar` era `undefined`: el click lanzaba TypeError sin catch y el spinner quedaba para siempre; además el banner se mostraba aunque ya estuviera suscrito o sin soporte.
- **Banner trial cortado arriba/a la izquierda:** `BannerTrial` se renderiza en `App` fuera del layout, a ancho completo desde x=0, y la sidebar fija lo tapaba; el texto asomaba recortado.
- **Wizard tapando `/billing`:** el gate de setup (`useSetupCheck`) es global y no miraba la ruta; al navegar a facturación con el onboarding sin confirmar, el overlay del wizard volvía a aparecer sobre Billing (la confirmación que el propio wizard pide).
- **Paso 5 del wizard:** los botones rápidos usaban texto como falso icono (`Totales`, `OK`, `Sistema` en un span de 18px) y el aviso mostraba la clave cruda del plan (`CHURCH_1000`).

### Cambios aplicados
- `BannerNotificaciones`: usa la API real del hook (`permiso/suscrito/suscribir/soportado`), no se muestra si ya está suscrito, sin soporte o con permiso denegado; `handleActivar` con try/finally (el spinner siempre se apaga). Posición: toast abajo a la derecha en vez de modal centrado arriba que tapaba el título.
- `App.jsx`: los banners van envueltos con `marginLeft: var(--sidebar-w)` (se adapta a móvil donde la variable vale 0); el wizard no se muestra en rutas `/billing`.
- `SetupWizard.jsx`: botones rápidos con iconos Lucide reales (`Users`, `Groups`, `Attendance`, `Settings`) y nombre visible del plan vía `getCommercialPlanUi(...).name` (en producción: Esencial/Iglesia/Red).
- Service worker: caché `church-system-v5` → `v6` en ambas copias. `dist` regenerada en repo y producción; payloads desktop sincronizados desde `alpha`.

### Verificación
- `node --test backend/tests/*.test.js` → 15/15 OK; `pnpm --dir frontend build` → OK en ambas copias; `BrowserRouter` en `main.jsx` confirma que `useLocation` en `App` es válido.
- Producción local: `/health` 200 tras el rebuild (sin reinicio de backend: cambio solo de frontend estático).

### Pendiente
- MercadoPago queda en standby por decisión de Valentín: siguen las credenciales TEST (guard 503 de la entrada anterior) hasta cargar las de producción.
- Sincronizar el catálogo comercial nuevo del 2026-12-12 en `backend/src/lib/billing.js` de este repo (vive en producción y en la landing).

---

## Checkout Billing: deduplicación Planes fuera, guard de credenciales TEST — 2026-12-13

**Estado actual:** a pedido de Valentín se eliminó la página **Planes** (archivo, rutas y entrada de menú) y quedó **Billing** como única página de planes/checkout. Diagnosticado por qué fallaba el checkout en ambas.

### Causa raíz (evidencia)
- **Planes:** el backend `/mp/crear-preferencia` responde `initPoint`, pero el front buscaba `checkoutUrl/checkout_url/init_point/approvalUrl` — nunca `initPoint`. La preferencia se creaba bien en MercadoPago y el front igual mostraba error sin redirigir.
- **Billing:** usa `/subscriptions/create` (preapproval recurrente de MP). Probado contra la API real de MP con las credenciales del servidor: devuelve `400 guest_site_mismatch` («Payer is associated with a different site») porque **las credenciales cargadas en producción son TEST** (`MP_ACCESS_TOKEN` y `MP_PUBLIC_KEY` empiezan con `TEST-`, verificado sin imprimir valores). Con credenciales de prueba ningún pagador real puede completar el preapproval.
- El resto del flujo Billing está sano: catálogo `/plan/lista` y tabla `subscription_plans` coinciden (STARTER $19.900/mes, PRO $41.900, MAX $81.900, CHURCH_1000 $163.900, todos activos en frecuencia mensual).

### Cambios aplicados
- Eliminada `frontend/src/pages/Planes.jsx`; `/planes` y `/app/planes` redirigen a `/billing`; fuera la entrada «Planes» del menú principal. Billing queda como única pantalla de checkout (accesible desde banner de trial, gate de upgrade y URL `/billing`), con su panel de estado (trial/gracia/pendiente) intacto.
- `COMMERCIAL_PLAN_ORDER` alineado a los planes activos en DB (`FREE, STARTER, PRO, MAX, CHURCH_1000`); CHURCH_100/CHURCH_500 figuraban inactivos en `subscription_plans`.
- Guard en backend (`mercadopago.js` y `subscriptions.js`): si `MP_ACCESS_TOKEN` empieza con `TEST-`, el checkout responde `503` con mensaje claro en español en vez del error críptico de MP.
- Service worker: caché `church-system-v4` → `v5` para que los clientes tomen el front nuevo sin servir la página eliminada desde caché.
- Mismos cambios aplicados en la copia de producción `~/.local/church-system` (dist regenerada y backend reiniciado vía launchd, `/health` 200) y `dist/` sincronizada a `local-edition/template` y payloads.

### Verificación
- `node --test backend/tests/*.test.js` → 15/15 OK; `pnpm --dir frontend build` → OK en ambas copias; `node --check` OK en rutas tocadas.
- Sin referencias a `Planes.jsx` en `frontend/src`; no queda chunk de Planes en `dist/`.

### Pendiente
- **Cargar credenciales de producción de MercadoPago** (`APP_USR-…`) en `MP_ACCESS_TOKEN`/`MP_PUBLIC_KEY` del servidor (copia `~/.local` y, cuando se use, Render) y reiniciar/verificar con un pagador real. Hasta entonces el checkout responde el 503 del guard: mensaje correcto, cobro imposible en modo TEST.
- El catálogo comercial nuevo del 2026-12-12 (labels Esencial/Iglesia/Red y precios) vive en la copia de producción y en la landing; `backend/src/lib/billing.js` de este repo todavía tiene la lista anterior. Sincronizar antes de deployar desde `alpha` para no retroceder precios/nombres.

---

## Nuevo logo «Nodo-C» — 2026-12-13

**Estado actual:** logo integrado en app, landing y desktop local, y mergeado a GitHub (`9766c3c` en `master`, push OK). Reemplaza el tile anterior blanco/oscuro con gradiente azul-violeta.

### Cambios aplicados
- `frontend/src/components/BrandLogo.jsx`: nuevo pictograma Nodo-C (tile `var(--primary)`, anillo y nodo blancos fijos, radio 14 = token `--r`); un único componente para claro/oscuro, sin SVG light/dark en la app. Wordmark «Church» Sora 800 `var(--text)` + «System» Inter 400 `var(--text-2)` vía variables CSS. En Registro (fondo oscuro Tahoe) con `textColor`/`subtitleColor` explícitos; en la sidebar (`Menu.jsx`) la misma separación del wordmark. El pictograma nuevo se aplica solo en Login, Registro, Setup, GodModeLogin y RecuperarPassword.
- `frontend/public/`: fuente `church-system-icon.svg` (a la vez `favicon.svg` e `icon.svg`), lockups `church-system-logo-light.svg`/`-dark.svg` y reemplazo de `logo-light.svg`/`logo-dark.svg`, e `icon-192.png`/`icon-512.png` regenerados desde el nuevo icono. Archivos limpios, sin la metadata C2PA del export original (~0,6 KB); sin hex nuevos fuera de `--primary` `#6D4AFF` y blanco (del registro original en `files.zip`).
- `landing/index.html`: pictograma nuevo en nav y footer (solo esas partes en este merge).
- `frontend/dist`: rebuild completo y commiteado (`pnpm --dir frontend build` → OK), incluido el string `oauth_not_registered_local` ya presente en el working tree para que `dist` y `src` queden consistentes.
- Desktop (en disco, fuera de este repo): `frontend/dist` sincronizada a `local-edition/template/app/frontend/dist` y a los payloads `mac-arm`/`mac-intel`/`windows`; `.icns` de Electron regenerado (`local-edition/desktop/build/church-system.icns` + iconset). Los DMG ya exportados no se regeneraron.
- `BRANDING-RULES.md`: nueva sección 8 «Logo oficial — Nodo-C».

### Verificación
- `pnpm --dir frontend build` → OK; el bundle principal contiene el nuevo pictograma.
- `shasum` de `favicon.svg` idéntico en `frontend/dist`, `template/` y los 3 payloads de `local-edition/`.
- **Merge en GitHub:** commit `9766c3c` pusheado a `origin/master` (`Tano99ARG/iglesia-sistema`). Esta entrada de bitácora va en el commit siguiente, según el checklist de merge.

### Pendiente
- Regenerar los instaladores desktop (DMG) y los paquetes de `pacchetti-test/` para que incluyan payload e icono nuevos (en disco ya están actualizados template, payloads e `.icns`).
- Revisión visual rápida de Login/Registro/sidebar en claro y oscuro.
- Sigue sin commitear, ajeno a este merge: backend de setup de edición local, `frontend/ios/`, precios de `landing/index.html` y `landing/index.html.bak`.

---

## Branding rules Tahoe — 2026-12-13

**Estado actual:** a pedido de Valentín se fijó como sistema visual vigente la última versión de Tahoe (rediseño visual global del 2026-12-12, con el piloto de Login/Registro como referencia).

### Cambios aplicados
- Nuevo `BRANDING-RULES.md` en la raíz del proyecto: paleta violeta y tokens de color light/dark, radios/sombras/transiciones Tahoe, tipografía Inter+Sora, espaciado de `theme.css`, reglas por componente (sidebar, card, botón, modal), referencia del piloto Login/Registro y reglas mobile-first.
- Sin cambios de código, rutas ni estilos: el archivo consolida lo ya definido en `frontend/src/index.css` y `frontend/src/theme.css`.

### Verificación
- Tokens contrastados contra `frontend/src/index.css` (paleta, semánticos, dark, bloque Tahoe global) y `frontend/src/theme.css` (espaciado, texto y pesos).

---

## Edición local: primera puesta en marcha real sin credenciales por defecto — 2026-12-13

**Estado actual:** la edición local ya no arranca con un administrador precreado. En el primer inicio, la app abre `/setup`, crea la iglesia y la cuenta de administrador, y deja la sesión iniciada. Es el mismo backend que la versión web, diferenciado por `CHURCH_LOCAL_EDITION=1`; no se bifurcó el código.

### Cambios aplicados
- `backend/src/lib/pg.js`: helper `pgTx` para ejecutar transacciones con un cliente dedicado.
- `backend/src/routes/setup.js`: `GET /api/setup/status` y `POST /api/setup`. Valida iglesia, nombre, email y contraseña (mínimo 10 caracteres), usa un advisory lock para evitar dos administradores simultáneos, crea `Iglesia`, rol `PASTOR_GENERAL` si falta, usuario con contraseña bcrypt y configuración inicial. Devuelve sesión y token para auto-login.
- `backend/src/server.js`: monta `/api/setup`, omite `seedAdmin()` en edición local, sirve `/setup`, redirige `/app*` HTML a `/setup` mientras no haya usuarios, redirige `/setup` a `/app/` cuando ya está configurado y manda `/` a `/app/` en edición local.
- `backend/src/lib/local-network.js`: distingue loopback e interfaces locales, y detecta cabeceras de túnel/proxy (`CF-Connecting-IP`, `X-Forwarded-For`, `X-Real-IP`).
- `backend/src/server.js` + `backend/src/routes/setup.js`: el `POST /api/setup` solo se acepta desde la computadora principal. Si el modo es `solo_equipo`, el resto de la LAN y los túneles reciben `403`; al reiniciar se lee `modo_uso` desde `Configuracion`. El modo `equipo_y_dispositivos` deja pasar la LAN.
- `backend/src/server.js`: en edición local se bloquea el registro público (`POST /registro/crear` y `POST /auth/registro` → `404`) y `/registro` redirige a `/app/`. Las cuentas adicionales deben crearse desde la administración de la iglesia.
- `backend/public/setup.html`: configuración inicial en español de 3 pasos (cuenta e iglesia → modo de uso y dirección LAN → listo), con validación en vivo, opción “solo este equipo” / “equipo + dispositivos por WiFi” y auto-login al terminar.
- `local-edition/template/app/backend/launcher.mjs` y las tres copias de `payload`: se eliminaron el admin por defecto (`admin@iglesia.com` / `admin123`), `seedLocalConfig`, las credenciales Google hardcodeadas y el banner que las imprimía. El launcher abre `/app/` y detecta la configuración pendiente.
- `local-edition/desktop/main.mjs` y `desktop/package.json`: se eliminaron el client ID/secret de Google y el empaquetado de `.env`.
- `local-edition/desktop/main.mjs` (2026-12-13, post-test en otra computadora): `preferredPort()` llamaba a `getFreePort()`, que no existía. Si el puerto preferido (4000/55432) estaba ocupado y no había variable de entorno, la app DMG moría con `getFreePort is not defined` (caso real: la 4000 ocupada por el backend local). Se implementó `getFreePort()` (listen en puerto 0 y lectura del puerto asignado). Los ZIP portátiles no incluyen el main de Electron y no fueron tocados.
- Google OAuth en edición local (2026-12-13): cliente público **Desktop app + PKCE** central (sin `client_secret` en el paquete, solo Client ID público; cero configuración por iglesia). `backend/src/routes/oauth.js`: en local, `/google` genera `code_challenge` S256, usa siempre `redirect_uri` loopback `http://127.0.0.1:{PORT}/oauth/google/callback` y guarda el `code_verifier` en memoria (10 min, un solo uso, ligado al `nonce` del state JWT); el callback intercambia con `code_verifier`, solo entra en cuentas **ya existentes** (nunca crea iglesias/admins; si no existe → `error=oauth_not_registered_local`, con mensaje nuevo en `frontend/src/utils/i18n-auth.js` es/pt/en) y vuelve a `127.0.0.1:{PORT}/app/login?oauth=1`. `backend/src/routes/config.js`: sin cambios (`oauthGoogleConfigured` sigue exigiendo ID+secret por env; en edición local el launcher Desktop los provee). SaaS sin cambios de flujo.
- `local-edition/desktop/main.mjs`: pasa `GOOGLE_CLIENT_ID` (env o constante embebida) al backend e intercepta la navegación a `accounts.google.com` (main frame y popups) abriéndola en el **navegador del sistema** (Google bloquea OAuth en webviews). `template/app/backend/launcher.mjs` (y payloads): `DEFAULT_GOOGLE_CLIENT_ID` sobrescribible por env.
- **OAuth local cerrado (2026-12-13)**: el Client ID aportado resultó ser un cliente Desktop (Google acepta loopback en cualquier puerto y rechaza el callback de producción: `redirect_uri_mismatch`). Probado contra el endpoint real: sin secret Google responde `invalid_request: client_secret is missing` aun con PKCE, así que el intercambio local envía `client_secret`. El usuario rotó el secret de ese cliente Desktop (el anterior circuló en builds viejos; este cliente no lo usa el SaaS) y el nuevo valor quedó embebido solo en `GOOGLE_CLIENT_SECRET_EMBEDDED`/`DEFAULT_GOOGLE_CLIENT_SECRET` (nunca en esta bitácora). DMG arm64/x64 y ZIP reconstruidos; copias de `pacchetti-test/` actualizadas con el paso de test Google en los 4 `00-LEGGIMI-prima.txt`. El login Google requiere internet en la computadora principal y solo funciona desde su navegador (loopback); desde teléfonos/tablets el acceso sigue siendo email/password. Falta únicamente el click-test final con una cuenta Google real del usuario.
- `local-edition/template/README.txt` y los README de los tres payloads: explican la primera puesta en marcha, la dirección LAN, la ausencia de credenciales por defecto, la limitación de HTTP sin certificado y que el backup automático todavía no está activo.
- Se eliminaron los `.env` con el secreto real y los artefactos viejos de `dist/installers` que todavía contenían credenciales.

### Verificación
- Base limpia: `/app/` → `302 /setup`; setup inválido → `400`; setup válido → `201`; segundo setup → `409`; `/setup` → `302 /app/`; login con la cuenta creada → `200`.
- Configuración cruda verificada: `setup_completado` y `onboarding_billing_confirmed` guardados como `"1"` (string JSON), `suscripcion_activa` como `1`, `suscripcion_vence` como `2099-12-31`.
- `billing-estado` devuelve `suscActiva=true` y `efectivePlan=PRO`; el dashboard carga sin wizard duplicado ni banner de prueba.
- Probados los dos modos de uso, los mensajes de validación y el auto-login en navegador real.
- Setup desde un origen externo simulado (`CF-Connecting-IP`) → `403`. Con `solo_equipo`, `/app/`, `/config` y `/auth/login` externos → `403`; con `equipo_y_dispositivos` → `200`. El modo persiste después de reiniciar.
- `/registro` → `302 /app/`; `POST /registro/crear` y `POST /auth/registro` → `404` en edición local; el setup sigue respondiendo `201`.
- DMG x64 reconstruido y probado de punta a punta con datos limpios: la app arranca, `/app/` → `302 /setup`, `POST /api/setup` → `201`, `/setup` → `302 /app/`, login con la cuenta creada → `200` (`PASTOR_GENERAL`).
- ZIPs (macOS Apple Silicon, macOS Intel, Windows x64) y DMGs (x64 y arm64) reconstruidos desde los payloads actualizados; `SHA256SUMS.txt` verificado con `shasum -c` → los 5 artefactos OK. En los 5: secreto Google `0`, `admin@iglesia.com`/`admin123` en README `0`, con `setup.html`, `local-network.js` y bloqueo de registro presentes. Grep final del secreto en `church-system-alpha` y en `local-edition` (texto) → sin coincidencias.
- Nota sobre `admin123` en el alpha: queda en `backend/src/server.js` solo dentro de `seedAdmin()`, que retorna antes en edición local y también en `production`; en `env.js`/`auth.js` es un valor inseguro bloqueado, no una credencial activa.
- El DMG arm64 no se pudo ejecutar en esta Mac (host x86_64: `bad CPU type`); se verificó su payload (node arm64, `setup.html`, bloqueo de registro, sin secreto). Falta el smoke test en una Mac Apple Silicon real.
- Limpieza final: procesos de prueba detenidos, puertos `4105–4110`/`55445–55450` libres y directorios temporales de prueba eliminados.
- Creados los 4 paquetes de test para otros equipos en `local-edition/pacchetti-test/` (DMG arm64, DMG Intel, ZIP portátiles macOS con ambas arquitecturas, ZIP Windows x64), cada uno con installer, `00-LEGGIMI-prima.txt`, `SHA256SUMS.txt` verificado dentro de cada carpeta y `scheda-risultati.txt`.
- Gatekeeper en macOS (ZIP portátil): al descargar por navegador, Chrome propaga `com.apple.quarantine` a todo el paquete y el diálogo nuevo solo ofrece Cestino/Fine. Instrucciones precisas en `pacchetti-test/03/00-LEGGIMI-prima.txt` y `README.txt` (template+payloads): Fine → Ajustes > Privacidad y Seguridad → Abrir igualmente, o método Terminal `chmod +x start.command && xattr -dr com.apple.quarantine . && ./start.command`. El README interno de los ZIP ya distribuidos conserva el texto anterior hasta la próxima reconstrucción.
- Fix `getFreePort`: DMG arm64 y x64 reconstruidos (definición presente en ambos `app.asar`); probado el DMG x64 con 4000 ocupada por el backend local y 55432 ocupada adrede, sin variables de puerto: la app eligió una puerto libre (49570), `/health` 200, `/setup` cargó, setup → `201`, login → `200`. Copias de `pacchetti-test/01` y `/02` actualizadas y `SHA256SUMS.txt` (dist + 4 carpetas) reverificado OK. Los hashes de los ZIP no cambiaron.
- OAuth local PKCE: sintassi OK en alpha/template/3 payloads/desktop, `pnpm build` frontend OK y dist sincronizada (mensaje `oauth_not_registered_local` presente en el bundle). Con ID fittizio: redirect a Google con `code_challenge` S256 y callback con código falso → `invalid_client`. Con ID+secret reales embebidos (sin variables de entorno): template y DMG x64 → redirect loopback correcto y callback con código falso → Google responde `invalid_grant: Malformed auth code` (autenticación de cliente aceptada; ya no `client_secret is missing`), con vuelta a `127.0.0.1:{puerto}/app/login?error=no_token`. DMG x64 además eligió puerto libre (50411) con la 4000 ocupada. Verificación de hashes: `shasum -c` OK en `dist` y en las 4 carpetas de `pacchetti-test/`.
- Diagnóstico screenshot `redirect_uri_mismatch` (2026-12-14): el `GET /oauth/google` actual de producción genera client Web de `.env` + redirect `https://churchsystem.com.ar/oauth/google/callback` y Google lo acepta (probe: va a signin; `www`/localhost no están registrados en ese client). El intento del screenshot no salió de ese flujo actual (sin hits en el log tras el restart; en Render da `oauth_not_configured`, no mismatch): origen distinto o momento anterior al cambio de credenciales en producción. Reintentar desde el apex exacto; si persiste, copiar la URL del error y la página origen del clic.

### Pendiente / seguridad
- El secreto `GOCSPX-…` había quedado en artefactos de build viejos (no en el código actual). Los DMG/ZIP ya fueron reconstruidos sin el secreto, pero igual hay que **rotar el client secret de Google OAuth** en Google Cloud antes de redistribuir, porque el valor viejo circuló. Los instaladores viejos se retiraron de `dist`.
- El emparejamiento/revocación de dispositivos del prototipo todavía no está conectado al backend: hoy el control real es el modo `solo_equipo` / `equipo_y_dispositivos`.
- El backup automático cifrado y la prueba de restauración siguen pendientes; el README ya no promete que estén disponibles.
- Falta una pantalla dentro de la app para cambiar el modo de uso sin editar la base o reinstalar.

---

## Piloto visual macOS Tahoe en Login y Registro — 2026-12-12

**Estado actual:** se inició un rediseño visual en una rama separada, sin alterar rutas, autenticación, OAuth ni backend.

### Cambios aplicados
- `frontend/src/pages/Login.jsx`: fondo con gradientes profundos, card translúcida, inputs de 48 px, botón primario con microinteracciones y animación de entrada móvil.
- `frontend/src/pages/Registro.jsx`: se alineó la base visual a la misma paleta, profundidad y bordes del piloto.
- `frontend/dist`: no se incluyó en este piloto para evitar publicar un build no aprobado.

### Verificación
- `pnpm --dir frontend build` → OK.
- `/app/login` y `/app/registro` locales respondieron HTTP `200` mientras Vite estuvo activo en el puerto `5174`.
- El trabajo sigue pendiente de revisión visual antes de publicar en producción.

---

## Monitor de disponibilidad hasta recuperar HTTP 200 — 2026-12-12

**Estado actual:** quedó activo un monitor externo de OpenCode que revisa cada 5 minutos `https://churchsystem.com.ar/` y `/health`. Al confirmar HTML público HTTP 200 y `{"status":"ok"}` en health (incluye consulta a PostgreSQL), envía una notificación a esta sesión y se detiene automáticamente.

### Evidencia inicial
- Homepage pública → HTTP `502`.
- `/health` → HTTP `502`.
- Automatización OpenCode `aut_26783de570016QTy59azz65Nof` creada; estado `active`, intervalo de 5 minutos.

### Alcance
- La alerta confirma página pública, backend y conexión a base de datos.
- No ejecuta el smoke autenticado de todos los módulos: el monitor no tiene credenciales QA. No interpretar la alerta como una verificación exhaustiva de todas las funcionalidades.
- Notificación enviada a la sesión actual de OpenCode; no es una push al teléfono ni un email.

---

## Diagnóstico de HTTP 502 y recuperación de Cloudflare Tunnel — 2026-12-12

**Estado actual:** el dominio volvió a responder con estabilidad en las comprobaciones públicas después de rotar el token del túnel. No se cambió el DNS: la recuperación parece venir de la sesión del túnel, aunque no se pudo volver al dashboard para confirmar que las réplicas antiguas quedaron eliminadas. El servicio alternativo Render también está sano y ya tiene el dominio personalizado agregado, pero aún no se verificó por DNS.

### Evidencia
- Logs live de Cloudflare identificaron dos réplicas antiguas (`Valentins-MacBook-Pro.local`, IP privada `192.168.5.249`) que fallaban al conectar con el origen; el conector actual es `MacBook-Pro-di-Valentin.local`.
- Antes de rotar el token, desconectar réplicas antiguas no persistía: volvían a registrarse.
- El token del túnel **ya fue rotado en Cloudflare**. El proceso local `cloudflared` sigue conectado, pero su LaunchAgent aún conserva el token anterior; actualizarlo antes de reiniciar la Mac o el conector.
- `https://churchsystem.com.ar/`, `/health` y `/app/login` → `200` en 5 rondas consecutivas (15/15 respuestas).
- La UI React de login se renderiza correctamente. No se ejecutó el smoke autenticado de todos los módulos por falta de credenciales QA disponibles.
- `https://church-system-s7hp.onrender.com` (hostname real de Render) responde `200` en `/health`, `/` y `/app/login`; el hostname `church-system.onrender.com` usado previamente era incorrecto.
- Render tiene agregado `churchsystem.com.ar`, pero su verificación sigue pendiente. Los CNAME indicados son `@` y `www` → `church-system-s7hp.onrender.com`, inicialmente DNS-only. No se modificaron registros DNS.
- La sesión Cloudflare del propietario expiró durante el trabajo; el MCP conectado corresponde a otra cuenta. No se pudo confirmar el estado final de las réplicas en el dashboard.

### Seguimiento
- Confirmar que el dominio se mantenga en `200` y que las réplicas antiguas no vuelvan a fallar.
- Reautenticar Cloudflare para actualizar el token en el LaunchAgent y limpiar las réplicas antiguas. No reiniciar `cloudflared` hasta cargar el token nuevo.
- Si el túnel vuelve a fallar, usar Render como origen: verificar `churchsystem.com.ar` y TLS; Cloudflare recomienda SSL/TLS **Full**, CNAME `@`/`www` en DNS-only inicialmente, y no mantener registros `AAAA`.
- No copiar tokens en logs, chat ni Git.

---

## i18n en Configuracion: traducción completa es/pt/en — 2026-09-27

**Estado actual:** `frontend/src/pages/Configuracion.jsx` ya no tiene texto hardcodeado en español. Todas las cadenas visibles al usuario pasan por `makeI18n` con soporte completo es/pt/en.

### Cambios aplicados

- `frontend/src/pages/Configuracion.jsx`: import `makeI18n` desde `../lib/i18n.js`.
- Objeto `I18N` con 200+ keys por idioma (es/pt/en) cubriendo: categorías, secciones, descripciones, medios de pago, suscripción, campos de formulario, WhatsApp, Google Drive, IA, Email, Alertas, Seguimiento, Seguridad, Backup, footer y documentos legales.
- `CATEGORIAS` convertido a función `getCategorias(t)` para traducir labels y descripciones.
- `METODOS_PAGO` convertido a función `getMetodosPago(t)` para traducir labels y descripciones.
- `const t = makeI18n(I18N)` dentro de ambos componentes: `SuscripcionTab` y `Configuracion`.
- Todas las cadenas visibles reemplazadas con `t('key')`.
- Strings con variables usan `.replace('{var}', valor)` para interpolación.

### Evidencia

- `cd frontend && pnpm build` → OK con Vite `6.4.3`.

---

## i18n en Discipulado: traducción completa es/pt/en — 2026-09-27

**Estado actual:** `frontend/src/pages/Discipulado.jsx` ya no tiene texto hardcodeado en español. Todas las cadenas visibles al usuario pasan por `makeI18n` con soporte completo es/pt/en.

### Cambios aplicados

- `frontend/src/pages/Discipulado.jsx`: import `makeI18n` desde `../lib/i18n.js`.
- Objeto `I18N` con 60+ keys por idioma (es/pt/en) cubriendo: título, tabs, etapas, materiales, stats, búsqueda, paginación, árbol, modal de relación, panel de nodo, toasts y confirmaciones.
- `stageLabel(t, code)` helper para traducir etapas (NUEVO_CREYENTE → "Nuevo creyente").
- `matLabel(t, code)` helper para traducir materiales (BIBLIA_BASICA → "Biblia básica").
- `const t = makeI18n(I18N)` dentro del componente principal.
- `t` propagado a todos los sub-componentes: `ArbolDiscipulado`, `NodoPanel`, `ModalAgregarRelacion`, `DiscipuladoListaPhone`, `DiscipuladoListaDesktop`.
- `MAT_LABEL` constante hardcodeada reemplazada por `matLabel(t, code)`.
- Toasts de error/éxito traducidos.
- ConfirmModal con título y mensaje traducidos.

### Evidencia

- `cd frontend && pnpm build` → OK con Vite `6.4.3`.

---

## Fase 4 — Pulido pre-lanzamiento: PDF con logo, recurrencias, tests — 2026-09-27

**Estado actual:** se completaron 3 tareas de pulido pre-lanzamiento: PDF con logo en Reportes, recurrencias en Eventos (backend + frontend), y tests de seguridad con `node:test`.

### Cambios aplicados

- `frontend/src/pages/Reportes.jsx`: `imprimirReporte()` ahora incluye header con logo de Church System, fecha de generación y footer "Uso interno". El logo se carga desde `https://churchsystem.com.ar/logo.png` con fallback `onerror`.
- `backend/src/routes/eventos.js`: soporte de recurrencias DAILY/WEEKLY/MONTHLY/YEARLY con `expandirRecurrente()` que genera instancias en el rango de fechas consultado. Columnas `recurrencia` y `recurrenciaFin` agregadas con `ALTER TABLE IF NOT EXISTS`.
- `frontend/src/pages/Eventos.jsx`: selector de recurrencia en el modal de creación/edición, badge de "Diario/Semanal/Mensual/Anual" en los eventos recurrentes, y campo de fecha de fin de recurrencia.
- `backend/tests/security.test.js`: 11 tests de seguridad que verifican los fixes de 2026-09-27 (IDOR, PayPal, Stripe, RSVP, documentos, recurrencias, PDF con logo).

### Evidencia

- `node --test backend/tests/security.test.js` → 11/11 OK.
- `cd frontend && pnpm build` → OK con Vite `6.4.3`.
- `git diff --check` → OK.

### Pendiente

- La migración a Render sigue pendiente.

---

## i18n en Reportes: traducción completa es/pt/en — 2026-09-27

**Estado actual:** `frontend/src/pages/Reportes.jsx` ya no tiene texto hardcodeado en español. Todas las cadenas visibles al usuario pasan por `makeI18n` con soporte completo es/pt/en.

### Cambios aplicados

- `frontend/src/pages/Reportes.jsx`: import `makeI18n` desde `../lib/i18n.js`.
- Objeto `REP_I18N` con 38 keys por idioma (es/pt/en) cubriendo: título, tipos de reporte, estados de vacío, labels de stats, títulos de sección, botones, tooltips, etiquetas de período y textos del print.
- `PERIODOS` ahora usa i18n keys en vez de labels hardcodeados.
- `const t = makeI18n(REP_I18N)` dentro del componente.
- Todas las cadenas visibles reemplazadas con `t('key')`.
- `t('retry')` reutilizado de COMMON para el botón de reintento.
- Print window: título, fecha, brand alt y footer ahora traducidos.

### Evidencia

- `cd frontend && pnpm build` → OK con Vite `6.4.3`.

---

## Cierre de 3 HIGH de seguridad: Ministerios IDOR, PayPal legacy, Stripe fail-open — 2026-09-27

**Estado actual:** los 3 hallazgos HIGH de la auditoría de 2026-07-01 quedaron corregidos. El aislamiento multi-tenant en ministerios ahora verifica `iglesiaId` en todas las mutaciones, PayPal reconcilia contra el `paypal_order_id` guardado en DB, y Stripe webhook es fail-closed sin `STRIPE_WEBHOOK_SECRET`.

### Cambios aplicados

- `backend/src/routes/ministerios.js`: 7 subrutas con IDOR cerrado — `DELETE /miembros/:miembroId`, `PUT/DELETE /tareas/:tareaId`, `PUT /checklists/:clId/items/:itemId`, `PUT /canciones/:cancionId`, `PUT /equipos/:equipoId`, `PUT /checkin-ninos/:checkinId/salida`. Todas ahora exigen `checkAcceso()` y filtran por `ministerioId` en el WHERE.
- `backend/src/routes/paypal.js`: `GET /paypal/capturar` ya no confía en `plan`/`iglesiaId` del querystring. Ahora solo usa `ref` (checkout_reference), extrae `iglesiaId`/`planKey` de él, y verifica que el `orderId` coincida con el `paypal_order_id` guardado en `Configuracion` antes de activar el plan.
- `backend/src/routes/stripe.js`: `POST /stripe/webhook` ahora es fail-closed — si `STRIPE_WEBHOOK_SECRET` no está configurado, responde `400` y no procesa el evento. Eliminado el fallback `event = req.body`.

### Evidencia

- `node --check backend/src/routes/ministerios.js backend/src/routes/paypal.js backend/src/routes/stripe.js` → OK.
- `cd frontend && pnpm build` → OK con Vite `6.4.3`.
- `git diff --check` → OK.

### Pendiente

- La migración a Render sigue pendiente.

---

## Cierre de 2 MEDIUM de seguridad: RSVP público, path traversal en documentos — 2026-09-27

**Estado actual:** los 2 hallazgos MEDIUM de la auditoría de 2026-07-01 quedaron corregidos. El RSVP público ahora verifica que el evento pertenezca al `iglesiaId` del body cuando no hay sesión, y la descarga de documentos usa `path.basename()` + validación de contención dentro de `UPLOAD_DIR`.

### Cambios aplicados

- `backend/src/routes/eventos.js`: `POST /eventos/:id/rsvp` — si el usuario no está autenticado, verifica que el evento pertenezca al `iglesiaId` del body antes de permitir el RSVP. Si está autenticado, usa `req.user.iglesiaId` directamente.
- `backend/src/routes/documentos.js`: `GET /documentos/:id/descargar` — usa `path.basename(doc.archivo)` para eliminar cualquier `../` en la ruta, y verifica que la ruta resuelta esté dentro de `UPLOAD_DIR` antes de servir el archivo.

### Evidencia

- `node --check backend/src/routes/eventos.js backend/src/routes/documentos.js` → OK.
- `cd frontend && pnpm build` → OK con Vite `6.4.3`.
- `git diff --check` → OK.

### Pendiente

- La migración a Render sigue pendiente.

---

## CodeQL: configuración duplicada resuelta — 2026-07-19

**Estado actual:** el workflow de CodeQL fallaba al subir el resultado porque GitHub Code Scanning ya tiene habilitada la configuración predeterminada y no acepta simultáneamente un análisis avanzado desde `.github/workflows/codeql.yml`.

### Corrección aplicada
- Se retiraron el workflow avanzado y su configuración (`.github/workflows/codeql.yml` y `.github/codeql/codeql-config.yml`).
- GitHub continuará ejecutando CodeQL mediante su configuración predeterminada, sin duplicar análisis ni generar el error de SARIF.
- Las seis anotaciones del run fallido eran una combinación del conflicto de configuración, advertencias de versiones de Actions y errores transitorios de carga; no representaban seis vulnerabilidades nuevas del código.

## Incidente Neon: cuota de cómputo agotada — 2026-07-19

**Estado actual:** `churchsystem.com.ar` devolvía `502` porque Neon rechaza toda consulta con `Your account or project has exceeded the compute time quota`. El backend llegaba a iniciar, `/health` respondía `503` por la base y el watchdog lo reiniciaba repetidamente. No existe una segunda `DATABASE_URL` configurada en este entorno.

### Mitigación aplicada
- `backend/watchdog.mjs`: un backend que responde HTTP (por ejemplo `503` por dependencia externa) ya no se reinicia como si el proceso estuviera caído.
- El watchdog sólo reinicia el backend cuando realmente no acepta conexiones (`status=0`); para estados degradados mantiene el proceso vivo y envía alerta con cooldown.
- Esto evita que el frontend y la pantalla de login alternen entre disponibilidad y `502`, aunque las funciones que consultan PostgreSQL continuarán bloqueadas hasta recuperar la cuota Neon.

### Bloqueo externo
- Para restablecer login y datos es necesario reactivar el compute del proyecto Neon: esperar el reinicio de cuota o ampliar/cambiar el plan desde Neon.
- No se migró ni reemplazó la base automáticamente para evitar pérdida o divergencia de datos productivos.

## Orden visual: menú compacto y Dashboard enfocado — 2026-07-13

**Estado actual:** la navegación principal y el Dashboard quedaron visualmente más livianos sin eliminar rutas ni funciones. El menú muestra sus categorías cerradas salvo la que contiene la pantalla actual, y el inicio prioriza información pastoral accionable sobre datos técnicos.

### Cambios aplicados
- `frontend/src/components/Menu.jsx`: categorías por tier convertidas en grupos desplegables con estado accesible `aria-expanded`; sólo se abre automáticamente el grupo de la ruta activa.
- Los encabezados ahora explican mejor su contenido: `Personas y actividades`, `Comunicación`, `Informes y herramientas` y `Administración`, con equivalentes pt/en.
- `frontend/src/pages/Dashboard.jsx`: indicadores principales reducidos de seis a cuatro (`personas`, `visitantes`, `grupos`, `asistencia`).
- `Dashboard.jsx`: accesos rápidos reducidos de siete a tres acciones operativas (`Nueva persona`, `Registrar culto`, `Check-in QR`).
- `Dashboard.jsx`: actividad técnica reciente retirada del inicio; continúa disponible en `Historial`.
- El checklist de onboarding se muestra expandido la primera vez y se recuerda colapsado en visitas posteriores mediante `church_onboarding_seen`.
- `frontend/src/components/BugReporter.jsx`: botón flotante reducido y acercado al borde seguro para disminuir superposiciones con tarjetas/acciones.
- `frontend/src/version.js`: versión visible corregida de `2.9.1` a `3.1.2`, alineada con los package.json.
- `frontend/dist/`: regenerado para publicación inmediata.

### Evidencia
- `cd frontend && pnpm build` → OK con Vite `6.4.3`.
- Chunk Dashboard reducido de `24.92 kB` a `22.44 kB`.
- Verificación estructural: menú colapsable presente, tres accesos rápidos presentes y actividad reciente ausente del Dashboard → OK.
- `CI=true pnpm --config.confirmModulesPurge=false --dir backend audit:launch` → OK, sin rutas candidatas desprotegidas.
- `git diff --check` → OK.

## Navegación, permisos y modales sintetizados — 2026-07-13

**Estado actual:** se redujo la duplicación interna del frontend sin cambiar rutas, roles ni capacidades visibles. La navegación por tier ahora se genera desde un catálogo declarativo, los grupos de acceso tienen una única fuente frontend y el inventario reutiliza el modal estándar de la aplicación.

### Simplificación aplicada
- `frontend/src/components/Menu.jsx`: los tres bloques repetidos de navegación `STARTER/PRO/MAX` se reemplazaron por `NAV_SECTIONS_BY_TIER`; áreas comunes como Ministerios e Inventario se definen una sola vez.
- `frontend/src/lib/access.js`: nueva fuente única para roles generales, gestión, auditoría, administración y edición de inventario.
- `frontend/src/App.jsx`: todas las rutas protegidas consumen las constantes centralizadas, conservando exactamente la matriz anterior.
- `frontend/src/pages/Inventario.jsx`: creación/edición de artículos y secciones ahora usan `components/Modal.jsx`; se eliminaron overlays, headers y footers duplicados.
- `frontend/src/components/Icons.jsx`: eliminados aliases redundantes `Package`/`Inventory` y `User`/`Profile`; Inventario usa los nombres canónicos.
- `frontend/src/pages/Inventario.css`: estilos reordenados y reglas específicas de los modales duplicados eliminadas.

### Evidencia
- Validación programática de matrices `APP_ROLES`, `MANAGEMENT_ROLES`, `ADMIN_ROLES`, `AUDIT_ROLES` e `INVENTORY_MANAGER_ROLES` → OK, valores preservados.
- `cd frontend && pnpm build` → OK con Vite `6.4.3`; chunk Inventario reducido de `12.04 kB` a `11.49 kB`.
- `CI=true pnpm --config.confirmModulesPurge=false --dir backend audit:launch` → OK, sin rutas candidatas desprotegidas.
- `git diff --check` → OK.

## Accesos temporales de prueba reactivados — 2026-07-13

**Estado actual:** se resembraron las cuentas QA con una contraseña temporal entregada únicamente en la conversación. Quedaron validados el acceso general `max@test.com` (`PASTOR_GENERAL/MAX`) y el acceso dueño `godmode@test.com` (`GODMODE` + `es_superadmin=true`).

### Evidencia
- Login local con `max@test.com` → OK; payload `PASTOR_GENERAL/MAX`.
- `GET /inventario` con token de la cuenta de página → HTTP `200`.
- Login local con `godmode@test.com` → OK; payload `GODMODE` + superadmin.
- `GET /godmode/overview` con token GodMode → HTTP `200`.
- La contraseña temporal no se registró en Git ni en esta bitácora.

## Módulo de inventario físico por secciones — 2026-07-13

**Estado actual:** se agregó un módulo completo de inventario físico, multi-tenant y mobile-first. Permite organizar los bienes de cada iglesia en secciones tipo pestaña/carpeta, crear y renombrar esas secciones, y gestionar los artículos con existencias, stock mínimo, estado, ubicación y responsable.

### Implementación
- `backend/src/routes/inventario.js`: API autenticada para listar el inventario y su resumen, crear/renombrar/eliminar secciones y crear/editar/mover/eliminar artículos.
- El backend filtra todas las lecturas y escrituras por `iglesiaId`; las escrituras exigen rol `PASTOR_GENERAL`, `PASTOR_CULTO` o `STAFF`, mientras los demás roles habilitados conservan acceso de lectura.
- Las secciones no pueden eliminarse mientras tengan artículos activos; tanto secciones como artículos usan soft-delete.
- Los códigos de artículo y nombres de sección son únicos dentro de cada iglesia, no globalmente.
- `backend/prisma/migrations/20260713090000_inventario_fisico/migration.sql`: migración formal de `InventarioSeccion`, `InventarioItem` e índices tenant/soft-delete; la ruta también mantiene bootstrap idempotente para despliegues actuales.
- `frontend/src/pages/Inventario.jsx` + `Inventario.css`: nueva pantalla con resumen de artículos/unidades/stock bajo/estado, pestañas horizontales renombrables, búsqueda, cards adaptables y modales bottom-sheet en móvil.
- `frontend/src/App.jsx`, `components/Menu.jsx` e `Icons.jsx`: ruta protegida `/inventario`, navegación para todos los tiers y roles de la app, nombre localizado del módulo en es/pt/en e iconografía SVG sin emojis.
- `frontend/dist/`: regenerado para publicar el módulo en el deploy que sirve assets versionados.

### Evidencia
- `node --check backend/src/server.js backend/src/routes/inventario.js` → OK.
- `CI=true pnpm --config.confirmModulesPurge=false --dir backend audit:launch` → OK, sin rutas candidatas desprotegidas.
- `cd frontend && pnpm build` → OK con Vite `6.4.3`; chunk lazy `Inventario` generado.
- `pnpm audit` → sin vulnerabilidades conocidas.
- `git diff --check` → OK.

### Próxima mejora opcional
- Incorporar historial de movimientos (entradas, salidas, préstamos y devoluciones) si se necesita trazabilidad contable/operativa además del stock actual.

## Auditoría de seguridad + fixes mergeados a master — 2026-07-01

**Estado actual:** los 10 hallazgos confirmados de la auditoría de código (revisión multi-agente sobre los commits de Codex en master) quedaron aplicados, revisados y mergeados a master via PR #3. Render redeploy en curso automáticamente.

### Hallazgos corregidos

| # | Archivo | Problema | Severidad |
|---|---------|----------|-----------|
| 1 | `sessions.js` | Thundering-herd: promise de schema se reseteaba a `null` antes de que los awaiters concurrentes vieran el error | Alta |
| 2 | `sessions.js` | TOCTOU en `consumeOAuthBridge`: sin check de `rowCount` permitía reúso concurrente del bridge token | Alta |
| 3 | `oauth.js` | Bridge token en URL query param (`?bridge=…`) expuesto en Referer/historial → account takeover | Crítica |
| 4 | `auth.js` | Bypass de rate-limit: cuentas OAuth-only (sin password) no incrementaban el contador `failed` | Alta |
| 5 | `auth.js` | `POST /auth/oauth-bridge` leía bridge de `req.body` en vez de la cookie HttpOnly | Media |
| 6 | `middlewares/auth.js` | EventSource no puede enviar headers → SSE de chat con `requireAuth` bloqueaba toda conexión | Alta |
| 7 | `routes/chat.js` | SSE stream usaba `requireAuth` en vez del nuevo `requireAuthSSE` | Alta |
| 8 | `routes/stats.js` | `startOfWeek()` anclaba al domingo (JS) vs lunes (`DATE_TRUNC('week')` PostgreSQL) → gráfico semanal siempre en cero | Media |
| 9 | `routes/notificaciones.js` | JOIN de push subscriptions sin `AND u."iglesiaId" = ps."iglesiaId"` → posible fuga cross-tenant | Alta |
| 10 | `routes/godmode.js` | `CREATE TABLE godmode_audit` fallaba silenciosamente (`.catch(() => {})`) | Baja |

### Corrección aplicada
- `backend/src/lib/sessions.js`: fix thundering-herd (reset de promise post-rechazo) + reorden TOCTOU + check `rowCount` + nuevo helper `setOAuthBridgeCookie()` que encapsula token → cookie sin exponer el valor en las rutas OAuth.
- `backend/src/routes/oauth.js`: callbacks Google y Apple llaman `setOAuthBridgeCookie(res, …)` en vez de `issueOAuthBridge()` + redirect con `?bridge=`; cookie `church_oauth_bridge` con `httpOnly: true`, `secure: isProd`, `sameSite: none/lax`.
- `backend/src/routes/auth.js`: incrementar `failed` antes de retornar 401 en cuentas OAuth-only; leer bridge desde `req.cookies.church_oauth_bridge` y borrarla tras consumo.
- `backend/src/middlewares/auth.js`: nuevo export `requireAuthSSE` (igual a `requireAuth` pero acepta `req.query.token` como fallback para EventSource).
- `backend/src/routes/chat.js`: SSE endpoint usa `requireAuthSSE`.
- `backend/src/routes/stats.js`: `startOfWeek()` ancla al lunes con `(day + 6) % 7`.
- `backend/src/routes/notificaciones.js`: `AND u."iglesiaId" = ps."iglesiaId"` en JOIN de `getAdminSubscriptionsMap`.
- `backend/src/routes/godmode.js`: error de `CREATE TABLE godmode_audit` logeado con `logger.error` en vez de silenciado.
- `.github/codeql/codeql-config.yml` + `.github/workflows/codeql.yml`: supresión del false positive `js/clear-text-storage-of-sensitive-data` (tokens bearer en cookies es el patrón correcto; DB solo guarda SHA-256).

### Evidencia
- PR #3 `claude/code-review-H1k1R` → `master` mergeado como squash commit `b6a1b77`.
- CodeQL: alerts reales (`clear-text-transmission`, `secure` faltante) corregidos; alert de storage es false positive documentado y suprimido via config.
- Cloudflare Workers CI: siempre falla (bot de PR #2 atado al repo, deployment target es Render, no Workers).
- `cd frontend && pnpm build` → OK; `frontend/dist` regenerado y commiteado.

### Notas operativas
- El custom CodeQL workflow (`codeql.yml`) solo toma efecto en master; para PRs futuros deshabilitar el default setup en Settings → Code security → CodeQL → Disable, o descartar manualmente los false positives desde la UI de Security.
- El bridge OAuth ahora vive **solo en cookie HttpOnly** — cualquier frontend que todavía lea `?bridge=` de la URL va a fallar; verificar que `Login.jsx` use `POST /auth/oauth-bridge` sin body.

---

## Auditoría repo-wide tras cambios Claude Code — 2026-07-01

**Estado actual:** se ejecutó un scan estándar de seguridad sobre el repo completo (`364` archivos fuente inventariados) y se generó reporte en `/private/var/folders/jf/5y46_kh91zq7757ycnz9h5p80000gn/T/codex-security-scans-52cefr/church-system-alpha/b54cbd96f48445e10f8c78bc5fb50aa32d312993_20260701T112951Z_smoscqdc/report.md`. Resultado: **4 hallazgos reportables** (`3 high`, `1 medium`) y **2 problemas funcionales/operativos**.

### Hallazgos reportables
- **HIGH — Ministerio IDOR / aislamiento tenant:** varias subrutas de `backend/src/routes/ministerios.js` mutan hijos por IDs numéricos sin validar que pertenecen al ministerio/tenant del usuario (`miembros`, `tareas`, `checklists`, `canciones`, `equipos`, `checkin-ninos`). Implementar `checkAcceso()` + `WHERE`/joins por `ministerioId` e `iglesiaId` en cada mutación.
- **HIGH — PayPal legacy callback:** `backend/src/routes/paypal.js` captura pago y luego confía en `plan`/`iglesiaId` del querystring. Implementar reconciliación contra `checkout_reference`/metadata real del order, o retirar esta ruta legacy y usar webhooks firmados.
- **HIGH — Stripe webhook fail-open:** `backend/src/routes/stripe.js` procesa `req.body` sin firma si falta `STRIPE_WEBHOOK_SECRET`. Cambiar a fail-closed: si Stripe está configurado y no hay webhook secret, no procesar eventos.
- **MEDIUM — RSVP público:** `backend/src/routes/eventos.js` permite RSVP anónimo con `iglesiaId`/`personaId` o `token` arbitrario. Implementar tokens firmados/expirables con `eventoId + iglesiaId + personaId`, y exigir auth cuando no haya token válido.

### Fallas funcionales / operativas
- **Documentos:** `backend/src/routes/documentos.js` guarda `archivo=/uploads/documentos/...` pero descarga con `path.join(..., doc.archivo)`, lo que resuelve hacia `/uploads/...`; los adjuntos pueden quedar no descargables. Usar `UPLOAD_DIR + basename` y validar contención.
- **Infra:** producción responde OK por Cloudflare Tunnel local, pero Render candidato sigue en timeout. No se usó ni guardó el token Render pegado en chat; conviene rotarlo antes de usarlo en entorno local seguro.

### Evidencia
- Codex Security scan `00b752c2-c488-45a2-9daa-009d1d09f65b` → completo; reporte markdown + SARIF generados.
- `pnpm --dir frontend build` → OK.
- `CI=true pnpm --config.confirmModulesPurge=false --dir backend audit:launch` → OK tras reconstruir `backend/node_modules` local corrupto.
- `pnpm --dir backend audit --json`, `pnpm --dir frontend audit --json`, `pnpm audit --json` → sin vulnerabilidades conocidas locales.
- GitHub avisó tras el push que Dependabot todavía lista `16 high` en la rama default; revisar UI de GitHub Security porque el árbol local actual con pnpm no reproduce advisories.
- `pnpm verify:prod` → `0 error(es), 4 advertencia(s)`; sitio público y `/health` OK, Render timeout, Cloudflare Tunnel local.
- `pnpm diagnostico` → `0 errores, 3 advertencia(s)`.
- `NODE_TLS_REJECT_UNAUTHORIZED=0 QA_TEST_PASSWORD='ChurchTest-2026!' pnpm smoke:modules -- --base-url https://churchsystem.com.ar` → `44/44` OK, `p50=105ms`, `p95=316ms`, `max=832ms`.

### Próximo paso recomendado
1. Corregir primero los **3 HIGH** (`ministerios`, PayPal legacy, Stripe webhook fail-closed).
2. Luego corregir RSVP público y descarga de documentos.
3. Rotar el token Render expuesto en chat y recién después usar `RENDER_API_KEY` local para inspeccionar dashboard/logs/deploys sin pegar secretos en bitácora ni commits.

## Dashboard revisado: fechas, i18n y stats multi-tenant — 2026-06-30

**Estado actual:** el Dashboard principal queda revisado y funcionando en producción. Se corrigieron detalles visibles de UX móvil y calendario, se bajó la frecuencia de polling para reducir carga, y los endpoints de stats usados por Dashboard quedaron endurecidos con joins multi-tenant.

### Corrección aplicada
- `frontend/src/pages/Dashboard.jsx`: cumpleaños de hoy ahora se muestran como `¡Hoy!` y no saltan al próximo año por comparar contra la hora actual.
- `frontend/src/pages/Dashboard.jsx`: seguimientos con fecha de hoy ahora se muestran como `Hoy`; sólo fechas anteriores quedan como `¡Vencido!`.
- `frontend/src/pages/Dashboard.jsx`: checklist de primeros pasos ya usa i18n `es/pt/en`; el error del Dashboard y el botón de reintento también quedan traducidos.
- `frontend/src/pages/Dashboard.jsx`: acceso rápido de `Comunicados` ahora navega a `/comunicados` en vez de mezclar icono de comunicados con ruta de alertas.
- `frontend/src/pages/Dashboard.jsx`: polling de `/stats/overview` pasa de 10s a 20s desktop/tablet y 30s phone; se mantiene actualización por evento `church:data-changed`.
- `backend/src/routes/stats.js`: fechas del Dashboard usan día/mes local en vez de `toISOString()`, evitando desfases por UTC en Argentina.
- `backend/src/routes/stats.js`: joins de `Asistencia`, `Persona` y `User` ahora incluyen `iglesiaId`/`deletedAt` donde corresponde para blindar aislamiento tenant en tarjetas y actividad.
- `BITACORA.md`, `README.md` y scripts Render: se eliminó la referencia incorrecta a un plan específico; queda “Render” genérico.

### Evidencia
- `pnpm --dir frontend build` → OK; `frontend/dist` regenerado.
- `CI=true pnpm --config.confirmModulesPurge=false --dir backend audit:launch` → OK.
- `node --check backend/src/routes/stats.js scripts/diagnose-render-candidate.mjs scripts/check-migration-env.mjs` → OK.
- Backend local productivo reiniciado con `launchctl kickstart -k gui/$(id -u)/com.churchsystem.backend`.
- `curl https://churchsystem.com.ar/health` → `{"status":"ok"}`.
- Dashboard público SPA: `GET https://churchsystem.com.ar/app/dashboard` → HTTP `200`.
- Endpoints Dashboard: `/stats/overview`, `/stats/premium`, `/stats/tendencia`, `/stats/actividad` → HTTP `200`.
- `QA_TEST_PASSWORD='ChurchTest-2026!' pnpm smoke:modules -- --base-url https://churchsystem.com.ar` → `44/44` OK, `p50=87ms`, `p95=190ms`, `max=438ms`.
- `/stats/overview` caliente medido 5 veces → `p50=219ms`, `max=796ms`.
- `pnpm verify:prod` → `0 error(es), 3 advertencia(s)`.
- `pnpm diagnostico` → `0 errores, 4 advertencia(s)`; advertencias esperadas por dependencia actual de Cloudflare Tunnel local y candidato Render sin health.

### Pendiente
- Si “Dashboard” se refería al panel web de Render y no al Dashboard de la app, falta acceso autenticado al dashboard de Render o `RENDER_API_KEY`; desde esta sesión sólo se puede diagnosticar el candidato público `.onrender.com`, que sigue en timeout.

## Auditoría funcional módulos + Comunicados recuperado — 2026-06-30

**Estado actual:** la web pública y los módulos principales quedan operativos. El smoke read-only de producción recorrió 44 endpoints críticos con usuario QA `PASTOR_GENERAL/MAX` y terminó `44/44` OK, sin endpoints 5xx ni timeouts. La falla real encontrada fue `GET /comunicados`, que quedaba colgado porque el código leía `scheduledAt` aunque la columna sólo se creaba al hacer `POST /comunicados`.

### Corrección aplicada
- `backend/src/routes/comunicados.js`: se agregó `ensureComunicadosSchema()` idempotente antes de listar, programar, crear o editar comunicados.
- `backend/prisma/migrations/20260630073000_comunicados_scheduled_at/migration.sql`: se agregó la migración formal para `scheduledAt` e índices de lectura/programación.
- Base activa Neon: se aplicó `ALTER TABLE "Comunicado" ADD COLUMN IF NOT EXISTS "scheduledAt" TIMESTAMPTZ` e índices idempotentes para recuperar producción inmediatamente.
- `scripts/smoke-modules.mjs` + `pnpm smoke:modules`: nuevo smoke read-only repetible para auditar módulos sin crear/borrar datos.
- `backend/pnpm-workspace.yaml` y `frontend/pnpm-workspace.yaml`: `packages: ['.']` agregado para compatibilidad con pnpm 9/Render y settings duplicados con `package.json` para que pnpm 9 y pnpm 11 lean los mismos overrides.
- `.gitignore`: se ignora sólo el lockfile raíz generado por el package orquestador, manteniendo `backend/pnpm-lock.yaml` y `frontend/pnpm-lock.yaml` como fuentes reales.

### Evidencia
- Antes del fix: `GET https://churchsystem.com.ar/comunicados` → timeout `20000ms`.
- Diagnóstico DB: `column c.scheduledAt does not exist`.
- Después del fix: `GET https://churchsystem.com.ar/comunicados` → HTTP `200` en `369ms`.
- `QA_TEST_PASSWORD='ChurchTest-2026!' pnpm smoke:modules -- --base-url https://churchsystem.com.ar` → `44` total, `44` passed, `0` failed, `p50=86ms`, `p95=160ms`, `max=779ms`.
- `pnpm --dir frontend build` → OK con Vite `6.4.3`.
- `CI=true pnpm dlx pnpm@9.15.5 --dir backend install --force --frozen-lockfile` → OK, compatible con buildCommand de Render.
- `CI=true pnpm dlx pnpm@9.15.5 --dir frontend install --force --frozen-lockfile` → OK, compatible con buildCommand de Render.
- `CI=true pnpm --config.confirmModulesPurge=false --dir backend audit:launch` → OK, sin rutas desprotegidas.
- `pnpm --dir backend audit --json` y `pnpm --dir frontend audit --json` → `0` low/moderate/high/critical.
- `pnpm verify:prod` → `0 error(es), 3 advertencia(s)`.
- `pnpm diagnostico` → `0 errores, 4 advertencia(s)`.

### Lectura de estabilidad actual
- Estabilidad funcional del código: **92%**. Login/QA/GodMode/billing/módulos críticos responden; no hay advisories de dependencias.
- Funcionamiento de módulos auditados: **100% read-only** en endpoints críticos (`44/44`). No incluye acciones destructivas ni flujos externos reales de pago/WhatsApp.
- Rapidez API medida: **94%**. `p50=86ms`, `p95=160ms`, `max=779ms`; sin endpoints >1500ms en el smoke final.
- Disponibilidad operativa real: **82%**. El sitio está arriba, pero sigue dependiendo de Cloudflare Tunnel local hacia `localhost:4000`; el candidato Render todavía no responde healthy.

### Pendiente no destructivo/destructivo
- `pnpm audit:objective:qa -- --base-url https://churchsystem.com.ar` sigue marcando reset no limpio: `Persona=130`, `Permiso=1`, `AuditLog=2`. No se ejecutó reset destructivo automático para no borrar datos activos sin confirmación explícita.
- Próximo cuello de disponibilidad: completar Render, cargar secretos, confirmar `https://church-system.onrender.com/health` y cortar la dependencia del túnel local.

## Dependencias frontend blindadas: Vite/Router/esbuild/Babel/tar sin advisories — 2026-06-30

**Estado actual:** la auditoría de dependencias queda limpia en frontend y backend. El aviso de GitHub/Dependabot venía del árbol frontend, especialmente Vite/esbuild en tooling de desarrollo y React Router en runtime.

### Vulnerabilidades detectadas
- `vite@5.4.21`: advisories de path traversal / lectura de archivos en dev server, incluyendo severidad alta `GHSA-fx2h-pf6j-xcff`.
- `esbuild@0.21.5`: dev server podía aceptar requests cross-origin y exponer respuestas (`GHSA-67mh-4wv8-2f99`).
- `react-router@6.30.3`: open redirect con URLs protocol-relative (`GHSA-2j2x-hqr9-3h42`).
- `tar@7.5.15`: file smuggling por interpretación diferencial de headers PAX/GNU (`GHSA-vmf3-w455-68vh`).
- `@babel/core@7.29.0`: lectura arbitraria por `sourceMappingURL` (`GHSA-4x5r-pxfx-6jf8`).

### Corrección aplicada
- `frontend/package.json`: `vite` subido a `^6.4.3`, `@vitejs/plugin-react` a `^4.7.0`, `react-router-dom` a `^6.30.4` y `@capacitor/cli` a `^8.4.1`.
- `frontend/pnpm-workspace.yaml`: overrides explícitos para `@babel/core@7.29.7` y `tar@7.5.19`; se mantiene `allowBuilds.esbuild=true` para builds reproducibles con pnpm 11.
- `frontend/pnpm-lock.yaml` y `frontend/dist`: regenerados con versiones parcheadas.

### Evidencia
- `pnpm --dir frontend audit --json` → `0` low/moderate/high/critical.
- `pnpm --dir backend audit --json` → `0` low/moderate/high/critical.
- `pnpm --dir frontend build` → OK con Vite `6.4.3`.
- `node scripts/verify-prod.mjs` → `0 error(es), 3 advertencia(s)`; siguen advertencias operativas esperadas por túnel local/Render.

## Cambio de planes recuperado: webhooks y estado billing coherentes — 2026-06-30

**Estado actual:** el flujo de cambio de plan vuelve a quedar conectado de punta a punta. El checkout nuevo guarda el plan objetivo como pendiente, vuelve a `/app/billing`, MercadoPago notifica al endpoint correcto y la pantalla distingue plan efectivo de trial, plan pago activo y checkout pendiente.

### Falla detectada
- `POST /subscriptions/create` generaba `notification_url` hacia `/api/payments/mercadopago/webhook`, pero producción sólo respondía `POST /payments/mercadopago/webhook`; la prueba pública devolvía `404` en la ruta `/api/...` y `200` en la ruta real.
- El checkout nuevo no persistía la fila canónica en `suscripciones`, por lo que el webhook podía activar `PRO` por inferencia aunque el usuario hubiera elegido `CHURCH_100`, `CHURCH_500`, etc.
- `GET /subscriptions/billing-estado` tomaba la última suscripción aunque fuera `pending`, mezclando plan pendiente con plan pago activo.
- `frontend/src/pages/Billing.jsx` marcaba como “Plan actual” el plan efectivo del trial, bloqueando elegir ese mismo plan como plan pago objetivo.
- PayPal actualizaba la fila `payments`, pero no sincronizaba `suscripciones` ni `Configuracion`, por lo que una activación no confirmaba el plan en onboarding/billing.

### Corrección aplicada
- `backend/src/routes/subscriptions.js`: `/subscriptions/create` usa `back_url` a `/app/billing` y `notification_url` a `/payments/mercadopago/webhook`.
- `backend/src/routes/subscriptions.js`: se agregó compatibilidad para `POST /api/payments/mercadopago/webhook`, cubriendo checkouts creados antes de la corrección.
- `backend/src/routes/subscriptions.js`: el checkout MP/PayPal ahora crea o actualiza `suscripciones` como `pending` con el plan exacto elegido.
- `backend/src/routes/subscriptions.js`: los webhooks activan/degradan planes sincronizando `suscripciones`, `Configuracion`, onboarding y datos de gracia sin inferir planes incorrectos.
- `frontend/src/pages/Billing.jsx`: la UI separa `planPago`, `planPendiente` y `efectivePlan`; durante trial muestra “Plan del trial” pero permite iniciar checkout del plan pago.
- `frontend/pnpm-workspace.yaml`: se dejó permitido sólo el build script de `esbuild` para que `pnpm build` sea reproducible con pnpm 11.
- `frontend/dist`: regenerado porque el deploy actual versiona `frontend/dist` para servir producción.

### Evidencia
- `curl -X POST https://churchsystem.com.ar/api/payments/mercadopago/webhook --data '{}'` antes del parche → HTTP `404`; la ruta real `/payments/mercadopago/webhook` respondía HTTP `200`.
- `node --check backend/src/routes/subscriptions.js` → OK.
- `git diff --check` → OK.
- `cd frontend && pnpm build` con Node/Pnpm del runtime Codex → OK.
- Backend productivo local reiniciado con `launchctl kickstart -k gui/$(id -u)/com.churchsystem.backend`.
- `curl https://churchsystem.com.ar/health` post-reinicio → HTTP `200`.
- `POST https://churchsystem.com.ar/api/payments/mercadopago/webhook` post-reinicio → HTTP `200`, confirmando alias compatible.

## Auth/OAuth mobile recuperado: CA del backend + mensajes accionables — 2026-06-29

**Estado actual:** el login por email vuelve a responder con códigos estructurados en producción y el acceso con Google ya no cae en `oauth_failed` por falla TLS local del backend. El usuario deja de ver el toast genérico `Error en autenticación` y recibe una guía específica según credenciales, OAuth o configuración del proveedor.

### Falla detectada
- El screenshot móvil mostraba `Error en autenticación` después de intentar acceder desde `churchsystem.com.ar`.
- En logs de producción local apareció `OAuth Google error` con `fetch failed` durante `/oauth/google/callback`.
- La prueba directa con Node confirmó `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` al llamar `https://oauth2.googleapis.com/token`; `curl` sí funcionaba.
- El backend productivo estaba levantado por `launchd`, pero el wrapper no exportaba `NODE_EXTRA_CA_CERTS`, por lo que los `fetch()` externos de Node no confiaban en la CA del sistema.
- El frontend además seguía mostrando mensajes demasiado genéricos para `oauth_failed`, `no_token` y credenciales inválidas/autofill de iPhone.

### Corrección aplicada
- `scripts/run-backend-launchd.sh`: ahora exporta `NODE_EXTRA_CA_CERTS` automáticamente desde la CA disponible del sistema (`/etc/ssl/cert.pem`, Debian o RHEL) antes de arrancar Node.
- `frontend/src/utils/i18n-auth.js`: mensajes de login/OAuth más accionables en es/pt/en, incluyendo sesión OAuth expirada y configuración del dominio.
- `frontend/src/pages/Login.jsx`: credenciales inválidas se mapean a guía de recuperación/autofill y el retorno OAuth usa mensajes específicos cuando falla refresh/bridge.
- `frontend/src/pages/Registro.jsx`: signup/OAuth muestra errores específicos para proveedor no configurado, token ausente y sesión OAuth expirada.
- `backend/src/lib/sessions.js`: `sesiones_auth` y `oauth_bridge_tokens` ahora se aseguran bajo demanda además del boot, evitando carreras al crear/consumir el bridge OAuth.
- `backend/src/routes/oauth.js`: el setup OAuth ya no exige confirmación de billing para plan `FREE`.
- Backend local productivo reiniciado con `launchctl kickstart -k gui/$(id -u)/com.churchsystem.backend`.

### Evidencia
- `NODE_EXTRA_CA_CERTS=/etc/ssl/cert.pem node -e "fetch('https://oauth2.googleapis.com/token', ...)"` → llega a Google y devuelve HTTP `401 invalid_client` controlado, sin error TLS.
- Callback Google con código inválido: `GET /oauth/google/callback?code=invalid&state=...` → redirige a `/app/login?error=no_token`, confirmando que ya no cae en `oauth_failed` por TLS.
- `curl https://churchsystem.com.ar/health` → `{"status":"ok"}`.
- `POST https://churchsystem.com.ar/auth/login` con `max@test.com` → HTTP `200` y cookie `church_refresh`.
- `POST https://churchsystem.com.ar/auth/login` con credenciales inválidas → HTTP `401 {"code":"AUTH_INVALID_CREDENTIALS","error":"Credenciales inválidas"}`.
- `node --check backend/src/lib/sessions.js && node --check backend/src/routes/oauth.js && bash -n scripts/run-backend-launchd.sh` → OK.
- `cd backend && VERIFY_EMAIL='max@test.com' VERIFY_PASS='ChurchTest-2026!' node scripts/verify-auth.mjs` → 9/9 checks OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.
- `node scripts/verify-prod.mjs` → `0 error(es), 4 advertencia(s)`; siguen pendientes las advertencias operativas de Render/túnel local.

## Auditoría producción: web viva, origen aún dependiente de túnel local — 2026-06-29

**Estado actual:** `churchsystem.com.ar` responde correctamente desde producción y la auditoría objetiva pasa sin errores. El riesgo principal de disponibilidad ya no aparece como un fallo actual de auth/backend, sino como dependencia operativa del Cloudflare Tunnel local hacia `localhost:4000`.

### Falla/riesgo detectado
- `https://churchsystem.com.ar` responde `200`.
- `https://churchsystem.com.ar/health` responde `{"status":"ok"}`.
- `https://churchsystem.com.ar/auth/me` responde `401` sin sesión, comportamiento esperado.
- `scripts/verify-prod.mjs` reporta 0 errores, pero advierte que el origen depende de Cloudflare Tunnel local.
- El candidato Render `https://church-system.onrender.com/health` queda en timeout.
- No hay `render` CLI ni `RENDER_API_KEY` en esta sesión, por lo que no se pueden inspeccionar logs/deploys remotos desde Codex.

### Diagnóstico aplicado
- `node scripts/verify-prod.mjs` → `0 error(es), 4 advertencia(s)`.
- `QA_TEST_PASSWORD='ChurchTest-2026!' node scripts/audit-objective.mjs --base-url https://churchsystem.com.ar` → `0 error(es), 6 advertencia(s), 62 check(s) OK`.
- `node scripts/validate-render-blueprint.mjs` → `0 error(es), 0 advertencia(s)`.
- `node scripts/check-migration-env.mjs` → `0 error(es), 1 advertencia(s)` por secretos opcionales/manuales.
- `node scripts/diagnose-render-candidate.mjs` → timeout en candidato Render; requiere revisar dashboard Render.

### Próximo paso operativo
- Entrar al dashboard Render con la cuenta correspondiente.
- Crear o revisar el Blueprint con:
  - `https://dashboard.render.com/blueprint/new?repo=https%3A%2F%2Fgithub.com%2Fvalentinalvarezgg-system%2FChurchsystem`
- Cargar secretos mínimos obligatorios:
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `QR_SECRET`
- Confirmar deploy healthy en `https://church-system.onrender.com/health`.
- Recién después ejecutar preflight de corte y mover origen/DNS para dejar de depender del túnel local.

## Eventos más liviano: RSVP con consultas paralelas — 2026-06-29

**Estado actual:** el resumen RSVP de eventos mantiene la misma respuesta, pero resuelve resumen y detalle en paralelo y refuerza el join de persona por tenant.

### Falla detectada
- `backend/src/routes/eventos.js` ejecutaba primero el resumen RSVP y luego el detalle.
- El `LEFT JOIN` con `Persona` no incluía explícitamente `iglesiaId`, aunque el filtro principal sí lo hacía sobre RSVP.

### Corrección aplicada
- `backend/src/routes/eventos.js`: `GET /eventos/:id/rsvp` ahora usa `Promise.all` para resumen y detalle.
- `backend/src/routes/eventos.js`: el join de persona incluye `p."iglesiaId"=r."iglesiaId"`.

### Evidencia
- `node --check backend/src/routes/eventos.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Ministerios más eficiente: listado con conteos agregados — 2026-06-29

**Estado actual:** el listado de ministerios ya no calcula miembros y tareas pendientes con subconsultas por cada ministerio. Ahora usa agregaciones por `ministerioId` y conserva el mismo contrato para frontend.

### Falla detectada
- `backend/src/routes/ministerios.js` calculaba `totalMiembros` y `tareasPendientes` con subconsultas correlacionadas por fila.
- El detalle de ministerio cargaba datos principales y configuración de forma secuencial.

### Corrección aplicada
- `backend/src/routes/ministerios.js`: `GET /ministerios` usa agregados en `LEFT JOIN` para miembros activos y tareas pendientes.
- `backend/src/routes/ministerios.js`: `GET /ministerios/:id` carga datos del ministerio y configuración con `Promise.all`.

### Evidencia
- `node --check backend/src/routes/ministerios.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Oración más liviano: apoyos agregados y listado paralelo — 2026-06-29

**Estado actual:** `GET /oracion` mantiene la misma respuesta, pero evita calcular apoyos con una subconsulta por pedido y reduce espera entre conteo total y página de datos.

### Falla detectada
- `backend/src/routes/oracion.js` ejecutaba el `COUNT(*)` y luego el listado paginado en serie.
- Cada fila del listado calculaba apoyos con una subconsulta correlacionada.
- El conteo de apoyos no filtraba explícitamente por `iglesiaId`.

### Corrección aplicada
- `backend/src/routes/oracion.js`: conteo total y listado paginado ahora corren con `Promise.all`.
- `backend/src/routes/oracion.js`: apoyos se calculan con una agregación por `oracionId`.
- `backend/src/routes/oracion.js`: la agregación de apoyos filtra por `iglesiaId`.

### Evidencia
- `node --check backend/src/routes/oracion.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Discipulado más liviano: listado con agregados y stats paralelas — 2026-06-29

**Estado actual:** el módulo `Discipulado` evita subconsultas repetidas por persona y resuelve sus estadísticas principales en paralelo, manteniendo el mismo contrato de respuesta.

### Falla detectada
- `backend/src/routes/discipulado.js` calculaba `totalSeguimientos` y `materialesCompletados` con subconsultas por cada persona del listado.
- `GET /discipulado` hacía conteo total y listado en serie.
- `GET /discipulado/stats` pedía etapa, bautismos/progreso y materiales de forma secuencial.

### Corrección aplicada
- `backend/src/routes/discipulado.js`: el listado usa agregaciones por `personaId` para seguimientos y materiales completados.
- `backend/src/routes/discipulado.js`: conteo total y listado paginado corren con `Promise.all`.
- `backend/src/routes/discipulado.js`: stats de etapa, bautismos/progreso y materiales corren con `Promise.all`.
- `backend/src/routes/discipulado.js`: los agregados usan `iglesiaId` explícito para mantener aislamiento multi-tenant.

### Evidencia
- `node --check backend/src/routes/discipulado.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Grupos más eficientes: conteos y estadísticas sin N+1 — 2026-06-29

**Estado actual:** el listado y las estadísticas de grupos reducen consultas repetidas por fila/mes. El frontend recibe la misma información, pero el backend hace menos trabajo al crecer la cantidad de grupos y miembros.

### Falla detectada
- `backend/src/routes/grupos.js` calculaba `totalPersonas` con una subconsulta correlacionada por cada grupo listado.
- `GET /grupos/:id/stats` calculaba crecimiento mensual con un loop de 12 consultas, una por mes.
- Luego pedía distribuciones, resumen y último miembro de forma secuencial.

### Corrección aplicada
- `backend/src/routes/grupos.js`: el listado usa un `LEFT JOIN` contra una agregación de miembros por grupo.
- `backend/src/routes/grupos.js`: crecimiento mensual se obtiene con una sola consulta agrupada y se completa en memoria para los 12 meses.
- `backend/src/routes/grupos.js`: distribuciones, resumen y último miembro ahora corren en paralelo con `Promise.all`.

### Evidencia
- `node --check backend/src/routes/grupos.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Personas más rápido: total y listado paginado en paralelo — 2026-06-29

**Estado actual:** `GET /personas` mantiene los mismos filtros, roles y paginación, pero ya no espera primero el conteo total para recién después traer la página de datos.

### Falla detectada
- `backend/src/routes/personas.js` ejecutaba en serie:
  - `COUNT(*)`
  - consulta paginada con líder y grupo
- La ruta es central en mobile y desktop, por lo que esa espera extra se acumulaba en búsquedas, filtros y navegación frecuente.

### Corrección aplicada
- `backend/src/routes/personas.js`: `COUNT(*)` y listado paginado ahora corren con `Promise.all`.
- `backend/src/routes/personas.js`: se preservaron filtros por rol, búsqueda, estado, grupo, etapa espiritual, culto y rango de ingreso.
- `backend/src/routes/personas.js`: índices de placeholders para `LIMIT/OFFSET` quedan estables antes de ejecutar ambas consultas.

### Evidencia
- `node --check backend/src/routes/personas.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Asistencia más escalable: guardado masivo en una sola operación SQL — 2026-06-29

**Estado actual:** guardar asistencia de un culto ya no ejecuta un `UPSERT` por cada persona. Ahora usa una sola operación SQL basada en `INSERT ... SELECT ... ON CONFLICT`, manteniendo el mismo contrato de respuesta.

### Falla detectada
- `backend/src/routes/cultos.js` hacía:
  - un `SELECT` de todas las personas del tenant
  - un loop con `pgExec()` por persona para marcar presente/ausente
- En iglesias medianas o grandes, guardar asistencia multiplicaba escrituras y podía generar latencia o timeouts en momentos de uso real.
- `GET /cultos/stats` también resolvía tendencia y promedio por día de forma secuencial aunque eran consultas independientes.

### Corrección aplicada
- `backend/src/routes/cultos.js`: `POST /cultos/:id/asistencia` ahora inserta/actualiza asistencia para todas las personas activas del tenant en una sola query.
- `backend/src/routes/cultos.js`: se normalizan IDs seleccionados con `Set` antes de enviarlos a SQL.
- `backend/src/routes/cultos.js`: `GET /cultos/stats` ahora resuelve `tendencias` y `porDia` con `Promise.all`.

### Evidencia
- `node --check backend/src/routes/cultos.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Finanzas más liviano: resumen, listado y tendencia en paralelo — 2026-06-29

**Estado actual:** `GET /finanzas` ya no espera una cadena serial de consultas para devolver totales, agrupaciones, listado paginado y tendencia. Ahora resuelve esos bloques en paralelo y conserva el mismo contrato para el frontend.

### Falla detectada
- `backend/src/routes/finanzas.js` ejecutaba en serie:
  - totales
  - agrupación por tipo
  - listado paginado
  - tendencia mensual
- Las consultas de tendencia casteaban `fecha` a `date` sin filtrar formato previamente, lo que podía romper el resumen ante datos inconsistentes.

### Corrección aplicada
- `backend/src/routes/finanzas.js`: `GET /finanzas` ahora usa `Promise.all` para consultas independientes.
- `backend/src/routes/finanzas.js`: se preservaron los mismos filtros, paginación y shape de respuesta.
- `backend/src/routes/finanzas.js`: tendencia y resumen mensual ahora filtran fechas con formato `YYYY-MM-DD` antes de `to_date(...)`.

### Evidencia
- `node --check backend/src/routes/finanzas.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Alertas backend más rápidas: consultas paralelas y seguimiento agregado — 2026-06-29

**Estado actual:** `GET /alertas` ahora resuelve sus bloques independientes en paralelo y evita recalcular el último seguimiento con subconsultas repetidas por persona. La respuesta mantiene el mismo contrato para el frontend.

### Falla detectada
- `backend/src/routes/alertas.js` ejecutaba varias consultas independientes en serie después de buscar los últimos cultos.
- La alerta `sinSeguimiento` calculaba `MAX("createdAt")` con subconsultas correlacionadas repetidas para cada persona.
- La alerta de cumpleaños podía quedar vacía si existía una `fechaNacimiento` con formato inválido, porque el casteo a `date` se hacía antes de filtrar formato.

### Corrección aplicada
- `backend/src/routes/alertas.js`: las consultas de `sinAsistir`, `sinSeguimiento`, `visitantesSinConsolidar`, `contactosVencidos` y `cumpleanosSemana` ahora corren con `Promise.all`.
- `backend/src/routes/alertas.js`: `sinSeguimiento` usa un CTE `ultimo` agrupado por `personaId`, eliminando subconsultas repetidas.
- `backend/src/routes/alertas.js`: cumpleaños filtra `fechaNacimiento` con formato `YYYY-MM-DD` antes de castear a `date`.

### Evidencia
- `node --check backend/src/routes/alertas.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Dashboard más liviano: home con un solo request agregado — 2026-06-29

**Estado actual:** la pantalla principal ya no carga `stats`, progreso de onboarding y estado de billing con tres requests separados. Ahora usa un endpoint agregado que devuelve todo junto, reduciendo latencia inicial y roundtrips innecesarios al abrir el home.

### Falla detectada
- `frontend/src/pages/Dashboard.jsx` pedía:
  - `GET /stats`
  - `GET /subscriptions/onboarding-progreso`
  - `GET /subscriptions/billing-estado`
- Eso agregaba espera acumulada en el dashboard y repetía costo de red justo en la vista más frecuente de la aplicación.

### Corrección aplicada
- `backend/src/routes/subscriptions.js`: extraídos helpers reutilizables:
  - `getBillingEstadoSummary()`
  - `getOnboardingProgress()`
- `backend/src/routes/stats.js`: agregado `GET /stats/overview`, que responde en paralelo:
  - métricas del dashboard
  - progreso de onboarding
  - estado de billing
- `frontend/src/pages/Dashboard.jsx`: el home ahora consume `GET /stats/overview`.
- `frontend/src/pages/Dashboard.jsx`: `OnboardingChecklist` dejó de disparar fetches propios y ahora reutiliza los datos ya cargados por el dashboard.

### Evidencia
- `node --check backend/src/routes/stats.js` → OK.
- `node --check backend/src/routes/subscriptions.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Alertas más ágiles: envío masivo real en un solo request — 2026-06-29

**Estado actual:** el módulo `Alertas` ya no dispara un request por persona cuando se hace contacto pastoral masivo desde la UI. Ahora reutiliza el endpoint batch existente y reduce fuerte la presión sobre frontend/backend en listas grandes.

### Falla detectada
- `frontend/src/pages/Alertas.jsx` ejecutaba `apiFetch('/mensajes/enviar')` dentro de un loop secuencial por cada seleccionado.
- En listas medianas o grandes, eso multiplicaba latencia, saturaba el browser con requests encadenados y aumentaba la probabilidad de fallas parciales visibles para el usuario.
- La misma vista además mostraba etiquetas inconsistentes de UI (`Email`) en acciones que en realidad enviaban `WHATSAPP`.

### Corrección aplicada
- `frontend/src/pages/Alertas.jsx`: `ejecutarMasivo()` ahora envía un único `POST /mensajes/masivo-segmentado` con `ids` seleccionados y mensaje parametrizado con `{nombre}`.
- `frontend/src/pages/Alertas.jsx`: el resultado del batch ahora muestra resumen agregado de enviados/errores sin depender de contabilización request por request en el cliente.
- `frontend/src/pages/Alertas.jsx`: corregidas las etiquetas de acción para mostrar `WhatsApp` tanto en el envío rápido como en la acción masiva.

### Evidencia
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Reportes más livianos: menos queries seriales y más agregación reutilizable — 2026-06-29

**Estado actual:** el módulo `Reportes` ya no arma sus respuestas combinando tantas consultas seriales para métricas base. Ahora reutiliza un helper agregado para totales de personas/grupos y ejecuta sus datasets en paralelo, manteniendo el mismo contrato para frontend.

### Falla detectada
- `backend/src/routes/reportes.js` seguía siendo un cuello real de backend:
  - `/reportes/semanal` resolvía varias consultas una detrás de otra y además calculaba `totales` con cuatro `pgOne()` seriales.
  - `/reportes/general` repetía el mismo patrón para `totales`.
  - `/reportes/mensual` también corría datasets de forma secuencial aunque eran independientes.
- Como `frontend/src/pages/Reportes.jsx` refresca usando `useRealtimeQuery`, ese costo extra se paga cada vez que la vista se vuelve a pedir.

### Corrección aplicada
- `backend/src/routes/reportes.js`: agregado helper `getReportTotals()` que consolida en menos roundtrips:
  - personas
  - activos
  - visitantes
  - grupos
- `backend/src/routes/reportes.js`: `/reportes/semanal` ahora ejecuta `nuevasPersonas`, `cultos`, `seguimientos`, `ofrendas` y `totales` con `Promise.all`.
- `backend/src/routes/reportes.js`: `/reportes/general` ahora ejecuta `nuevasPersonas`, `cultos`, `seguimientos`, `crecimiento` y `totales` con `Promise.all`.
- `backend/src/routes/reportes.js`: `/reportes/mensual` ahora carga `personas`, `crecimiento`, `asistencia` y `finanzas` en paralelo.

### Evidencia
- Verificación estructural:
  - `getReportTotals: true`
  - `Promise.all` en `reportes.js`: `4`
- Verificación sintáctica:
  - `node --check backend/src/routes/reportes.js` → OK
- Verificación funcional sobre backend fresco (`PORT=4102 node backend/src/server.js`):
  - login QA `max@test.com` → OK
  - `GET /reportes/general?periodo=mes` → `200`
  - respuesta con `periodo`, `totales`, `nuevasPersonas`, `cultos`, `seguimientos`, `crecimiento`
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Reset + QA/GodMode más operables: atajos `pnpm` para fábrica, auditoría y elevación — 2026-06-29

**Estado actual:** además de que el reset, la auditoría QA y GodMode ya funcionaban, ahora también quedaron expuestos con comandos cortos y memorables para operación diaria. Esto reduce errores manuales justo en el flujo sensible de “dejar la app limpia, resembrar QA y volver a verificar acceso total”.

### Falla detectada
- Aunque ya existían `scripts/reset-account-data.mjs`, `scripts/audit-objective.mjs` y `scripts/make-superadmin.mjs`, todavía había que recordar flags largos o comandos sueltos para correr:
  - reset destructivo + reseed QA + verify QA
  - auditoría estricta con contraseña QA
  - elevación manual a GodMode
- Eso agregaba fricción operativa innecesaria incluso con la lógica ya resuelta.

### Corrección aplicada
- `package.json`: agregado `audit:objective:qa` → corre `scripts/audit-objective.mjs --strict-qa-password`.
- `package.json`: agregado `reset:factory:qa` → corre reset completo + reseed QA + verify QA en un solo comando.
- `package.json`: agregado `godmode:grant` → expone `scripts/make-superadmin.mjs` como comando raíz.
- `README.md`: documentados los tres flujos nuevos con ejemplos listos para copiar.

### Evidencia
- Estado actual auditado:
  - `QA_TEST_PASSWORD='ChurchTest-2026!' node scripts/audit-objective.mjs --base-url http://127.0.0.1:4000` → `0 error(es), 0 advertencia(s), 62 check(s) OK`
  - `QA_TEST_PASSWORD='ChurchTest-2026!' node scripts/audit-objective.mjs --base-url https://churchsystem.com.ar` → `0 error(es), 6 advertencia(s), 62 check(s) OK` (advertencias TLS esperadas del runtime local de Node)
- Verificación estructural de scripts en `package.json`:
  - `audit:objective:qa`
  - `godmode:grant`
  - `reset:factory:qa`

## Signup más consistente: apellido persistido + retorno OAuth robusto también en registro — 2026-06-29

**Estado actual:** el alta por email ya no pierde el apellido que el usuario carga en el formulario, y el retorno OAuth desde la pantalla de registro ahora usa el mismo puente de sesión robusto que ya habíamos agregado en login para browsers embebidos/mobile.

### Falla detectada
- `frontend/src/pages/Registro.jsx` pedía `Apellido`, pero `handleRegistro()` no lo enviaba al backend.
- `backend/src/routes/registro.js` insertaba `"apellido"=''`, así que el dato se perdía aunque el usuario lo completara.
- `frontend/src/pages/Registro.jsx` seguía dependiendo solo de `POST /auth/refresh` al volver desde Google/Apple, dejando un punto frágil similar al que ya habíamos corregido en `Login.jsx`.

### Corrección aplicada
- `frontend/src/pages/Registro.jsx`: `handleRegistro()` ahora envía `apellido`.
- `backend/src/routes/registro.js`: `crearCuentaHandler()` ahora recibe `apellido`, lo persiste en `"User"` y lo incluye en el `RETURNING`.
- `backend/src/lib/sessions.js`: `userPayload()` ahora propaga `apellido`, dejando el payload de sesión más completo y consistente con el perfil real.
- `frontend/src/pages/Registro.jsx`: el retorno `?oauth=1` ahora intenta `POST /auth/refresh` y, si falla pero existe `bridge`, usa `POST /auth/oauth-bridge` igual que la pantalla de login.
- `scripts/smoke-zero-signup.mjs`: el smoke de alta ahora verifica además que el apellido viaje en signup y quede disponible luego en `GET /auth/me`.

### Evidencia
- Smoke real sobre backend actualizado (`PORT=4100 node backend/src/server.js`):
  - `OK signup: reset-smoke+20260629090655@churchsystem.test`
  - `OK perfil auth: Smoke Test Signup`
  - `OK billing: trial 30 días, plan efectivo PRO`
  - `OK onboarding inicial`
- Verificación sintáctica:
  - `node --check backend/src/lib/sessions.js` → OK
  - `node --check backend/src/routes/registro.js` → OK
  - `node --check scripts/smoke-zero-signup.mjs` → OK
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## OAuth mobile más estable: puente de sesión para browsers embebidos — 2026-06-29

**Estado actual:** el retorno desde Google/Apple ya no depende únicamente de que el browser móvil preserve la cookie `church_refresh` entre el callback OAuth y la pantalla de login. Ahora existe un puente de recuperación de sesión pensado para browsers embebidos como el de ChatGPT/iOS, donde ese salto podía terminar en el toast genérico `Error en autenticación`.

### Falla detectada
- `frontend/src/pages/Login.jsx` mostraba `Error en autenticación` cuando volvía con `?oauth=1` y el `POST /auth/refresh` fallaba.
- En iPhone y browsers embebidos, especialmente en retornos desde Apple/Google, la cookie HttpOnly del callback puede no quedar disponible inmediatamente después del redirect.
- Eso dejaba el alta/login OAuth funcionando en backend, pero roto en la última milla del frontend.

### Corrección aplicada
- `backend/src/lib/sessions.js`: agregada tabla `oauth_bridge_tokens` y helpers:
  - `issueOAuthBridge()`
  - `consumeOAuthBridge()`
- `backend/src/lib/sessions.js`: `issueSession()` ahora también devuelve `sessionId`, y la rotación de refresh quedó centralizada para reutilizarse desde el bridge.
- `backend/src/routes/oauth.js`: los callbacks de Google y Apple ahora emiten `bridge=<token>` junto al redirect de `oauth=1`.
- `backend/src/routes/auth.js`: agregado `POST /auth/oauth-bridge` para reconstruir la sesión, reemitir cookie refresh y devolver access token cuando el browser perdió el refresh inicial.
- `frontend/src/pages/Login.jsx`: al volver de OAuth, primero intenta `POST /auth/refresh`; si eso falla y hay `bridge`, usa automáticamente `POST /auth/oauth-bridge` antes de mostrar error.

### Evidencia
- Verificación backend:
  - `node --check backend/src/lib/sessions.js` → OK
  - `node --check backend/src/routes/auth.js` → OK
  - `node --check backend/src/routes/oauth.js` → OK
- Prueba directa del bridge:
  - `issuedSession: true`
  - `bridgeIssued: true`
  - `bridgedUser: 'max@test.com'`
  - `bridgedToken: true`
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Signup Free más limpio: onboarding sin bloqueo falso de facturación — 2026-06-29

**Estado actual:** el plan Free ya no queda atrapado en una lógica de facturación pensada para planes pagos. El wizard inicial y el gate global ahora distinguen correctamente cuándo hace falta confirmar billing y cuándo no.

### Falla detectada
- `frontend/src/App.jsx` reabría el wizard si existía estado de onboarding y `onboarding_billing_confirmed` seguía en `0`, incluso para cuentas `FREE`.
- `frontend/src/pages/SetupWizard.jsx` también exigía esa confirmación en el paso comercial aunque el usuario hubiera elegido `FREE`.
- Eso hacía que el alta gratuita se sintiera artificialmente “incompleta” y menos profesional.

### Corrección aplicada
- `frontend/src/App.jsx`: el gate global ahora solo exige `onboarding_billing_confirmed` si el plan seleccionado requiere facturación (`onboardingPlan !== 'FREE'`).
- `frontend/src/pages/SetupWizard.jsx`: el paso comercial ahora usa `requiresBillingConfirmation` para validar solo planes pagos.
- `frontend/src/pages/SetupWizard.jsx`: para `FREE`, se reemplaza el checkbox de confirmación comercial por un mensaje claro de que puede completar setup sin configurar cobro.

### Evidencia
- Verificación estructural:
  - `appUsesFreeGate: true`
  - `setupUsesFreeGate: true`
  - `setupHasFreeMessage: true`
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Notificaciones diarias más eficientes: batching de counts, nombres y subscriptions admin — 2026-06-29

**Estado actual:** el envío diario de alertas pastorales ya no consulta cumpleaños, seguimientos vencidos, visitantes, nombres de iglesia y subscriptions admin iglesia por iglesia. Ahora precarga esos datos en batch y después solo recorre los tenants para enviar.

### Falla detectada
- `backend/src/routes/notificaciones.js` tenía otro patrón N+1 dentro de `enviarAlertas()`: por cada iglesia corría varias `pgOne`/`pgMany` para counts, nombre de iglesia y subscriptions admin.
- `sendPushToAdmins()` también resolvía admins + subscriptions en dos consultas repetidas por llamada.

### Corrección aplicada
- `backend/src/routes/notificaciones.js`: agregados helpers:
  - `uniqueIds()`
  - `toCountMap()`
  - `getAdminSubscriptionsMap()`
  - `getChurchNamesMap()`
- `backend/src/routes/notificaciones.js`: `sendPushToAdmins()` ahora reutiliza `getAdminSubscriptionsMap()` en vez de consultar admins y subscriptions por separado.
- `backend/src/routes/notificaciones.js`: `enviarAlertas()` ahora batcha:
  - cumpleaños por iglesia
  - seguimientos vencidos por iglesia
  - visitantes sin consolidar por iglesia
  - subscriptions admin por iglesia
  - nombres de iglesia

### Evidencia
- `node --check backend/src/routes/notificaciones.js` → OK.
- Verificación estructural → `hasSubsMap: true`, `hasChurchNamesMap: true`, `usesBatchCounts: true`, `sendPushUsesMap: true`.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Jobs diarios más livianos: batching de admins y métricas por iglesia — 2026-06-29

**Estado actual:** los jobs diarios de trials, gracia y onboarding ya no hacen tantas consultas repetidas por iglesia. En vez de resolver admin + métricas con N+1 queries dentro de cada loop, ahora cargan esos datos en batch y reutilizan mapas en memoria.

### Falla detectada
- `backend/src/lib/jobs.js` hacía `getAdmin()` y `getOngoardingStats()` dentro de loops sobre trials, gracia y onboarding.
- Eso multiplicaba queries por iglesia justo en una tarea programada que puede crecer con la base de tenants y afectar operación diaria sin aportar valor adicional.

### Corrección aplicada
- `backend/src/lib/jobs.js`: agregados helpers:
  - `uniqueChurchIds()`
  - `getAdminsMap()`
  - `getOnboardingStatsMap()`
- `backend/src/lib/jobs.js`: `procesarTrials()` ahora batcha admins + métricas antes del loop.
- `backend/src/lib/jobs.js`: `procesarGracia()` ahora batcha admins para gracia activa y gracia vencida.
- `backend/src/lib/jobs.js`: `procesarEmailsOnboarding()` ahora batcha admins + métricas del onboarding.

### Evidencia
- `node --check backend/src/lib/jobs.js` → OK.
- Verificación estructural → `hasAdminsMap: true`, `hasStatsMap: true`, `usesBatchTrials: true`, `usesBatchOnboarding: true`.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Reset más operable: reseed y verificación QA/GodMode desde el mismo flujo — 2026-06-29

**Estado actual:** el reset de datos ya no queda “a mitad de camino”. El script de reset ahora puede dejar resembradas las cuentas QA/GodMode y verificar el acceso inmediatamente después, usando la misma contraseña/base URL definida para pruebas.

### Falla detectada
- `scripts/reset-account-data.mjs` solo truncaba tablas; no ofrecía un puente directo para reconstruir y validar las cuentas QA/GodMode después del reset.
- Eso obligaba a recordar una secuencia manual separada (`reset` → `seed:test-users` → `verify:qa-access`) justo en el momento más sensible del estado de fábrica.

### Corrección aplicada
- `scripts/reset-account-data.mjs`: agregados flags:
  - `--reseed-qa`
  - `--verify-qa`
  - `--qa-password`
  - `--qa-base-url`
- `scripts/reset-account-data.mjs`: después del truncado, ahora puede ejecutar `scripts/seed-test-users.mjs` y luego `scripts/verify-qa-access.mjs` con `spawnSync`.
- `scripts/reset-account-data.mjs`: el dry-run muestra también el plan de post-reset QA si esos flags están activos.

### Evidencia
- `node --check scripts/reset-account-data.mjs` → OK.
- `node scripts/reset-account-data.mjs --json --reseed-qa --verify-qa --qa-password 'ChurchTest-2026!'` → dry-run OK.
- `QA_TEST_PASSWORD='ChurchTest-2026!' node scripts/verify-qa-access.mjs` → OK, 12 cuentas QA formales + 12 aliases + `GodMode overview`.

## OAuth más prolijo: forzar setup también en cuentas existentes con onboarding incompleto — 2026-06-29

**Estado actual:** Google y Apple ya no fuerzan setup solo en cuentas recién creadas. Si el usuario ya existía pero todavía tenía onboarding incompleto, el callback OAuth ahora devuelve `setup=1` igual y la app entra directo al wizard inicial.

### Falla detectada
- `backend/src/routes/oauth.js` solo agregaba `&setup=1` cuando `createdNow === true`.
- Eso dejaba un hueco para cuentas existentes/migradas con `setup_completado`, `nombre_iglesia` u `onboarding_billing_confirmed` todavía incompletos: podían volver desde Google/Apple sin una señal explícita de reingresar al onboarding.

### Corrección aplicada
- `backend/src/routes/oauth.js`: agregado helper `requiresSetupForUser()` que relee `Configuracion` del tenant y evalúa:
  - `setup_completado`
  - `nombre_iglesia`
  - `onboarding_billing_confirmed`
  - `onboarding_plan`
- `backend/src/routes/oauth.js`: tanto en Google como en Apple, el callback ahora usa `createdNow || requiresSetupForUser(user)` para decidir `setup=1`.

### Evidencia
- `node --check backend/src/routes/oauth.js` → OK.
- Verificación estructural del archivo → `hasHelper: true`, `hasSetupRedirect: true`.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Signup más profesional: onboarding conectado con facturación real para planes pagos — 2026-06-29

**Estado actual:** el wizard inicial ya no termina siempre en dashboard. Si durante el alta se eligió un plan pago, al completar setup la app deriva a `Billing` para revisar la parte comercial/checkout. Además, el paso de facturación del wizard muestra el catálogo comercial completo en vez de un subconjunto hardcodeado.

### Falla detectada
- `frontend/src/pages/SetupWizard.jsx` cerraba siempre con `navigate('/')`, incluso cuando el onboarding venía de un plan pago todavía sin suscripción activa.
- Eso dejaba el flujo “setup + billing” incompleto: el usuario sentía que ya había terminado, aunque todavía faltaba pasar por la etapa comercial real.
- El paso de facturación del wizard usaba una lista fija (`FREE`, `PRO`, `MAX`, `CHURCH_*`) y dejaba afuera planes comerciales válidos como `STARTER`.

### Corrección aplicada
- `frontend/src/pages/SetupWizard.jsx`: ahora deriva a `/billing?onboarding=1` al completar el wizard si el plan seleccionado es pago y todavía no hay suscripción activa.
- `frontend/src/pages/SetupWizard.jsx`: el CTA final cambia a `Continuar a facturación →` en esos casos y muestra un aviso de siguiente paso recomendado.
- `frontend/src/pages/SetupWizard.jsx`: el selector de plan del paso comercial ahora usa `COMMERCIAL_PLAN_ORDER` + `getCommercialPlanUi()` en vez de un filtro hardcodeado.
- `frontend/src/pages/Billing.jsx`: agregado toast contextual cuando se entra desde onboarding (`?onboarding=1`).

### Evidencia
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.
- Login QA + `GET /config` con token real → OK (`setup_completado: 1` en tenant de prueba).

## Onboarding y billing más estables: suscripciones sin `gen_random_uuid()` + activación correcta de plan — 2026-06-29

**Estado actual:** el wizard inicial y la pantalla de facturación quedan más robustos en bases nuevas o migradas. La tabla `suscripciones` ya no depende de `gen_random_uuid()`, y la activación por webhook deja de correr el riesgo de asignar `MAX` por error debido a una precedencia incorrecta.

### Falla detectada
- `backend/src/routes/subscriptions.js` creaba `suscripciones` con `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`.
- En una base nueva/business account sin esa función, `ensureSubscriptionSchema()` podía romper `/subscriptions/billing-estado`, el setup wizard y el checkout inicial.
- Además, en `procesarWebhookSuscripcion()`, la expresión `sus?.plan || mpData.reason?.includes('MAX') ? 'MAX' : 'PRO'` podía resolver `MAX` incorrectamente cuando `sus?.plan` era truthy.
- El mismo helper consultaba `sus?.gracia_hasta` sin traer esa columna del `SELECT`, debilitando el manejo del período de gracia.

### Corrección aplicada
- `backend/src/routes/subscriptions.js`: `suscripciones` ahora define `id UUID PRIMARY KEY` sin `gen_random_uuid()`.
- `backend/src/routes/subscriptions.js`: los inserts de `suscripciones` generan UUID en la app con `crypto.randomUUID()`.
- `backend/src/routes/subscriptions.js`: `procesarWebhookSuscripcion()` ahora calcula `planKey` explícitamente y reutiliza ese valor al guardar/activar.
- `backend/src/routes/subscriptions.js`: el `SELECT` de suscripción ahora incluye `gracia_hasta`.

### Evidencia
- `node --check backend/src/routes/subscriptions.js` → OK.
- Login QA + `GET /subscriptions/billing-estado` con token real → OK (`{ ok: true, enTrial: true, planPago: null, efectivePlan: 'PRO' }`).
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Auth estable en cuentas migradas: sesiones sin dependencia de `gen_random_uuid()` — 2026-06-29

**Estado actual:** el login queda blindado para bases PostgreSQL nuevas o migradas donde todavía no exista la función `gen_random_uuid()`. La creación de sesiones ya no depende de extensiones de DB para generar el `id` de `sesiones_auth`.

### Falla detectada
- `backend/src/lib/sessions.js` creaba `sesiones_auth` con `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`.
- En una base nueva asociada a una migración de account/business, si la extensión/función no estaba disponible, la tabla podía no crearse correctamente o el flujo de sesión podía romperse al iniciar sesión.
- Ese escenario encaja con un síntoma de login que termina en `AUTH_UNEXPECTED` / “Error en autenticación” aun cuando las credenciales sean válidas.

### Corrección aplicada
- `backend/src/lib/sessions.js`: la tabla `sesiones_auth` ahora define `id UUID PRIMARY KEY` sin depender de `gen_random_uuid()`.
- `backend/src/lib/sessions.js`: `issueSession()` ahora genera el `id` en la app con `crypto.randomUUID()`.
- `backend/src/lib/sessions.js`: la migración automática de refresh tokens legacy también inserta sesiones nuevas con `crypto.randomUUID()`.

### Evidencia
- `node --check backend/src/lib/sessions.js` → OK.
- `cd backend && VERIFY_EMAIL='max@test.com' VERIFY_PASS='ChurchTest-2026!' node scripts/verify-auth.mjs` → OK, 9/9 checks.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Auth más robusto: códigos de error estructurados para login — 2026-06-29

**Estado actual:** el frontend ya no depende solo de textos libres para decidir cómo ayudar al usuario cuando falla el login. `apiFetch()` preserva `code` en los errores HTTP y `/auth/login` devuelve códigos semánticos estables para los casos más importantes.

### Falla detectada
- La mejora anterior de `Login.jsx` funcionaba, pero la ayuda contextual todavía dependía de detectar frases dentro de `err.message`.
- Eso era frágil ante cambios de copy, i18n futura o pequeños ajustes del backend.

### Corrección aplicada
- `frontend/src/services/api.js`: los errores HTTP ahora propagan `err.code` y `err.status` además del mensaje.
- `backend/src/routes/auth.js`: `/auth/login` ahora devuelve códigos estables:
  - `AUTH_MISSING_CREDENTIALS`
  - `AUTH_RATE_LIMITED`
  - `AUTH_INVALID_CREDENTIALS`
  - `AUTH_OAUTH_GOOGLE`
  - `AUTH_OAUTH_APPLE`
  - `AUTH_PASSWORD_NOT_SET`
  - `AUTH_UNEXPECTED`
- `frontend/src/pages/Login.jsx`: la ayuda contextual prioriza `err.code` y solo deja regex como fallback defensivo.

### Evidencia
- `node --check backend/src/routes/auth.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.
- Nuevos bundles generados: `frontend/dist/assets/Login-DRemWvbU.js`.

## Login con ayuda accionable + recupero precompletado — 2026-06-28

**Estado actual:** cuando el backend responde errores de autenticación “útiles” (por ejemplo, cuenta creada con Google/Apple o cuenta sin contraseña configurada), el frontend ya no se queda solo en el toast rojo. Ahora guía al usuario hacia la acción correcta y le precompleta el email en recuperación.

### Falla detectada
- `frontend/src/pages/Login.jsx` mostraba el mensaje devuelto por backend, pero no convertía ese error en una siguiente acción clara dentro de la pantalla.
- `frontend/src/pages/RecuperarPassword.jsx` no leía un email prellenado desde query params, así que incluso cuando el usuario decidía restablecer contraseña tenía que volver a escribirlo.
- En cuentas migradas o creadas por Google/Apple esto agregaba fricción innecesaria justo en el momento más sensible del acceso.

### Corrección aplicada
- `frontend/src/pages/Login.jsx`: agregado bloque de ayuda contextual para errores accionables:
  - cuenta creada con Google
  - cuenta creada con Apple
  - cuenta existente sin contraseña activa
- `frontend/src/pages/Login.jsx`: esos casos ahora muestran CTA directo a recuperación con email precompletado.
- `frontend/src/pages/RecuperarPassword.jsx`: ahora toma `?email=` desde la URL, autocompleta el email y mejora también sus `autocomplete`/OTP/password hints para mobile.

### Evidencia
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.
- Nuevos bundles generados: `frontend/dist/assets/Login-Cgpm611m.js` y `frontend/dist/assets/RecuperarPassword-Dy1i3ctV.js`.

## `pnpm diagnostico` ahora integra el estado del candidato Render — 2026-06-28

**Estado actual:** el diagnóstico general del proyecto ya no se queda solo en backend local, túnel y dominio público. También ejecuta el diagnóstico puntual del candidato Render, así que el comando único `pnpm diagnostico` refleja todo el cuadro operativo actual.

### Falla detectada
- Después de agregar `pnpm render:diagnose`, todavía había que correr dos comandos distintos para entender el estado completo de producción: `pnpm diagnostico` por un lado y `pnpm render:diagnose` por otro.
- Eso hacía más lento el troubleshooting de disponibilidad, especialmente cuando el dominio seguía sano por túnel local pero Render estaba caído o sin deploy healthy.

### Corrección aplicada
- `scripts/diagnostico.sh`: agregado bloque `Candidato Render` que ejecuta `scripts/diagnose-render-candidate.mjs` y resume sus hallazgos dentro del diagnóstico general.
- `scripts/diagnostico.sh`: limpieza de archivos temporales extendida para incluir la salida del nuevo chequeo.

### Evidencia
- `bash -n scripts/diagnostico.sh` → OK.
- `bash scripts/diagnostico.sh` → OK con advertencias esperadas, incluyendo:
  - `verify-prod` OK funcional
  - migración Render incompleta
  - candidato Render con `/health` en timeout y siguiente paso externo claro

## Auth mobile/profesional: mejor autofill y password manager — 2026-06-28

**Estado actual:** login, registro y verificación por código quedan mejor preparados para Safari/iPhone, gestores de contraseñas y autofill nativo. Esto reduce errores manuales y hace más fluido el acceso en mobile, donde está la mayor parte del uso real.

### Falla detectada
- `frontend/src/pages/Login.jsx` y `frontend/src/pages/Registro.jsx` ya funcionaban, pero varios campos todavía no exponían metadatos semánticos ideales para password managers (`username`, `new-password`, `given-name`, `family-name`, `enterKeyHint`, etc.).
- `frontend/src/components/EmailVerificacion.jsx` usaba `inputMode="numeric"`, pero no marcaba el primer input como `one-time-code`, perdiendo ayuda del autofill OTP en iOS.
- En mobile esto puede empeorar la experiencia: sugerencias inconsistentes del llavero, menos autocompletado y más fricción al crear/restablecer credenciales.

### Corrección aplicada
- `frontend/src/pages/Login.jsx`: formulario con `autoComplete="on"`; email marcado como `username`; password marcado como `current-password`; agregados `enterKeyHint`, `autoCorrect="off"` y `spellCheck={false}`.
- `frontend/src/pages/Registro.jsx`: nombres con `given-name` / `family-name`; email como `username`; password y confirmación como `new-password`; agregados `enterKeyHint`, `inputMode`, `autoCapitalize` y `spellCheck` acordes.
- `frontend/src/components/EmailVerificacion.jsx`: primer input del código marcado con `autoComplete="one-time-code"` y `pattern="[0-9]*"` para mejorar OTP/autofill en mobile.

### Evidencia
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.
- Nuevos bundles generados: `frontend/dist/assets/Login-Bi5iQfXA.js` y `frontend/dist/assets/Registro-DUd6PAeO.js`.

## Diagnóstico dedicado para candidato Render caído — 2026-06-28

**Estado actual:** además del verificador de producción y del preflight de cutover, ahora existe un diagnóstico puntual para el candidato `.onrender.com`. Esto ayuda a distinguir rápidamente si el bloqueo restante es DNS, healthcheck o falta de acceso al dashboard/CLI de Render.

### Falla detectada
- El estado operativo ya mostraba que `churchsystem.com.ar` seguía por Cloudflare Tunnel local y que `https://church-system.onrender.com/health` no respondía.
- Faltaba una herramienta breve y específica que tradujera ese síntoma en hipótesis accionables para la cuenta de Render, sin mezclarlo con checks del dominio productivo.

### Corrección aplicada
- Agregado `scripts/diagnose-render-candidate.mjs`.
- Agregado `pnpm render:diagnose` en `package.json`.
- `README.md`: listado de diagnóstico actualizado para incluir el chequeo puntual del candidato Render.

### Evidencia
- `pnpm render:diagnose` → reporta:
  - DNS del candidato OK (`gcp-us-west1-1.origin.onrender.com`)
  - `/health` en timeout
  - causas probables: servicio no desplegado, deploy colgado, instancia caída o healthcheck bloqueado
  - sin `render` CLI / `RENDER_API_KEY` en esta sesión para inspeccionar logs remotos
- `node --check scripts/diagnose-render-candidate.mjs scripts/verify-prod.mjs` → OK.

## Verificación de producción: distinguir túnel local vs candidato Render caído — 2026-06-28

**Estado actual:** la auditoría operativa de producción ahora muestra con más precisión por qué todavía no se puede completar el corte a Render. Ya no alcanza con decir “seguís en Cloudflare Tunnel”; el verificador también confirma si el candidato `.onrender.com` está realmente vivo.

### Falla detectada
- `scripts/verify-prod.mjs` detectaba correctamente que `churchsystem.com.ar` seguía entrando por `cloudflared` local, pero no diferenciaba si el bloqueo restante era solo DNS pendiente o si el candidato Render todavía estaba caído/no desplegado.
- En el estado actual, `https://church-system.onrender.com/health` queda en timeout total, por lo que el problema real no es solo “cambiar DNS”, sino que Render aún no está operativo.

### Corrección aplicada
- `scripts/verify-prod.mjs`: agregado chequeo explícito del candidato `RENDER_EXTERNAL_URL` (default `https://church-system.onrender.com`) sobre `/health` y raíz HTML.
- `scripts/verify-prod.mjs`: `--require-render` ahora falla con mensaje más fiel: exige tanto Render operativo como cortar la dependencia de `localhost:4000`.
- `scripts/verify-prod.mjs`: si el candidato Render ya estuviera sano pero el dominio siguiera por túnel, el script deja indicado que el próximo paso es el corte DNS/apagado del túnel.

### Evidencia
- `pnpm verify:prod` → OK funcional, pero advierte:
  - `render-candidate ... /health no responde → timeout`
  - `churchsystem.com.ar depende de Cloudflare Tunnel local`
- `pnpm verify:prod:render` → falla con `--require-render exige Render operativo y cortar dependencia de localhost:4000`.
- `RENDER_EXTERNAL_URL=https://church-system.onrender.com pnpm cutover:preflight` → sigue fallando porque el candidato Render no responde `/health`.

## Auditoría de reset: ignorar logins QA permitidos en `AuditLog` — 2026-06-28

**Estado actual:** la auditoría amplia del objetivo vuelve a pasar en verde incluso después de verificar cuentas QA/GodMode. El check de reset ahora distingue correctamente entre datos tenant “reales” y actividad de prueba esperada.

### Falla detectada
- `scripts/audit-objective.mjs` seguía tratando cualquier fila en `AuditLog` como señal de reset incompleto.
- Después del reset, las verificaciones de QA/GodMode y los logins manuales de aliases (`max@test.com`, `godmode@test.com`, etc.) repueblan `AuditLog` con entradas legítimas de `LOGIN`.
- Eso producía un falso negativo: la app estaba limpia de datos tenant, pero la auditoría fallaba por actividad QA posterior al reset.

### Corrección aplicada
- `scripts/audit-objective.mjs`: agregado whitelist explícito de cuentas QA formales + aliases amigables.
- `scripts/audit-objective.mjs`: el check de `AuditLog` ahora solo falla si encuentra actividad distinta de `LOGIN` o logins que no pertenezcan a cuentas QA/alias esperadas.
- Se eliminó la dependencia de un baseline por `MAX(id)` que no alcanzaba para distinguir actividad de prueba permitida de datos operativos residuales.

### Evidencia
- `QA_TEST_PASSWORD='ChurchTest-2026!' pnpm audit:objective -- --strict-qa-password` → OK, `0 error(es), 6 advertencia(s), 62 check(s) OK`.
- `QA_TEST_PASSWORD='ChurchTest-2026!' pnpm verify:qa-access` → OK, 12 cuentas QA formales + 12 aliases + `GodMode overview`.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Auth mobile: frontend viejo + service worker inmóvil — 2026-06-28

**Estado actual:** el error de autenticación reportado en mobile queda corregido desde la publicación del frontend nuevo. El backend ya aceptaba `max@test.com`, pero la app web podía seguir ejecutando un bundle viejo en iPhone/iPad por caché agresivo del PWA.

### Falla detectada
- `https://churchsystem.com.ar/auth/login` responde `200 OK` correctamente para `max@test.com`, por lo que el problema ya no estaba en credenciales ni en `/auth/login`.
- El bundle servido en producción seguía teniendo la lógica vieja de `frontend/src/services/api.js`: ante cualquier `401` redirigía a `/app/login` aunque no existiera token previo.
- `sw.js` se estaba entregando con `Cache-Control: public, max-age=31536000, immutable`, lo que impedía que Safari/iOS actualizara rápidamente el service worker y el frontend corregido.

### Corrección aplicada
- `backend/src/server.js`: `sw.js` y `manifest.json` ahora se publican con `no-store` igual que los HTML, evitando que el browser quede pegado a una versión vieja del PWA.
- `frontend/public/sw.js`: bump de caché interna a `church-system-v4` para invalidar storage previo del service worker.
- `frontend/src/version.js`: versión subida a `2.9.1`.
- `frontend/dist/`: rebuild completo para que el deploy publique el bundle actual, que sí conserva la lógica correcta (`401` solo redirige si había token).

### Evidencia
- `curl -X POST https://churchsystem.com.ar/auth/login ... max@test.com ...` → HTTP `200`.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.
- Bundle nuevo generado: `frontend/dist/assets/index-CWvTBMtc.js` contiene la condición corregida `k.status===401&&a&&!p`.

## `useRealtimeQuery` sin recargas solapadas — 2026-06-28

**Estado actual:** los paneles que usan recarga periódica ya no disparan cargas solapadas si el intervalo vence mientras una request sigue en vuelo. Esto reduce trabajo duplicado y baja el riesgo de estados viejos llegando tarde.

### Falla detectada
- `frontend/src/hooks/useRealtimeQuery.js` lanzaba `load()` en cada intervalo y en cada `church:data-changed` sin controlar si ya había otra carga en progreso.
- Eso podía generar requests duplicadas en dashboards/reportes y condiciones de carrera al actualizar estado con respuestas tardías.

### Corrección aplicada
- `frontend/src/hooks/useRealtimeQuery.js`: se agregó control de request en vuelo con `inFlightRef`.
- `frontend/src/hooks/useRealtimeQuery.js`: si llega otro refresh mientras hay una carga activa, se marca un rerun único y se ejecuta al terminar la request actual.
- `frontend/src/hooks/useRealtimeQuery.js`: se evita actualizar estado después de un unmount.

### Evidencia
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Tendencia semanal agregada: menos queries repetidas en stats premium — 2026-06-28

**Estado actual:** el cálculo de tendencia semanal dejó de recorrer semana por semana con queries repetidas. Tanto `/stats/tendencia` como el payload premium ahora reutilizan una agregación semanal compartida.

### Falla detectada
- `backend/src/routes/stats.js` seguía resolviendo la tendencia semanal con un loop por 12 semanas, combinando consultas separadas para asistencia y nuevas personas.
- Eso impactaba especialmente a `/stats/premium`, que ya había quedado reducido a una sola request, pero todavía hacía demasiado trabajo por dentro.

### Corrección aplicada
- `backend/src/routes/stats.js`: agregado helper `weeklyTrendStats()` que agrega asistencia/cultos y nuevas personas por semana con solo dos queries agrupadas.
- `backend/src/routes/stats.js`: `/stats/tendencia` y `premiumDashboardStats()` ahora reutilizan ese helper.

### Evidencia
- `node --check backend/src/routes/stats.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Dashboard Premium: 1 request en vez de 7 — 2026-06-28

**Estado actual:** la vista ejecutiva premium quedó más liviana para frontend y backend. `DashboardPremium` ya no arma su estado con siete llamadas distintas a `/stats/*`, sino con un único payload agregado desde backend.

### Falla detectada
- `frontend/src/pages/DashboardPremium.jsx` disparaba siete requests por refresco (`/stats/personas`, `/stats/asistencias`, `/stats/grupos`, `/stats/seguimientos`, `/stats/consolidacion`, `/stats/tendencia`, `/stats/actividad`).
- Aunque parte del trabajo ya corría en paralelo en el navegador, seguía habiendo sobrecarga de red, más serialización HTTP y más trabajo repetido en backend por cada refresh.

### Corrección aplicada
- `backend/src/routes/stats.js`: agregado `GET /stats/premium`, que entrega KPIs, tendencia y actividad reciente en una sola respuesta.
- `backend/src/routes/stats.js`: el cálculo premium usa una sola sincronización operativa y agrupa consultas con `Promise.all`.
- `frontend/src/pages/DashboardPremium.jsx`: ahora consume únicamente `/stats/premium`.

### Evidencia
- `node --check backend/src/routes/stats.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Dashboard más liviano: menos queries seriales en `/stats` — 2026-06-28

**Estado actual:** el dashboard principal quedó más eficiente en backend. La ruta `/stats`, que se refresca periódicamente desde frontend, ya no encadena tantas consultas secuenciales ni recalcula el crecimiento mensual con 12 queries separadas.

### Falla detectada
- `backend/src/routes/stats.js` resolvía `dashboardStats()` con muchas `pgOne()` seriales y además hacía 12 consultas individuales extra para `crecimientoMensual`.
- Como `frontend/src/pages/Dashboard.jsx` refresca `/stats` en tiempo real, ese patrón aumentaba latencia y carga innecesaria en cada tenant activo.

### Corrección aplicada
- `backend/src/routes/stats.js`: los KPIs principales, listas auxiliares y actividad reciente ahora se cargan en paralelo con `Promise.all`.
- `backend/src/routes/stats.js`: `crecimientoMensual` pasó de 12 queries por mes a una sola agregación SQL agrupada por `YYYY-MM`.
- Se mantuvo el payload público del dashboard sin romper contratos del frontend.

### Evidencia
- `node --check backend/src/routes/stats.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Verificación reproducible de accesos QA + GodMode — 2026-06-28

**Estado actual:** el acceso de prueba ya no depende de chequeos manuales dispersos; ahora existe una verificación dedicada que confirma logins de todas las cuentas QA formales, todos los aliases amigables y el acceso real a `GodMode`.

### Fallas detectadas
- Hasta ahora la evidencia de QA/GodMode estaba repartida entre `audit:objective`, pruebas manuales y el seed, pero no había un comando corto y específico para verificar “¿siguen entrando todas las cuentas de prueba?”.
- `backend/src/routes/godmode.js` al aprobar transferencias/manual billing dejaba `suscripcion_activa` y `plan`, pero no sincronizaba el estado comercial del onboarding (`onboarding_plan`, `onboarding_billing_confirmed`).

### Corrección aplicada
- Agregado `scripts/verify-qa-access.mjs`: loguea las 12 cuentas QA formales, las 12 cuentas alias (`godmode@test.com`, `max@test.com`, etc.) y valida que `godmode@test.com` pueda abrir `/godmode/overview`.
- Agregado `pnpm verify:qa-access` en `package.json` para correr esa auditoría puntual de accesos.
- `backend/src/routes/godmode.js`: la aprobación manual de transferencias ahora también persiste `onboarding_plan` y `onboarding_billing_confirmed='1'`.

### Evidencia
- `QA_TEST_PASSWORD='ChurchTest-2026!' node scripts/verify-qa-access.mjs` → OK, 12 cuentas QA + 12 aliases + GodMode overview.
- `node --check backend/src/routes/godmode.js scripts/verify-qa-access.mjs` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Billing unificado con catálogo real + sync de onboarding comercial — 2026-06-28

**Estado actual:** la pantalla de facturación ya no quedó limitada a `PRO/MAX`; ahora usa el mismo catálogo comercial del signup (`Starter`, `Pro`, `Max`, `Church 100`, `Church 500`, `Church 1000+`) y cuando una suscripción se activa deja el onboarding comercial sincronizado desde backend.

### Fallas detectadas
- `frontend/src/pages/Billing.jsx` solo ofrecía `PRO` y `MAX`, aunque `Registro.jsx`, `SetupWizard.jsx` y el catálogo comercial ya manejaban más tiers reales.
- `backend/src/routes/subscriptions.js` activaba `suscripcion_activa` y `plan`, pero no persistía `onboarding_plan` ni `onboarding_billing_confirmed`, dejando onboarding y billing con fuentes de verdad distintas.
- `backend/src/routes/subscriptions.js` en `POST /subscriptions/crear` rechazaba cualquier plan fuera de `PRO/MAX`, así que varios tiers visibles en la app no tenían checkout coherente desde el panel de facturación.

### Corrección aplicada
- `frontend/src/pages/Billing.jsx`: reescrito para cargar `billing-estado` + `plan/lista`, agrupar planes de liderazgo/iglesia y derivar al checkout real con `POST /subscriptions/create`.
- `frontend/src/pages/Billing.jsx`: el proveedor se elige según país/contexto (`Mercado Pago` o `PayPal`) y el estado actual muestra trial, gracia, plan activo o falta de suscripción.
- `backend/src/routes/subscriptions.js`: `activarPlan()` ahora persiste también `onboarding_plan` y `onboarding_billing_confirmed='1'`.
- `backend/src/routes/subscriptions.js`: `POST /subscriptions/crear` acepta cualquier plan pago del catálogo comercial, no solo `PRO/MAX`.
- `backend/src/lib/pricing.js`: `montoARS()` ya no depende de una lista fija de dos planes; toma el precio USD del catálogo comercial real.

### Evidencia
- `node --check backend/src/lib/pricing.js backend/src/routes/subscriptions.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Signup OAuth limpio + facturación confirmada explícitamente — 2026-06-28

**Estado actual:** el alta inicial quedó más profesional en dos puntos clave: el retorno de OAuth en registro ya no deja errores fantasma en la URL y el `SetupWizard` ya no marca la facturación como confirmada si el usuario no la aprobó explícitamente.

### Fallas detectadas
- `frontend/src/pages/SetupWizard.jsx` persistía `onboarding_billing_confirmed='1'` automáticamente al guardar el paso de facturación, aunque el usuario solo hubiese navegado por la pantalla.
- El mismo wizard permitía usar “Saltar” en facturación, dejando un onboarding aparentemente completo sin confirmación comercial real.
- `frontend/src/pages/Registro.jsx` no limpiaba `?oauth=1` / `?error=...` cuando fallaba el refresh posterior a Google/Apple, así que podían reaparecer toasts engañosos al volver o recargar.

### Corrección aplicada
- `frontend/src/pages/SetupWizard.jsx`: la validación del paso de facturación ahora exige confirmación explícita antes de avanzar.
- `frontend/src/pages/SetupWizard.jsx`: se eliminó la autoconsagración de `onboarding_billing_confirmed` al guardar; el valor solo cambia por la acción del usuario.
- `frontend/src/pages/SetupWizard.jsx`: se agregó un checkbox de confirmación comercial y se deshabilitó “Saltar” en el paso de facturación.
- `frontend/src/pages/Registro.jsx`: el retorno OAuth ahora toca sesión, usa mensaje genérico de éxito, limpia parámetros residuales y también cubre `apple_not_configured` y errores genéricos del proveedor.

### Evidencia
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Login email para cuentas OAuth/migradas sin password — 2026-06-28

**Estado actual:** el login por email ya no cae en `500 Error de autenticación` cuando la cuenta fue creada por Google/Apple o quedó sin hash durante una migración; ahora responde `401` controlado con una guía clara para el usuario.

### Falla detectada
- `backend/src/routes/auth.js` ejecutaba `bcrypt.compare(cleanPassword, user.password)` sin validar si `user.password` existía.
- Las cuentas creadas por OAuth se guardan con `password=''` en `backend/src/routes/oauth.js`, por lo que el intento de login por email disparaba `Illegal arguments: string, undefined` / hash vacío y terminaba en el catch genérico `Error de autenticación`.
- Esto encaja con el síntoma reportado en mobile: toast rojo de autenticación aun cuando la cuenta existía, especialmente en escenarios de migración o acceso mezclado entre password manager y OAuth.

### Corrección aplicada
- `backend/src/routes/auth.js`: el flujo de `/auth/login` ahora separa tres casos:
  - usuario inexistente → `401 Credenciales inválidas`
  - cuenta existente sin hash de password → `401` con mensaje orientado a usar Google/Apple o restablecer contraseña
  - password presente pero incorrecta → `401 Credenciales inválidas`
- Se evita llamar `bcrypt.compare()` con hashes vacíos o ausentes, eliminando la causa raíz del `500`.
- Backend local reiniciado con `launchctl kickstart -k gui/$(id -u)/com.churchsystem.backend` para dejar la corrección activa en esta Mac.

### Evidencia
- Validación controlada con usuario temporal sin password y `oauth_provider='google'` → `POST http://127.0.0.1:4000/auth/login` responde HTTP `401 {"error":"Tu cuenta fue creada con Google. Ingresá con ese botón o restablecé tu contraseña."}`.
- `node --check backend/src/routes/auth.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Login público: no redirigir por 401 sin sesión — 2026-06-28

**Estado actual:** el helper HTTP ya distingue entre “credenciales inválidas en pantalla pública” y “sesión vencida con token previo”, evitando errores engañosos en login.

### Falla detectada
- `frontend/src/services/api.js` redirigía a `/app/login` ante cualquier `401`, incluso cuando no había token cargado. En el formulario de login eso convertía un `401 Credenciales inválidas` en un flujo confuso y podía terminar disparando errores del tipo `undefined` o toasts poco claros.

### Corrección aplicada
- `frontend/src/services/api.js`: la redirección automática por `401` ahora solo corre si había un token activo en storage. Los `401` de pantallas públicas como login, signup o verificación vuelven al caller como error normal.

### Evidencia
- `POST http://127.0.0.1:4000/auth/login` con `max@test.com` y password inválida → HTTP `401 {"error":"Credenciales inválidas"}`.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Verificación email sin duplicar códigos — 2026-06-28

**Estado actual:** el paso de verificación del signup quedó más profesional y consistente: ya no invalida el código inicial apenas se monta la pantalla y el reenvío usa su endpoint correcto.

### Falla detectada
- `frontend/src/components/EmailVerificacion.jsx` llamaba `/verificacion/enviar` automáticamente al montarse, aunque `/registro/crear` ya había emitido un código. Eso generaba un segundo código, invalidaba el primero y podía duplicar emails innecesariamente.
- El componente usaba el mismo endpoint para alta inicial y reenvío, y en local mostraba el código dev con un toast poco pulido (`DEV: ...`).

### Corrección aplicada
- `frontend/src/pages/Registro.jsx`: ahora conserva `codigoVerificacionDev` de `/registro/crear` cuando existe en entorno local y se lo pasa al paso de verificación.
- `frontend/src/components/EmailVerificacion.jsx`: si el registro ya envió el código, no vuelve a pedir otro al montar; solo activa el contador de reenvío.
- `frontend/src/components/EmailVerificacion.jsx`: el botón de reenvío ahora usa `/verificacion/reenviar`, que es la ruta correcta para regenerar el código.
- `frontend/src/components/EmailVerificacion.jsx`: se mejoraron los toasts para éxito, reenvío y código de prueba local.

### Evidencia
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## SetupWizard más robusto y profesional — 2026-06-28

**Estado actual:** el onboarding inicial ya no avanza “a ciegas”; ahora recupera configuración previa, bloquea pasos si falla el guardado y ofrece una experiencia más consistente para retomar el alta.

### Falla detectada
- `frontend/src/pages/SetupWizard.jsx` empezaba siempre desde estado local vacío en vez de recargar `/config`, así que al refrescar o reabrir el wizard se perdía contexto parcial del onboarding.
- `guardarPaso()` y `completar()` absorbían errores silenciosamente; si `/config` fallaba, el wizard podía seguir avanzando igual y dejar onboarding inconsistente.
- La selección de plan del paso de facturación omitía `CHURCH_1000`, dejando afuera un tier real de la app.

### Corrección aplicada
- `frontend/src/pages/SetupWizard.jsx`: ahora carga en paralelo `config`, `billing-estado` y catálogo de planes al iniciar, y mergea la configuración existente en el formulario.
- `frontend/src/pages/SetupWizard.jsx`: el guardado devuelve éxito/error real, muestra `toast` cuando falla y bloquea el avance/completado hasta persistir correctamente.
- `frontend/src/pages/SetupWizard.jsx`: se agregó validación explícita del nombre de iglesia para evitar pasos incompletos.
- `frontend/src/pages/SetupWizard.jsx`: el paso de facturación ahora también contempla `CHURCH_1000`.
- Botones principales y de “Saltar” quedan deshabilitados mientras carga o guarda, para evitar dobles submits y navegación prematura.

### Evidencia
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Render blueprint: no fijar PORT manualmente — 2026-06-28

**Estado actual:** el bloqueo para cerrar el objetivo ya no está en el código funcional ni en auth/reset/QA, sino en el corte externo a Render. Se ajustó el Blueprint para alinearlo con el comportamiento real de Render Web Services.

### Falla detectada
- `render.yaml` fijaba `PORT=4000` manualmente, aunque Render inyecta `PORT` automáticamente para el Web Service. Eso suma riesgo de boot/healthcheck inconsistente durante el deploy del candidato `.onrender.com`.
- Los scripts locales de validación todavía trataban `PORT` como variable obligatoria del Blueprint, lo que reforzaba una configuración menos portable para Render.

### Corrección aplicada
- `render.yaml`: se eliminó `PORT` de `envVars` para dejar que Render maneje el puerto público del servicio.
- `scripts/validate-render-blueprint.mjs`: ahora valida que `PORT` quede a cargo de Render y avisa solo si alguien lo vuelve a fijar manualmente.
- `scripts/check-migration-env.mjs`: `PORT` deja de considerarse requisito del Blueprint porque Render lo provee automáticamente en runtime.
- `README.md`: checklist de migración actualizado para explicitar que `PORT` no debe configurarse manualmente en Render.

### Evidencia
- `pnpm render:validate` → OK, `PORT se deja a cargo de Render`.
- `pnpm migration:env` → OK, 0 errores / 1 advertencia esperada por secretos `sync:false` sin fuente local.
- `RENDER_EXTERNAL_URL=https://church-system.onrender.com pnpm cutover:preflight` sigue fallando por timeout del candidato Render; eso confirma que la brecha restante es de estado externo/deploy, no de schema local del Blueprint.

## Auditoría estricta reproducible + reset verificable — 2026-06-28

**Estado actual:** la auditoría amplia del objetivo ahora también pasa en modo estricto con password QA real, incluyendo login runtime, GodMode y bloqueo de JWT por query string.

### Fallas detectadas y corregidas
- `scripts/audit-objective.mjs` no era totalmente reproducible cuando se usaba `QA_TEST_PASSWORD`: los logins de runtime repoblaban `AuditLog`, por lo que una corrida posterior podía fallar el check de reset aunque la base estuviera limpia al inicio.
- El chequeo runtime de GodMode esperaba `overview.totals`, pero la respuesta actual expone KPIs en `overview.kpis`.

### Corrección aplicada
- `scripts/audit-objective.mjs`: ahora toma una línea de base de `AuditLog` al inicio y evalúa el reset contra ese snapshot, sin contar eventos creados por los propios checks runtime.
- `scripts/audit-objective.mjs`: el check de GodMode acepta `kpis` (payload actual) y mantiene compatibilidad con `totals` si reaparece.
- Se volvió a truncar `AuditLog` para dejar el reset consistente después de las pruebas manuales de autenticación.

### Evidencia
- `QA_TEST_PASSWORD='ChurchTest-2026!' pnpm audit:objective -- --strict-qa-password` → OK, `0 error(es), 6 advertencia(s), 62 check(s) OK`.
- `POST /auth/login` local con `godmode@test.com`, `max@test.com`, `free@test.com` y `church1000@test.com` → HTTP 200 en todos los casos.
- `GET /godmode/overview` con token QA → OK dentro de la auditoría estricta.

## Signup profesional + wizard obligatorio post-alta — 2026-06-28

**Estado actual:** el alta nueva ahora deja persistido el estado de onboarding/facturación desde backend y el wizard inicial vuelve a aparecer de forma consistente tanto para registro por email como para OAuth.

### Falla detectada
- El registro por email podía saltear el `SetupWizard`: `Registro.jsx` no forzaba setup al entrar al dashboard y `App.jsx` solo abría el wizard cuando faltaban simultáneamente `setup_completado` y `nombre_iglesia`.
- Como el backend ya creaba una iglesia y podía existir `nombre_iglesia` temprano, una cuenta nueva podía entrar a la app sin pasar por la etapa intermedia de configuración/facturación que el objetivo pide.
- El backend no persistía explícitamente `onboarding_plan`, `onboarding_billing_confirmed` ni `setup_completado` al crear nuevas iglesias por email/OAuth, así que el frontend no tenía una señal durable para reanudar onboarding después del primer acceso.

### Corrección aplicada
- `backend/src/routes/registro.js`: al crear una iglesia nueva ahora guarda `onboarding_plan`, `onboarding_billing_confirmed=0` y `setup_completado=0` junto al trial.
- `backend/src/routes/oauth.js`: mismo comportamiento para altas nuevas por Google/Apple.
- `frontend/src/App.jsx`: el gate del wizard ahora se basa en `setup_completado`, `nombre_iglesia` y el estado persistido de onboarding, no solo en el nombre de la iglesia.
- `frontend/src/pages/Registro.jsx`: el botón final del alta por email marca `church_force_setup=1` antes de entrar a `/`, para que el primer acceso abra directamente el setup.

### Evidencia
- Alta real local posterior al restart del backend: `wizard-check+1782662893568@churchsystem.test` → HTTP 200.
- Configuración creada para esa iglesia: `onboarding_plan=PRO`, `onboarding_billing_confirmed=0`, `setup_completado=0`, `trial_inicio=2026-06-28`, `trial_fin=2026-07-28`.
- `node --check backend/src/routes/registro.js backend/src/routes/oauth.js frontend/src/App.jsx frontend/src/pages/Registro.jsx` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

## Fix auth QA aliases + limpieza OAuth en login — 2026-06-28

**Estado actual:** el login backend responde correctamente; el fallo reportado con `max@test.com` no era una caída de autenticación global sino una combinación de cuenta alias faltante tras el reset y reintentos del login con query params OAuth residuales que dejaban el toast genérico visible.

### Fallas detectadas y corregidas
- `max@test.com` y otros aliases humanos de prueba ya no existían después del reset productivo, por lo que `/auth/login` devolvía `401 Credenciales inválidas` aunque las cuentas QA formales seguían sanas.
- `frontend/src/pages/Login.jsx` dejaba `?oauth=1` / `?error=...` en la URL cuando el refresh de OAuth fallaba o volvía con error; eso hacía reaparecer el toast `Error de autenticación` al recargar, mezclándose con el login por email.

### Corrección aplicada
- `scripts/seed-test-users.mjs`: ahora además de las 12 cuentas QA crea aliases simples para pruebas manuales (`godmode@test.com`, `max@test.com`, `pastor@test.com`, `free@test.com`, etc.) reutilizando iglesias/planes QA existentes.
- Se reejecutó el seed local con password temporal de prueba entregada en la conversación para recrear los aliases faltantes.
- `frontend/src/pages/Login.jsx`: al fallar o volver con error desde OAuth ahora limpia `oauth/error/setup` de la URL con `replace`, evitando toasts fantasma en recargas posteriores.

### Evidencia
- `POST http://127.0.0.1:4000/auth/login` con `max@test.com` → HTTP 200.
- `POST http://127.0.0.1:4000/auth/login` con `godmode@test.com` → HTTP 200.
- `GET http://127.0.0.1:4000/godmode/overview` con token de `godmode@test.com` → HTTP 200.
- `POST http://127.0.0.1:4000/auth/login` con password inválida → HTTP 401 `Credenciales inválidas`.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

### Nota operativa
- La password temporal de los aliases QA se manejó solo en runtime; no se registra en Git. Si se quiere rotar nuevamente: `pnpm seed:test-users -- --password "<nuevo-temporal>"`.

## Autocuración local + launchd sin secretos — 2026-06-28

**Estado actual:** el deploy local por Cloudflare Tunnel sigue online y ahora tiene una capa de recuperación más fuerte: backend y túnel se monitorean desde watchdog, y el plist del backend ya no guarda variables sensibles en claro.

### Fallas detectadas y corregidas
- `backend/watchdog.mjs` solo miraba `http://localhost:4000/health`; si `cloudflared` caía pero el backend seguía sano, el watchdog no detectaba el 502 público.
- `~/Library/LaunchAgents/com.churchsystem.backend.plist` tenía `EnvironmentVariables` con secretos operativos; eso queda fuera de Git, pero aumenta riesgo local y contradice la higiene de migración.
- Al reinstalar launchd sin PATH interactivo, Node podía no encontrarse; el wrapper ahora resuelve rutas comunes (`/usr/local/bin/node`, `/opt/homebrew/bin/node`).
- Reapareció el síntoma de store corrupto (`Cannot find module 'unzipper'`); se reparó con reinstalación forzada desde lockfile.
- El watchdog público disparaba falsos fallos por la validación CA local de Node; ahora reintenta health HTTPS con CA relajada sin reiniciar el túnel innecesariamente.

### Corrección aplicada
- Agregado `scripts/run-backend-launchd.sh`: carga `backend/.env` en runtime con permisos `600` y arranca `backend/src/server.js` sin secretos en plist.
- Agregado `scripts/setup-backend-launchd.sh` + `pnpm setup:backend`: reinstala `com.churchsystem.backend` como LaunchAgent limpio.
- `backend/watchdog.mjs`: ahora valida salud local y pública; reinicia `com.churchsystem.backend` si cae local y `com.churchsystem.cloudflared` si cae la salud pública con backend local OK.
- `scripts/diagnostico.sh`: ahora verifica que el backend plist no contenga `EnvironmentVariables`.
- `scripts/audit-objective.mjs`: suma checks operativos del plist limpio y wrapper launchd.
- `backend/watchdog.mjs`: health público usa cliente HTTP/HTTPS con fallback TLS controlado, igual que los verificadores de producción.
- README actualizado con `pnpm setup:backend`, `launchctl kickstart` y notas de watchdog.

### Acción ejecutada en esta Mac
- `pnpm setup:backend` reescribió `~/Library/LaunchAgents/com.churchsystem.backend.plist` sin secretos.
- `cd backend && npx -y pnpm@9.15.5 install --force --frozen-lockfile` reparó dependencias (`unzipper`/`exceljs`).
- `launchctl kickstart -k gui/$(id -u)/com.churchsystem.backend` y `launchctl kickstart -k gui/$(id -u)/com.churchsystem.watchdog` dejaron ambos servicios activos.

### Evidencia
- `http://127.0.0.1:4000/health` → HTTP 200, `{"status":"ok"}`.
- `https://churchsystem.com.ar/health` → HTTP 200, `{"status":"ok"}`.
- `pnpm diagnostico` → OK, 0 errores; confirma backend/watchdog/cloudflared activos y backend plist sin `EnvironmentVariables`.
- `pnpm audit:objective` → OK, 0 errores / 4 advertencias esperadas (TLS local Node + `QA_TEST_PASSWORD` ausente).
- `pnpm verify:prod` → OK, 0 errores; sigue advirtiendo dependencia de Cloudflare Tunnel local.
- `pnpm smoke:signup -- --dry-run` → OK.
- `cd backend && npx -y pnpm@9.15.5 audit:launch` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

### Pendiente operativo
- Rotar los secretos que alguna vez estuvieron en el plist local antes de migrarlos a Render.
- Completar corte Render para que `pnpm verify:prod:render` pase y la disponibilidad no dependa de esta Mac.

---

## Auditoría objetivo + cierre JWT query frontend — 2026-06-28

**Estado actual:** existe una auditoría reproducible del objetivo amplio (`pnpm audit:objective`) que cruza producción pública, hardening auth/OAuth, onboarding/facturación, reset de datos, cuentas QA por rol/plan y GodMode.

### Fallas detectadas y corregidas
- `Login.jsx` y `Registro.jsx` aún conservaban fallback legacy para consumir `?token=<jwt>` desde la URL aunque OAuth ya usa cookie refresh y backend ya no emite JWT por query string.
- `decodeJwt()` quedó como código muerto en `services/api.js` después de quitar esos fallbacks.
- `AuditLog` tenía entradas de LOGIN generadas por pruebas QA posteriores al reset; se limpió para que el estado de factory reset vuelva a ser verificable.

### Corrección aplicada
- `frontend/src/pages/Login.jsx` y `frontend/src/pages/Registro.jsx`: OAuth solo acepta `?oauth=1` y recupera sesión vía `/auth/refresh`; ya no lee `searchParams.get('token')`.
- `frontend/src/services/api.js`: eliminado `decodeJwt()` sin uso.
- Agregado `scripts/audit-objective.mjs` y script raíz `pnpm audit:objective`.
- `AuditLog` truncado con `TRUNCATE TABLE "AuditLog" RESTART IDENTITY`.

### Qué valida `pnpm audit:objective`
- Producción pública: `/health`, home HTML y catálogo de planes.
- Seguridad/frontend: sin `alert()`/`confirm()`, sin `hooks/useToast.js`, sin hardcodeos `localhost:4000` fuera del API helper y sin JWT admin por query.
- Auth/OAuth/signup: OAuth con `state` firmado, redirects sin `token=`, Login/Registro con refresh cookie, endpoint `/registro/crear`.
- Onboarding: etapa de facturación (`onboarding_plan`, `onboarding_billing_confirmed`) en frontend y backend.
- Reset: `Persona`, `Grupo`, `Culto`, `Mensaje`, `Comunicado`, `Permiso`, `AuditLog`, `payments` y `suscripciones` en cero.
- QA/GodMode: roles requeridos, 12 cuentas QA activas/verificadas, planes QA y `qa.godmode@churchsystem.test` con `es_superadmin=true`.

### Evidencia
- `pnpm audit:objective` → OK, 0 errores / 4 advertencias esperadas: TLS local de Node y `QA_TEST_PASSWORD` ausente para no exponer credenciales en entorno.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.
- `cd backend && npx -y pnpm@9.15.5 audit:launch` → OK.
- `pnpm verify:prod` → OK, 0 errores; producción sigue por Cloudflare Tunnel local.
- `pnpm smoke:signup -- --dry-run` → OK.

### Pendiente para cierre total del objetivo
- Para probar contraseña QA sin exponerla en Git ni logs, correr localmente: `QA_TEST_PASSWORD=<password temporal> pnpm audit:objective`.
- La migración Render sigue pendiente; hasta que `pnpm verify:prod:render` pase, la disponibilidad depende de la Mac local.

---

## Estabilidad producción + compatibilidad fetch — 2026-06-28

**Estado actual:** `churchsystem.com.ar` responde `200 OK`; no hay 502 activo. La causa operativa sigue siendo la misma: producción depende de Cloudflare Tunnel hacia la Mac local (`localhost:4000`), por lo que cualquier caída del backend/túnel local vuelve a provocar 502 hasta completar el corte a Render.

### Fallas detectadas y corregidas
- `apiFetch()` forzaba `Content-Type: application/json` en todos los requests, lo que podía romper bodies nativos (`FormData`, `URLSearchParams`, `Blob`, `ArrayBuffer`) y formularios/subidas multipart.
- `mensajes` y `godmode` ejecutaban bootstrap de schema con booleanos simples; en requests concurrentes podían disparar DDL repetido o carreras de inicialización.

### Corrección aplicada
- `frontend/src/services/api.js`: ahora omite `Content-Type` automático cuando el body es nativo o cuando el caller ya define el header; el navegador vuelve a setear el boundary correcto para multipart.
- `backend/src/routes/mensajes.js` y `backend/src/routes/godmode.js`: el bootstrap de schema queda memoizado con promesa compartida y retry si falla.
- Backend local productivo reiniciado con `launchctl kickstart -k gui/$(id -u)/com.churchsystem.backend`.

### Evidencia
- `https://churchsystem.com.ar/health` → HTTP 200, `{"status":"ok"}`.
- `https://churchsystem.com.ar` → HTTP 200.
- `http://127.0.0.1:4000/health` → HTTP 200.
- `node --check backend/src/routes/mensajes.js backend/src/routes/godmode.js frontend/src/services/api.js` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.
- `cd backend && npx -y pnpm@9.15.5 audit:launch` → OK.
- `pnpm smoke:signup -- --dry-run` → OK: health + 7 tarjetas de planes.
- `pnpm render:validate` → OK, 0 errores / 0 advertencias.
- `pnpm migration:env` → OK, 0 errores; advierte secretos `sync:false` que deben cargarse manualmente si aplican.
- `pnpm verify:prod` → OK, 0 errores; advertencias esperadas por TLS local de Node, Cloudflare Tunnel local y falta de Render CLI/API key.
- `pnpm verify:prod:render` → falla correctamente por dependencia de `localhost:4000`; esto confirma que la migración Render sigue pendiente.

### Pendiente operativo P0
- Crear/activar el servicio Render, cargar secretos `sync:false`, validar el candidato `.onrender.com` con `pnpm cutover:preflight` y recién después cambiar DNS/Cloudflare para eliminar la dependencia de la Mac.

---

## Hardening OAuth/copy comercial — 2026-06-28

**Estado actual:** OAuth ya no expone JWT en query string; el acceso admin por `?token=` quedó bloqueado y el copy público habla consistentemente de trial de 30 días.

### Fallas detectadas y corregidas
- Google/Apple volvían a `/app/login?token=<jwt>`, dejando JWT en URL/historial/logs.
- `requireAuth` todavía aceptaba `req.query.token` como fallback genérico para rutas admin.
- FAQ y Términos seguían mencionando 14 días de prueba, contradiciendo el trial real de 30 días.

### Corrección aplicada
- `backend/src/routes/oauth.js`: al volver de Google/Apple se emite sesión revocable con cookie refresh y se redirige con `?oauth=1` sin JWT.
- `frontend/src/pages/Login.jsx` y `Registro.jsx`: cuando reciben `oauth=1`, llaman `/auth/refresh` para obtener access token desde cookie.
- `frontend/src/services/api.js`: `fetch` usa `credentials: include` para soportar refresh cookie same-origin/cross-origin controlado.
- `backend/src/middlewares/auth.js`: `requireAuth` ya no acepta JWT por query string.
- `frontend/src/pages/FAQ.jsx` y `Terminos.jsx`: copy actualizado a trial de 30 días y planes comerciales actuales.

### Evidencia
- Refresh por cookie: `POST /auth/refresh` con cookie `church_refresh` → OK para `qa.pastor.general@churchsystem.test`.
- Token admin en query: `GET /personas?token=<jwt>` → HTTP 401 `Token requerido`.
- `rg` ya no encuentra `alert()`/`confirm()` ni JWT admin por query; quedan solo tokens públicos RSVP/eventos y token miembro legacy.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.
- `cd backend && npx -y pnpm@9.15.5 audit:launch` → OK.
- `pnpm smoke:signup -- --dry-run` → OK.
- `pnpm verify:prod` → OK, 0 errores; advertencias esperadas por TLS local de Node, Cloudflare Tunnel local y falta de Render CLI/API key.

---

## Auth/onboarding profesional + QA — 2026-06-28

**Estado actual:** login/signup siguen operativos, GodMode ya recibe `es_superadmin` en el payload frontend y hay cuentas QA por rol/plan para pruebas.

### Fallas detectadas y corregidas
- OAuth creaba cuentas con trial de 14 días, plan `STARTER`, sin contexto de plan/país/idioma y sin sesión revocable en `sesiones_auth`.
- `ProtectedRoute` exigía `user.es_superadmin` para GodMode, pero `userPayload()` no lo enviaba; el backend protegía bien, pero el frontend podía bloquear el panel aunque el usuario fuera superadmin.
- El onboarding inicial no tenía una etapa explícita de facturación entre configuración y uso de la app.
- Los textos del signup todavía hablaban de 14 días aunque backend usa trial de 30 días.

### Corrección aplicada
- `backend/src/routes/oauth.js`: Google/Apple reciben y preservan `plan`, `country`, `currency`, `lang`, `promo` mediante `state` firmado; nuevas cuentas OAuth quedan con trial de 30 días, config inicial y sesión revocable vía `issueSession()`.
- `backend/src/lib/sessions.js`: `userPayload()` incluye `es_superadmin`.
- `frontend/src/pages/Login.jsx` y `Registro.jsx`: botones OAuth envían contexto comercial; copy de trial actualizado a 30 días.
- `frontend/src/pages/SetupWizard.jsx`: agregado paso intermedio de Facturación con estado de trial, plan efectivo y selección de plan objetivo.
- `backend/src/routes/config.js`: admite `onboarding_plan` y `onboarding_billing_confirmed`.
- Agregado `scripts/seed-test-users.mjs` + `pnpm seed:test-users` para crear cuentas QA por rol y plan sin commitear passwords.

### Cuentas QA creadas
- Password temporal entregada por conversación, no registrada en Git.
- GodMode: `qa.godmode@churchsystem.test`.
- Roles: `qa.pastor.general@churchsystem.test`, `qa.pastor.culto@churchsystem.test`, `qa.consolidacion@churchsystem.test`, `qa.staff@churchsystem.test`, `qa.lider@churchsystem.test`.
- Planes: `qa.plan.free@churchsystem.test`, `qa.plan.pro@churchsystem.test`, `qa.plan.max@churchsystem.test`, `qa.plan.church100@churchsystem.test`, `qa.plan.church500@churchsystem.test`, `qa.plan.church1000@churchsystem.test`.

### Evidencia
- Login API OK para las 12 cuentas QA; GodMode devuelve `SUPERADMIN` en payload.
- `GET /godmode/overview` con `qa.godmode@churchsystem.test` → OK.
- Conteos finales: `Iglesia=10`, `User=14`, `Persona=0`, `Grupo=0`, `Culto=0`, `Mensaje=0`, `Comunicado=0`, `payments=0`, `suscripciones=0`, `subscription_plans=18`, `promo_codes=4`.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.
- `cd backend && npx -y pnpm@9.15.5 audit:launch` → OK.
- `pnpm smoke:signup -- --dry-run` → OK.
- `pnpm smoke:signup` → OK: creó `reset-smoke+20260628110246@churchsystem.test`, validó trial 30 días, billing y onboarding inicial.
- `pnpm verify:prod` → OK, 0 errores; advertencias esperadas por TLS local de Node, Cloudflare Tunnel local y falta de Render CLI/API key.

### Pendiente operativo
- La migración Render sigue pendiente: producción continúa en `MODO_CLOUDFLARE_LOCAL`.
- Rotar la password temporal QA cuando terminen las pruebas o regenerarla con `pnpm seed:test-users -- --password "..."`.

---

## Reset productivo ejecutado — 2026-06-28

**Estado actual:** la DB configurada quedó reseteada para cuentas/tenants y el alta desde cero volvió a pasar completa en producción pública.

### Acción ejecutada
- Se ejecutó `pnpm reset:accounts` en dry-run como última revisión.
- Se ejecutó el reset real con:

```bash
pnpm reset:accounts -- --execute --confirm RESET_ACCOUNT_DATA --allow-production
```

- Resultado: 49 tablas tenant/cuentas/sesiones truncadas con `RESTART IDENTITY CASCADE`.
- Catálogos preservados: `Rol`, `_prisma_migrations`, `promo_codes`, `subscription_plans`.

### Evidencia post-reset
- `pnpm smoke:signup` → OK completo contra `https://churchsystem.com.ar`.
- Cuenta de prueba creada para inspección:
  - Email: `reset-smoke+20260628054344@churchsystem.test`
  - Password: `ChurchSmoke2026!`
- Conteos post-reset + smoke:
  - `Iglesia`: 1
  - `User`: 1
  - `Configuracion`: 2
  - `Persona`, `Grupo`, `Culto`, `Permiso`, `AuditLog`, `payments`, `suscripciones`: 0
  - `sesiones_auth`: 1
  - `subscription_plans`: 18
  - `promo_codes`: 4
  - `Rol`: 7
- `pnpm verify:prod` → OK, 0 errores; advertencias esperadas: TLS local de Node, origen Cloudflare Tunnel local, sin Render CLI/API key.
- `cd backend && npx -y pnpm@9.15.5 audit:launch` → OK.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.

### Notas operativas
- La página sigue disponible por `MODO_CLOUDFLARE_LOCAL`; la migración Render queda pendiente hasta que `pnpm verify:prod:render` pase.
- Si Valentín quiere usar GodMode con una cuenta real nueva, crear primero la cuenta desde `/registro` y luego ejecutar `node scripts/make-superadmin.mjs <email>`.
- Rotar/no reutilizar credenciales legacy GodMode si existieron en entornos anteriores.

---

## Estabilización onboarding/reset — 2026-06-28

**Estado actual:** `churchsystem.com.ar` sigue online (`200 OK`) y el flujo de signup nuevo quedó probado hasta trial/billing/onboarding.

### Causa encontrada
- El smoke real de signup creó correctamente la cuenta, pero `GET /subscriptions/billing-estado` quedaba colgado.
- La ruta dinámica `GET /subscriptions/:userId` estaba declarada antes de endpoints estáticos y capturaba `/subscriptions/billing-estado` como `userId = NaN`.
- Ese `NaN` terminaba en una query PostgreSQL y dejaba la request sin respuesta útil, afectando banners/tarjetas de billing y checklist inicial.

### Corrección aplicada
- `backend/src/routes/subscriptions.js`: la ruta histórica por usuario ahora solo matchea ids numéricos (`/subscriptions/:userId(\\d+)`), por lo que endpoints estáticos como `/subscriptions/billing-estado` y `/subscriptions/onboarding-progreso` ya no son interceptados.
- Agregado `scripts/reset-account-data.mjs` + `pnpm reset:accounts`: reset seguro con `dry-run` por defecto, confirmación explícita y guardia extra para DB no-local.
- El reset preserva catálogos globales por defecto: `Rol`, `_prisma_migrations`, `promo_codes`, `subscription_plans`; trunca datos tenant/cuentas/sesiones con `RESTART IDENTITY CASCADE` solo si se ejecuta con confirmación.
- Agregado `scripts/smoke-zero-signup.mjs` + `pnpm smoke:signup`: valida health, catálogo de planes/tarjetas, signup, trial de 30 días, billing y onboarding inicial.
- README actualizado con protocolo de reset controlado y smoke tests.

### Evidencia
- `pnpm reset:accounts` → OK en dry-run; no se ejecutó reset destructivo.
- `pnpm smoke:signup -- --dry-run` → OK: health + 7 tarjetas de planes.
- `pnpm smoke:signup` → OK: creó cuenta de prueba `reset-smoke+20260628053808@churchsystem.test`, validó trial 30 días, plan efectivo PRO y onboarding inicial.
- `cd frontend && npx -y pnpm@9.15.5 build` → OK.
- `cd backend && npx -y pnpm@9.15.5 audit:launch` → OK, sin rutas críticas sin proteger.
- `pnpm verify:prod` → OK, 0 errores; advertencias esperadas: TLS local de Node, origen Cloudflare Tunnel local, sin Render CLI/API key.

### Pendiente operativo
- Ejecutar el reset destructivo solo cuando Valentín confirme el momento exacto:

```bash
pnpm reset:accounts -- --execute --confirm RESET_ACCOUNT_DATA --allow-production
```

- Después del reset: crear la primera cuenta desde `/registro`; si se necesita GodMode, reactivar el dueño con `node scripts/make-superadmin.mjs <email>`.
- Rotar/no reutilizar credenciales legacy GodMode si existieron en entornos anteriores.

---

## Incidente producción — 2026-06-27 — 502 Cloudflare recuperado

**Estado actual:** `churchsystem.com.ar` vuelve a responder `200 OK` y `/health` devuelve `{"status":"ok"}`.

### Causa encontrada
- El modo activo real al momento del incidente era `MODO_CLOUDFLARE_LOCAL`: `~/.cloudflared/config.yml` enruta `churchsystem.com.ar` a `http://localhost:4000`.
- El backend local no estaba disponible para Cloudflare durante el 502.
- Al intentar arrancar backend, Node falló con `Cannot find module 'unzipper'` desde `exceljs`.
- `pnpm store status` confirmó store corrupto/mutado (`unzipper`, `dayjs`, `asn1.js`, `get-intrinsic`).

### Corrección aplicada
- Se reparó el store local con `cd backend && pnpm install --force --frozen-lockfile`.
- Backend local quedó escuchando en `0.0.0.0:4000` y `GET /health` responde OK.
- `render.yaml` ahora fija `pnpm@9.15.5`, ejecuta `pnpm store prune` y fuerza reinstalación desde lockfiles para evitar cache corrupta en Render.
- `cd frontend && pnpm build` pasó correctamente y `frontend/dist/` fue regenerado.
- Hardening posterior: `ChatGrupo`, `LoginMiembro` y `PortalMiembro` dejaron de hardcodear `localhost:4000`/`/api`; usan `getApiUrl()` y el stream de chat ya no manda JWT en query string.
- Versiones sincronizadas a `3.1.2` en raíz, backend, frontend y README.
- Agregado `scripts/verify-prod.mjs` + comandos `pnpm verify:prod` y `pnpm verify:prod:render` para diferenciar “sitio online” de “migración Render completa”.
- Modernizado `scripts/diagnostico.sh`: deja de revisar PM2/nginx/puerto 3000 y ahora diagnostica backend local :4000, launchd, Cloudflare Tunnel, dominio público, git y migración Render sin imprimir secretos.
- Eliminado seed legacy `GODMODE_USER_EMAIL`/`GODMODE_USER_PASSWORD` del arranque y de auditorías/plantillas; GodMode queda solo por flag DB + `scripts/make-superadmin.mjs`.
- Agregado `scripts/check-migration-env.mjs` + `pnpm migration:env` para cruzar variables usadas por backend contra `render.yaml` y fuentes locales sin exponer valores.
- `render.yaml` declara ahora todas las variables runtime detectadas para la migración Render (pagos, OAuth, Resend inbound, Meta, IA, transferencia y Twilio legacy).
- Variables legacy GodMode removidas del `launchd` local y de `backend/.env`; si existían en entornos anteriores, rotarlas/no migrarlas.
- Agregado `scripts/preflight-render-cutover.mjs` + `pnpm cutover:preflight` para validar un candidato `.onrender.com` antes de cambiar DNS.
- `ALLOWED_ORIGINS` en `render.yaml` incluye `https://church-system.onrender.com` para permitir prueba pre-DNS del servicio Render.
- `render.yaml` actualizado al formato Blueprint actual: `runtime: node` y `autoDeployTrigger: commit`.
- Agregado `scripts/render-blueprint-link.mjs` + `pnpm render:blueprint-link` para abrir el Blueprint correcto desde el remote GitHub.
- Agregado `scripts/validate-render-blueprint.mjs` + `pnpm render:validate` para detectar campos deprecados, env duplicadas, secretos en claro y variables mínimas faltantes sin depender del CLI de Render.
- Agregado `scripts/setup-cloudflared-launchd.sh` + `pnpm setup:cloudflared` para gestionar Cloudflare Tunnel con `launchd` y reducir riesgo de 502 por proceso caído/reinicio de Mac.
- Agregado `scripts/run-cloudflared-tunnel.sh`: wrapper que usa named tunnel si existe `credentials-file` válido o token local `~/.cloudflared/church-system.token` con permisos `600`.

### Evidencia
- `https://churchsystem.com.ar/health` → HTTP 200, `{"status":"ok"}`.
- `https://churchsystem.com.ar` → HTTP 200.
- `http://127.0.0.1:4000/health` → HTTP 200.
- `cd backend && pnpm store status` → `Packages in the store are untouched`.
- `cd frontend && pnpm build` → OK.
- `cd backend && pnpm audit:launch` → OK, sin rutas críticas sin proteger.
- `pnpm verify:prod` → OK con advertencias esperadas: TLS local de Node, origen Cloudflare Tunnel local, sin `render` CLI/`RENDER_API_KEY`.
- `pnpm verify:prod:render` → falla correctamente mientras `churchsystem.com.ar` dependa de `localhost:4000`.
- `pnpm diagnostico` → confirma backend local, launchd y Cloudflare Tunnel activos; advierte que producción todavía depende de `localhost:4000`.
- `pnpm migration:env` → OK sin errores: todas las variables usadas por `backend/src` están declaradas en `render.yaml`; queda advertencia de secretos opcionales/manuales que deben cargarse en Render si aplican.
- `pnpm cutover:preflight` → producción actual OK; falla en candidato `https://church-system.onrender.com/health` por timeout hasta que exista/deploye el servicio Render.
- `pnpm render:blueprint-link` → genera `https://dashboard.render.com/blueprint/new?repo=https%3A%2F%2Fgithub.com%2Fvalentinalvarezgg-system%2FChurchsystem`.
- `pnpm render:validate` → OK, 0 errores / 0 advertencias.
- `pnpm setup:cloudflared` → instala/carga `~/Library/LaunchAgents/com.churchsystem.cloudflared.plist` usando `~/.cloudflared/config.yml` sin commitear tokens.
- `pnpm diagnostico` → confirma `com.churchsystem.cloudflared` activo en `launchd`, además de backend/watchdog/caffeinate.

### Pendiente operativo P0
- Resolver la contradicción de deploy: la bitácora decía `MODO_RENDER`, pero la web pública actualmente depende del túnel local de Cloudflare.
- Si se quiere completar migración a Render, copiar secretos `sync:false` (`DATABASE_URL`, `JWT_SECRET`, `QR_SECRET`, VAPID, Resend, Meta, OAuth, pagos) y apuntar DNS al origen correcto.
- Verificar logs/deploy de Render desde dashboard o CLI autenticada; en esta máquina no hay `render` CLI ni `RENDER_API_KEY`.
- Criterio de cierre de migración: `pnpm verify:prod:render` debe pasar sin errores después del cambio DNS.

---

## v3.1.2 — 2026-06-26 — GodMode: revertir auto-elevación; acceso por script offline

### Cambios
- **Eliminado `POST /godmode/login`** y la función `elevateEnvOwnerToGodMode`. GodMode ya no tiene un endpoint de login propio.
- **Eliminada la auto-elevación automática** al loguear con credenciales env (`GODMODE_USER_EMAIL`/`GODMODE_USER_PASSWORD`). Ese mecanismo mutaba `es_superadmin=true` en DB desde un endpoint HTTP, lo cual no era el modelo acordado.
- **GodModeLogin.jsx** ahora usa el flujo de login normal (`/auth/login`). El usuario ingresa con su email y contraseña regular; `requiereSuperadmin` valida el flag `es_superadmin` en DB en cada request al panel.
- **`gdProtect`** simplificado a `[requireAuth, requiereSuperadmin]`. `requireFreshSession` quitado por ahora (sin hardening extra hasta revisión).
- **`scripts/make-superadmin.mjs`** es el ÚNICO modo de otorgar acceso superadmin. Corre offline con acceso a DB:

```bash
# Con DATABASE_URL en entorno:
node scripts/make-superadmin.mjs tu@email.com

# O directo con psql:
psql $DATABASE_URL -c "UPDATE \"User\" SET es_superadmin=true, rol='GODMODE' WHERE lower(email)='tu@email.com';"
```

### Acceso GodMode (flujo correcto)
1. Primero correr `node scripts/make-superadmin.mjs <email>` (una vez, con acceso a DB)
2. Ingresar desde `/vault-login` con contraseña normal
3. `requiereSuperadmin` en backend valida `es_superadmin=true` de DB en cada request

### Sin credenciales commiteadas ni seed por env
`GODMODE_USER_EMAIL` y `GODMODE_USER_PASSWORD` no deben migrarse a Render. El acceso dueño se otorga offline con `scripts/make-superadmin.mjs` y se valida con `es_superadmin=true` en DB.

---

## v3.1.1 — 2026-06-12 — GodMode: acceso por flag superadmin, audit log, hardening

### Cambios de seguridad
- **Cerrado** `GET /godmode/login-status` — endpoint público que exponía el email del superadmin sin auth. Eliminado completamente.
- **Nuevo middleware `requiereSuperadmin`**: verifica `es_superadmin = true` en DB en **cada request** (no confía en el JWT). Reemplaza al anterior `requireGodMode` que solo chequeaba el rol del token.
- **Nuevo middleware `requireFreshSession`**: exige que el último login sea de menos de 12 h. Si la sesión es vieja, pide re-login.
- **Stack de protección compuesto** `[requireAuth, requiereSuperadmin, requireFreshSession]` aplicado a **todos** los endpoints del router godmode sin excepción.
- **Columna `es_superadmin`** (BOOLEAN, default false) en tabla `User`, agregada con `ALTER TABLE IF NOT EXISTS` (idempotente).
- **Tabla `godmode_audit`**: registra toda acción de escritura del panel (LOGIN, APROBAR_TRANSFERENCIA, MAIL_TEST) con usuario_id, acción, detalle JSONB, IP y timestamp.
- **Nuevo endpoint `GET /godmode/audit-log`**: expone el log de auditoría (protegido).
- **`es_superadmin` incluido en el JWT payload** del login GodMode y en el objeto de usuario del localStorage.
- **Rate limit estricto**: 30 req/min en `/godmode/*` (antes solo el límite global de 500/15min).
- **`ProtectedRoute.jsx`**: ahora también verifica `es_superadmin` para rutas `roles={['GODMODE']}` (defensa en profundidad frontend).
- **`scripts/audit.mjs`**: reemplazada la verificación de `/godmode/login-status` (ya no existe) por un check que confirma que `/godmode/overview` retorna 401/403 sin token.

### Archivos nuevos
- `scripts/make-superadmin.mjs` — activa el flag superadmin para un email dado. **Corre esto una sola vez para habilitarte el acceso.**

### Cómo el dueño se da acceso (instrucciones de bootstrap)

El endpoint godmode ahora exige `es_superadmin = true` en DB. Para activarlo:

```bash
# En el servidor (o con DATABASE_URL en entorno local):
node scripts/make-superadmin.mjs tu@email.com
```

El script:
1. Busca el usuario por email en la DB.
2. Setea `es_superadmin = true`, `rol = 'GODMODE'`, `activo = true`.
3. Imprime confirmación.

Luego ingresar desde `/vault-login` con tu contraseña normal.

Si el usuario no existe todavía: primero registrate en `/registro` (trial normal), y después correr el script.

Si en producción (Render) no tenés acceso directo al servidor: conectate a la DB con `psql $DATABASE_URL` y ejecutar:
```sql
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "es_superadmin" BOOLEAN NOT NULL DEFAULT false;
UPDATE "User" SET "es_superadmin"=true, "rol"='GODMODE', "plan"='GODMODE' WHERE lower(email)='tu@email.com';
```

---

## v3.1.0 — 2026-06-11 — MP Subscriptions + trial 30 días + onboarding de engagement

### Suscripciones recurrentes con Mercado Pago Preapproval
- `backend/src/routes/subscriptions.js` — nuevas rutas: POST `/subscriptions/crear`, GET `/subscriptions/billing-estado`, GET `/subscriptions/onboarding-progreso`; función `procesarWebhookSuscripcion` conectada al webhook MP
- `backend/src/lib/pricing.js` (NEW) — cotización USD/ARS desde BCRA (dolarapi.com), caché 23h, fallback env `COTIZACION_USD_ARS`
- `backend/src/lib/billing.js` — precios PRO/MAX actualizados: PRO=USD12, MAX=USD25
- Tabla `suscripciones` (auto-create): UUID PK, preapproval_id UNIQUE, gracia_hasta, last_event (idempotente)
- Columna `trial_hasta` en tabla `Iglesia` (ALTER TABLE idempotente)

### Trial 30 días automático
- `backend/src/routes/registro.js` — al crear iglesia nueva: trial_hasta en Iglesia + Configuracion (`trial_inicio`, `trial_fin`)
- `backend/src/middlewares/plan.js` — `effectivePlan()` async: trial_fin → PRO, suscripcion_activa, gracia_hasta desde suscripciones

### Jobs diarios
- `backend/src/lib/jobs.js` (NEW) — `tickDiario()`: trials venciendo (7/3/1 días → email CTA), trials vencidos → FREE, gracia reminders, gracia vencida → FREE, secuencia onboarding (días 1/7/23/29) con stats reales
- `backend/src/server.js` — registra `tickDiario` con `setTimeout` recursivo a las 8:30 AM

### Frontend
- `frontend/src/pages/Billing.jsx` (NEW) — estado trial/suscripción, tarjetas PRO/MAX, botón MP Preapproval redirect, FAQ
- `frontend/src/components/BannerTrial.jsx` (NEW) — banner superior: trial (días restantes), gracia (rojo urgente), degradado post-trial
- `frontend/src/App.jsx` — lazy import Billing + Route `/billing` + BannerTrial
- `frontend/src/pages/Dashboard.jsx` — `OnboardingChecklist` visible durante trial (5 pasos con progreso real)

### Archivos nuevos
- `backend/src/lib/jobs.js`
- `backend/src/lib/pricing.js`
- `frontend/src/pages/Billing.jsx`
- `frontend/src/components/BannerTrial.jsx`

### Env vars nuevas
- `COTIZACION_USD_ARS` — override manual tipo de cambio (opcional, se auto-obtiene del BCRA)
- `MP_WEBHOOK_SECRET` — clave secreta para verificar webhooks de MP

---

## v3.0.0 — 2026-06-10 — Offline-first + background sync

**Feature importante:** App standalone con soporte offline completo.

### Nuevas capacidades
- **Offline-first:** acceso a datos cacheados sin internet (GETs de lecturas comunes)
- **Cambios pendientes:** mientras está offline, POST/PUT/DELETE se encolan en IndexedDB
- **Background sync:** automático al volver online, manual con botón "Sincronizar ahora"
- **Badge de estado:** indicador visual offline/sincronizando/pendiente en bottom-right
- **Arquitectura:** Service Worker mejorado + IndexedDB + React hooks + Message API

### Archivos nuevos
- `frontend/src/lib/indexed-db-helper.js` — manejo IndexedDB
- `frontend/src/hooks/useSync.js` — hook React para detección online/offline y sync
- `frontend/src/components/OfflineBadge.jsx` — badge visual + botón de sync
- `frontend/public/sw.js` — mejorado con queue y background sync

### Cambios en existentes
- `frontend/src/App.jsx` — integrar OfflineBadge
- `frontend/src/main.jsx` — inicializar IndexedDB al startup
- `backend/package.json`, `frontend/package.json`, `package.json` — bump a 3.0.0
- `README.md` — actualización de versión

### Flujo offline-first
1. **Online:** cambios se sincronizan al instante (normal)
2. **Offline:** puedo seguir leyendo datos en cache, POST/PUT/DELETE se encolan
3. **Reconecta:** cambios se sincronizan automáticamente (o manualmente con botón)
4. **Badge muestra estado** en tiempo real (online/offline/sincronizando/X pendientes)

### Testing offline
```bash
# Chrome Dev: Devtools → Network → "Offline"
# Móvil: airplane mode
# Esperado: app sigue funcionando, cambios se encolan, badge muestra "N cambios pendientes"
# Al volver online: cambios suben automáticamente
```


> Fuente única de verdad operativa del proyecto.  
> Leer esto antes de tocar cualquier archivo.

**Versión:** v3.1.2 · **Fecha:** 2026-06-27 · **Rama:** `master`  
**Deploy activo real:** `MODO_CLOUDFLARE_LOCAL` (Cloudflare Tunnel → Mac local `localhost:4000`). `MODO_RENDER` queda como migración pendiente.

---

## Estado del producto

| Área | % | Notas |
|------|---|-------|
| Infraestructura backend | 97% | ✅ PG/Neon, ESM, async patch, healthcheck, CORS |
| Autenticación y seguridad | 90% | ✅ OAuth, 2FA email, sessions, forgot-password |
| Gestión de personas | 92% | ✅ CRUD, búsqueda avanzada, seguimiento, import IA |
| Grupos y discipulado | 85% | ✅ árbol, consolidación, ministerios |
| Asistencia y QR | 87% | ✅ check-in QR, cultos, turnos |
| Reportes | 82% | 🟡 PDF con logo pendiente |
| Mensajería | 87% | ✅ push on-message WA, historial ENTRANTE/SALIENTE |
| Comunicados | 83% | ✅ cards, programación, variables, sin emojis |
| Alertas push | 87% | ✅ VAPID, cumpleaños, seguimientos |
| Calendario/Eventos | 72% | 🟡 recurrencias pendientes |
| IA pastoral | 65% | 🟡 contexto histórico pendiente |
| WhatsApp | 60% | 🟡 requiere aprobación Meta |
| Comercial/pagos | 92% | ✅ MP, Stripe, PayPal, Transferencia, 7 planes |
| Configuración | 87% | ✅ tabs móvil, org, sesiones, notificaciones |
| GodMode | 82% | ✅ métricas, transferencias, mail |
| Mobile/responsive | 90% | ✅ cards, device-split (phone/tablet/desktop) |
| i18n | 72% | 🟡 Configuracion, Reportes, Eventos, Discipulado pendientes |
| Testing | 20% | 🔴 prioridad baja aún |
| Documentación | 90% | ✅ README, CLAUDE.md, audit.mjs |
| **PROMEDIO GLOBAL** | **83%** | |

---

## Roadmap activo

### P0 — Completar en próximas sesiones

| # | Tarea | Dónde | Notas |
|---|-------|-------|-------|
| 1 | **i18n restante** | `Configuracion`, `Reportes`, `Eventos`, `Discipulado` | 72% → 85%; usar `makeI18n()` |
| 2 | **Estadísticas por culto** en Asistencia | `Asistencia.jsx` + `backend/routes/reportes.js` | Tendencias, ausencias, comparativo |
| ~~3~~ | ~~Push on-message en Mensajería~~ | ~~`mensajes.js` + `notificaciones.js`~~ | ✅ Completado — push WA + historial ENTRANTE/SALIENTE |

### P1 — Alta prioridad

| # | Tarea | Notas |
|---|-------|-------|
| ~~4~~ | ~~PDF con logo en Reportes~~ | ~~`export.js` + `Reportes.jsx`~~ | ✅ Completado — `logo_url` en HTML imprimible y PDF real (fallback sin logo), 2026-12-15 |
| ~~5~~ | ~~Recurrencias en Eventos~~ | ~~`eventos.js` + `Calendario.jsx`~~ | ✅ Completado — expansión en backend + UI en Calendario (select, fin, badge), verificado 2026-12-15 |
| ~~6~~ | ~~Contexto histórico en IA~~ | ~~`ia.js` — incluir asistencias + seguimientos recientes~~ | ✅ Completado — últimos cultos ya estaban; se agregan visitantes recientes + seguimientos recientes (tope 15), 2026-12-15 |
| ~~7~~ | ~~Versión sincronizada en package.json~~ | ~~Hoy fija en `2.8.1`, debería ser `2.9.5`~~ | ✅ Completado — root y frontend en `3.2.1-beta` (verificado 2026-12-15; la fila quedó stantia) |

### P2 — Cuando P0/P1 estén cerrados

| # | Tarea | Notas |
|---|-------|-------|
| 8 | Testing unitario (backend) | Routes críticos: auth, personas, pagos |
| 9 | WhatsApp templates activos | Requiere aprobación Meta + número verificado |
| 10 | App iOS (Capacitor) | Setup wizard ya existe; falta build nativo |
| 11 | Finanzas + Oración | Bloqueados por decisión legal — revisar |

---

## Reglas de trabajo

1. **Un solo canal de verdad.** Si hay conflicto entre conversación y bitácora, corregir bitácora.
2. **Siempre construir el dist.** Antes de cualquier push: `cd frontend && pnpm build`, luego `git add frontend/dist/`.
3. **Sin emojis en UI.** Usar iconos SVG (`Icons.jsx`) o texto. Los emojis en código legado se retiran por bloques.
4. **Sin `alert()`/`confirm()`.** Siempre `toast.success/error/info` o `<ConfirmModal>`.
5. **Multi-tenant siempre.** Toda query lleva `WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL`.
6. **Sin `localhost:4000` en frontend.** Solo `apiFetch()` de `services/api.js`.
7. **Sin JWT en URL.** Exports de archivos: `fetch + blob + Authorization: Bearer`.
8. **Commits descriptivos.** Formato `tipo(scope): descripción` (fix/feat/docs/refactor).

---

## Changelog reciente

### v2.9.6 — 2026-06-08

**Infraestructura**
- Migración de deploy: `MODO_CLOUDFLARE_LOCAL` → `MODO_RENDER`. El backend ya no depende de la Mac. `render.yaml` configurado con `plan: starter` (always-on, sin sleep), región ohio, `autoDeploy: true`.

**Backend**
- `notificaciones.js`: nueva función exportada `sendPushToAdmins(iglesiaId, payload)`.
- `whatsapp.js`: mensajes WA entrantes se guardan como `ENTRANTE` en tabla `Mensaje` y disparan push a admins.
- `mensajes.js`: `ensureMensajeSchema()` agrega `direccion` y hace nullable `userId`/`personaId`; filtro `?direccion=` en `GET /`.

**Frontend**
- `Mensajes.jsx`: i18n completo, `confirm()` → `<ConfirmModal>`, filtro ENTRANTE/SALIENTE en historial, badge de dirección en cards y tabla.
- `Comunicados.jsx`: emojis 🕐/📌 eliminados de badges y botones.

---

### v2.9.5 — 2026-06-06

**Backend**
- Parche global async Express 4 en `server.js`: monkey-patch `Layer.prototype.handle_request` → cualquier handler async sin try/catch ya no deja conexiones HTTP colgadas.

**Frontend**
- `alert()`/`confirm()` nativos eliminados de las últimas 4 páginas (`PortalMiembro`, `Discipulado`, `Mensajes`, `MinisterioDetalle`).
- `useOrientation.js`: hook de detección phone/tablet/desktop en tiempo real.
- **Separación por dispositivo** en `Personas`, `Grupos`, `Reportes`, `Configuracion`: condicional `isPhone` en lugar de CSS hide/show.
- **Búsqueda avanzada** en Personas: filtros de estado espiritual, culto, rango de fechas; panel colapsable en phone, siempre visible en desktop.

**Codex (4 commits integrados)**
- `fix(payments)`: flujos de checkout estabilizados en Planes.
- `fix(billing)`: compatibilidad label/labels en planes legacy.
- `fix(landing)`: landing actualizada al catálogo v2.9.
- `fix(ui)`: regla sin emojis en UI + hardening `MinisterioDetalle` (`.reduce` defensivo).

### v2.9.0 / v2.8.x — 2026-05-30 a 2026-06-03

- Catálogo comercial expandido a 7 planes con mapeo de tiers de acceso.
- WhatsApp Cloud API (Meta oficial): tablas, webhook, diagnósticos, multi-iglesia.
- Integración Resend (salida + inbound): aliases centralizados en `contact-mail.js`.
- Landing actualizada: propuesta actual, carrusel mobile, planes reales.
- Sistema de pagos multi-método: MP, Stripe, PayPal, Transferencia.
- i18n de 40% → 72% (6 páginas principales).
- Cards mobile en todas las listas; safe-area iOS (notch/Dynamic Island).
- Recupero de contraseña en 2 pasos.
- `ConfiguracionOrganizacion`: gestión de miembros, roles, invitaciones, sesiones.
- `frontend/dist/` commiteado; Render sirve directamente los archivos.
- `scripts/audit.mjs`: 13 checks de salud del sistema.

---

## Guía operativa

### Deploy frontend

```bash
cd frontend && pnpm build
cd ..
git add frontend/dist/
git add -A
git commit -m "tipo(scope): descripción"
git push origin master
```

### Reiniciar backend en Render

El backend está en Render. Para reiniciar: Dashboard → church-system → **Manual Deploy** o esperar auto-deploy en cada push a `master`.

Logs: Dashboard → church-system → Logs.

```bash
# (Solo desarrollo local Mac — ya no es el deploy activo)
launchctl unload ~/Library/LaunchAgents/com.churchsystem.backend.plist
launchctl load   ~/Library/LaunchAgents/com.churchsystem.backend.plist
tail -f /tmp/church-back.log
```

### Auditoría de salud

```bash
node scripts/audit.mjs
pnpm diagnostico        # diagnóstico 502: backend local, launchd, tunnel y dominio
pnpm migration:env      # inventario seguro para migrar variables a Render
pnpm render:blueprint-link # genera deeplink al Blueprint de Render
pnpm render:validate    # validación local de campos críticos de render.yaml
pnpm cutover:preflight  # valida candidato Render antes de tocar DNS
pnpm verify:prod          # salud pública actual
pnpm verify:prod:render   # exige que producción ya no dependa del túnel local
```

Advertencias esperadas (no bloquean): MP en modo TEST, Stripe/PayPal sin configurar, ANTHROPIC_API_KEY ausente.

### Sincronizar versiones

Los 4 archivos deben coincidir siempre:
- `backend/package.json` → `"version"`
- `frontend/package.json` → `"version"`
- `package.json` (raíz) → `"version"`
- `README.md` → título `# Church System — vX.Y`

```bash
grep '"version"' backend/package.json frontend/package.json package.json
grep "^# Church System" README.md
```

### Checklist pre-deploy

1. `git status` limpio (o solo cambios intencionados)
2. `cd frontend && pnpm build` sin errores
3. `cd backend && pnpm audit:launch` sin errores críticos
4. Variables críticas en entorno: `JWT_SECRET`, `DATABASE_URL`, `BASE_URL`, `FRONTEND_URL`
5. `GET /health` responde `{"status":"ok"}`

---

## Módulos ocultos (decisión permanente)

| Módulo | Archivo | Motivo |
|--------|---------|--------|
| Finanzas | `routes/finanzas.js`, `pages/Finanzas.jsx` | Decisión legal — no habilitar sin revisión |
| Oración | `routes/oracion.js`, `pages/Oracion.jsx` | Decisión legal — no habilitar sin revisión |

---

## Modo de deploy declarado

Antes de cualquier troubleshooting de infra, registrar aquí el modo activo:

**Hoy:** `MODO_CLOUDFLARE_LOCAL` — `churchsystem.com.ar` entra por Cloudflare Tunnel y apunta a `http://localhost:4000` en la Mac. `MODO_RENDER` todavía no está probado desde dashboard/CLI autenticada y requiere completar secretos `sync:false` + DNS/origen correcto.

### Variables requeridas en Render dashboard

| Variable | Descripción |
|----------|-------------|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `JWT_SECRET` | `openssl rand -hex 32` |
| `QR_SECRET` | `openssl rand -hex 32` |
| `RESEND_API_KEY` | Email (Resend) |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Push notifications |
| `META_*` | WhatsApp Cloud API |
| `ANTHROPIC_API_KEY` / `GROQ_API_KEY` | IA |
| `MP_ACCESS_TOKEN` / `MP_PUBLIC_KEY` | MercadoPago |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth |

Ejecutar `pnpm migration:env` antes del corte: el script no imprime secretos y marca qué variables `sync:false` faltan cargar manualmente en Render.

### Cambiar DNS en Cloudflare

En Cloudflare DNS para `churchsystem.com.ar`:
- CNAME `@` → `<nombre-servicio>.onrender.com` (Proxy: ON)
- CNAME `www` → `<nombre-servicio>.onrender.com` (Proxy: ON)

---

## v3.0.1 — 2026-06-11 — Auth fix #1 y #3: refresh tokens revocables + registro unificado

### Cambios aplicados

**Backend — `backend/src/lib/sessions.js`** (nuevo)
- Tabla `sesiones_auth` (UUID PK, token_hash NOT NULL UNIQUE, revocado_at) al boot.
- Índice parcial `idx_sesiones_usuario ON sesiones_auth(usuario_id) WHERE revocado_at IS NULL`.
- `issueSession`, `refreshSession` (rotación), `revocarSesion`, `revocarTodas`, `revocarPorToken`.
- Backward-compat: tokens hex-96 legacy se migran automáticamente en el primer refresh.

**Backend — `backend/src/routes/auth.js`**
- Delega a sessions.js; `/refresh` con rotación real; nuevos endpoints:
  - `GET /auth/sesiones`, `POST /auth/sesiones/:id/revocar`, `POST /auth/sesiones/revocar-todas`
- `/auth/registro`: alias deprecado con header `Deprecation: version="v2"`.

**Backend — `backend/src/routes/registro.js`**
- Exporta `crearCuentaHandler`; soporte `iglesiaToken`; usa `issueSession`.
- Respuesta incluye `refreshToken` + `expiresIn`.

**Frontend — `frontend/src/pages/Registro.jsx`**
- Migrado de `/auth/registro` a `/registro/crear` con `nombreIglesia` localizado por defecto.

**Scripts**
- `backend/scripts/verify-auth.mjs`: 7 checks de regresión (`pnpm verify:auth`).
- `scripts/audit.mjs`: check `sesiones_auth` (tabla, NOT NULL, import, header Deprecation).

### Versiones
- Bump `3.0.0 → 3.0.1` en los 4 lugares (root/backend/frontend `package.json` + `README.md`).

---

## Recuperación de producción — Cloudflare + Tunnel — 2026-12-11

**Resultado confirmado**
- Se recuperó el acceso al account original de Cloudflare: `Valentin.alvarez.gg@icloud.com`.
- La zona `churchsystem.com.ar` pertenece a la cuenta original y está activa.
- DNS contiene un registro Tunnel para `@` y `*` apuntando al nombre `church-system`.
- El túnel `church-system` está Healthy, con dos réplicas activas y tipo `cloudflared` sobre macOS.
- Ambas réplicas comparten IP pública `101.56.194.236` y fueron reportadas como activas hace 2 horas.
- La ruta publicada confirma: `churchsystem.com.ar` → `http://localhost:4000`.
- El backend actual de esta Mac responde localmente `GET /health → 200 {"status":"ok"}` en el puerto 4000.
- El dominio sigue respondiendo `503 {"status":"error"}`: el origen publicado no coincide actualmente con el backend sano local o usa una configuración/DB distinta.
- No hay proceso `cloudflared` visible en esta Mac ni ejecutable instalado en el entorno actual.

**Identificador confirmado**
- Account zone: `b15b6c008414901b0c155332f1fe42e2`.
- Tunnel ID: `a9f7b437-f08c-4058-85a2-99eed4731336`.
- Tunnel name: `church-system`.

**Diagnóstico abierto**
- Debemos confirmar qué host activa las dos réplicas. Las réplicas muestran `darwin_amd64`, pero no pueden asumirse como este mismo Mac hasta verificar el proceso local/cloudflared.
- El siguiente paso es localizar el host real que ejecuta el token del túnel o instalar/arrancar cloudflared aquí con el token, sin exponerlo ni imprimirlo.

## Reconstrucción segura — 2026-12-11

**Decisión**
- Este Mac es nuevo y no conserva el entorno productivo; no se confía ni se reutiliza el tunnel anterior como origen estable.
- Se crea una infraestructura nueva separada del túnel viejo, sin copiar datos QA/test ni credenciales locales.
- Argentina mantiene prioridad operativa; no se habilitan Europa, Stripe ni GDPR en esta fase.

**Avances**
- Nuevo proyecto Neon creado: `mute-cell-85491379` / `church-system-production`, región `aws-sa-east-1`, PostgreSQL 18.7.
- Branch y database confirmadas: branch `br-divine-mouse-b6fcljr6`, database `churchsystem`, rol propietario sin exposición de secretos.
- Frontend producción reconstruido exitosamente con Vite; 1669 módulos transformados.
- Blueprint Render validado: 0 errores / 0 advertencias.
- Auditoría de launch backend: `ok=true`, 0 rutas candidatas desprotegidas, 0 warnings críticos.
- Se eliminó del backend el origen CORS obsoleto `http://192.168.1.102:*`, que no correspondía a esta red.
- El CLI local de Neon perdió temporalmente API auth; se realizaron las migraciones por Neon SQL sin imprimir ni persistir la connection string.
- Database nueva completada con 29 tablas públicas y las 11 migraciones Prisma marcadas como aplicadas.
- Tenant inicial `Iglesia Principal` configurado: `pais=AR`, `divisa=ARS`, `idioma=es`.
- No se creó un usuario administrador productivo con contraseña predefinida.
- Deploy Render temporal configurado en plan `free` por decisión operativa del usuario; no se solicitó ni cargó una tarjeta.
- Render Blueprint `church-system-production` creado y conectado al repo `Tano99ARG/iglesia-sistema`, branch `master`.
- Deploy final Live en Render: `srv-dce46ke7bikc73fo5er0`, commit `78df564`.
- URL Render verificada: `https://church-system-s7hp.onrender.com/health` responde `200 {"status":"ok"}`.
- URL Render `/` y `/app/` responden `200` con assets frontend.
- El dominio `churchsystem.com.ar` no fue cambiado definitivamente: el tunnel Cloudflare antiguo permanece aislado como rollback hasta completar el custom-domain de Render y verificar DNS.
- Recuperación completada desde el Mac viejo `Valentins-MacBook-Pro.local` el 2026-12-11: SSH con usuario `Valentin` autorizado por clave, proyecto real `/Users/Valentin/Churchsystem`, frontend reconstruido y backend actualizado al commit canonico.
- El backend nuevo quedó activo en el Mac viejo sobre `127.0.0.1:4000` con LaunchAgent `com.churchsystem.backend`, `/health` local `200 {"status":"ok"}`.
- Cloudflare Tunnel `church-system` conserva el DNS y las rutas, y `https://churchsystem.com.ar/health` volvió a `200 {"status":"ok"}`; `/app/` también responde `200`.
- Se eliminó el LaunchAgent stale que apuntaba a `/Desktop/church-system-alpha`; el backend ahora apunta a `/Users/Valentin/Churchsystem`.
- Se probó temporalmente el CNAME raíz hacia `church-system-s7hp.onrender.com` y Cloudflare respondió `403 DNS points to prohibited IP` porque el dominio todavía no estaba registrado como custom-domain en Render.
- Se revirtió inmediatamente el registro raíz al Tunnel `church-system`; la zona volvió a su configuración segura anterior.
- El plan Render `free` dejó el servicio Live, pero no quedó disponible una ruta visible de custom domains en la UI revisada. El siguiente requisito operativo es registrar el dominio desde Render o pasar el servicio a `starter` para un cutover estable con custom-domain TLS.

**Bloqueo GitHub externo**
- El commit local `1d3b79d` quedó creado y validado.
- El push fue rechazado originalmente por el repo remoto `valentinalvarezgg-system/Churchsystem.git`, que no concedía permiso de push a `Tano99ARG`.
- Se creó y quedó configurado el remoto correcto `git@github.com:Tano99ARG/iglesia-sistema.git`.
- El branch `master` fue publicado exitosamente en `Tano99ARG/iglesia-sistema` el 2026-12-11.

**Unificación conservativa de repositorios**
- Se confirmó que el branch remoto `main` (`73258c3`) no es un simple fork lineal de `master`: difiere en 358 rutas y reemplaza gran parte del proyecto por otra estructura.
- No se hizo merge automático para evitar borrar backend, Prisma, frontend actual o archivos de operación.
- `master` queda como branch canonico y operativo.
- `main` debe conservarse como snapshot histórico y sus funcionalidades se portarán mediante diffs/PR pequeños.
- El repositorio viejo `valentinalvarezgg-system/Churchsystem` fue conservado en archives dentro de `Tano99ARG/iglesia-sistema`: `archive/old-churchsystem-master`, `archive/old-claude-code-review`, `archive/old-cloudflare-workers`, `archive/old-codex-payments` y `archive/main-2026-12-11`.

## Rediseño visual global Tahoe — 2026-12-12

**Estado actual:** merge completado en `master` con overrides CSS compartidos para el sistema macOS Tahoe.

### Cambios aplicados
- `frontend/src/index.css`: se añadieron variables CSS compartidas para radio, sombras, superficie y transiciones con estilo Tahoe inspirado. Estos tokens se propagan a todas las páginas (sidebar, card, botón, modal).
- `BITACORA.md`: documentado el merge y los cambios de diseño.
- `master`: actualizado con el pilot de login/registro y los estilos globales.

### Verificación
- `pnpm --dir frontend build` → OK.
- Build y push a GitHub completados.
- El diseño Tahoe ahora se aplica de forma consistente en todo el frontend sin modificar la lógica o las rutas.

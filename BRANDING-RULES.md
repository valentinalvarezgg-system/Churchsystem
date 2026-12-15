# BRANDING RULES — Church System

> **Versión vigente:** última de Tahoe — *Rediseño visual global Tahoe (2026-12-12)*,
> con el piloto de Login/Registro como referencia visual.
> **Fuente de verdad:** `BITACORA.md` (secciones «Piloto visual macOS Tahoe en Login y Registro»
> y «Rediseño visual global Tahoe») + tokens en `frontend/src/index.css` y
> `frontend/src/theme.css`.
> **Regla de oro:** un solo sistema visual compartido. Ninguna página define su propia
> paleta, radios u sombras: todo sale de las variables CSS de `index.css`/`theme.css`.

---

## 1. Principio general (Tahoe global)

- El diseño Tahoe se aplica de forma **consistente en todo el frontend** sin modificar
  la lógica ni las rutas (`BITACORA.md`, «Rediseño visual global Tahoe»).
- Los tokens compartidos (radio, sombras, superficie, transiciones) se propagan a
  **todas las páginas**: sidebar, card, botón y modal.
- Los estilos viven en dos archivos (`AGENTS.md`):
  - `frontend/src/index.css` — base, colores, tokens Tahoe.
  - `frontend/src/theme.css` — spacing, escala de texto y utilidades móvil.
- **Prohibido** hardcodear colores/radios/sombras en componentes o páginas nuevas:
  usar siempre `var(--…)`. Si falta un token, se agrega primero a `index.css`.
- Un cambio visual **no** toca rutas, autenticación, OAuth ni backend.

## 2. Color — paleta violeta de marca

Encabezado del sistema (`index.css`, líneas 1–16): *«Paleta violeta · Inter + Sora ·
Radios premium · Aire visual»*.

### Primario

| Token | Light | Dark (`[data-theme="dark"]`) |
|---|---|---|
| `--primary` | `#6D4AFF` | `#8B7CFF` |
| `--primary-hover` | `#5A3AEF` | `#A195FF` |
| `--primary-soft` | `#E3DFFF` | `#241D45` |
| `--primary-dark` | `#8B5CFF` | `#6D5DFB` |
| `--primary-fill` | `#6D4AFF` | `#6D4AFF` |
| `--primary-glow` | `rgba(109,74,255,0.2)` | `rgba(139,124,255,0.25)` |
| `--gradient` | `linear-gradient(135deg, #6D4AFF 0%, #5A3AEF 100%)` | — |

### Fondos, superficies, bordes y texto

| Token | Light | Dark |
|---|---|---|
| `--bg` / `--bg-2` | `#E9EAEF` / `#DEE0E8` | `#09080D` / `#100E16` |
| `--surface` / `--surface-raised` | `#F7F7F9` / `#FFFFFF` | `#171420` / `#1D1928` |
| `--sidebar-bg` / `--sidebar-border` | `#F4F4F7` / `#E5E7EB` | `#0D0B12` / `#1F1A2E` |
| `--border` / `--border-med` / `--border-strong` | `#D8DAE2` / `#C4C7D3` / `#9CA3AF` | `#292536` / `#393449` / `#524A68` |
| `--text` / `--text-2` | `#111827` / `#4B5563` | `#F9FAFB` / `#D5D9E3` |
| `--text-muted` / `--text-faint` | `#6B7280` / `#9CA3AF` | `#A6AFBF` / `#7A8396` |

### Semánticos (texto / fondo / borde)

| Semántico | Light | Dark |
|---|---|---|
| `--c-success` | `#166534` / `#DFF5E7` / `rgba(34,197,94,0.25)` | `#22C55E` / `#123322` / `rgba(34,197,94,0.2)` |
| `--c-warning` | `#92400E` / `#FCEFD3` / `rgba(245,158,11,0.25)` | `#F59E0B` / `#3A2910` / `rgba(245,158,11,0.2)` |
| `--c-danger` | `#B91C1C` / `#FBD9D9` / `rgba(239,68,68,0.25)` | `#F87171` / `#3A1518` / `rgba(239,68,68,0.2)` |
| `--c-info` | `#1D4ED8` / `#DCE8FD` / `rgba(59,130,246,0.25)` | `#60A5FA` / `#12233F` / `rgba(59,130,246,0.2)` |
| `--c-purple` | `#6D4AFF` / `#E3DFFF` / `rgba(109,74,255,0.25)` | `#A78BFA` / `#241D45` / `rgba(167,139,250,0.2)` |
| `--c-muted` | `#6B7280` | `#7C8494` |
| Nav activa | bg `#E1DCFF`, texto `#5A3AEF`, icono `#6D4AFF` | bg `#241D45`, texto `#F9FAFB`, icono `#8B7CFF` |

- **Fills con texto blanco:** `--c-success-fill` `#166534` · `--c-warning-fill` `#92400E` · `--c-danger-fill` `#B91C1C`, iguales en ambos temas (en light coinciden con el texto semántico; en dark son el paso oscuro del par, para texto blanco ≥4.9:1).

## 3. Forma Tahoe — radios, sombras y transiciones

Definidas en `index.css` («Forma y transición — Tahoe inspired», bloque global Tahoe):

- **Radios:** `--r: 14px` · `--r-sm: 8px` · `--r-input: 14px` · `--r-lg: 18px` ·
  `--r-xl: 20px` · `--r-2xl: 28px`.
- **Transiciones:** `--t: all 0.15s cubic-bezier(.4,0,.2,1)` y, en el bloque global
  Tahoe, `--transition-base: all 0.12s cubic-bezier(.4,0,.2,1)`.
- **Sombras light:** `--shadow-card: 0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03),
  inset 0 1px 0 rgba(255,255,255,.025)`; hover `0 8px 24px rgba(0,0,0,0.08)`;
  botón `--shadow-btn: 0 6px 20px rgba(109,74,255,0.25)`.
- **Sombras dark:** card `0 1px 3px rgba(0,0,0,0.4)`; hover `0 8px 24px rgba(0,0,0,0.5)`.

### Aplicación por componente (bloque «Tahoe global» de `index.css`)

- **Sidebar:** transición `--transition-base` (se desliza en móvil, clase `.open`).
- **Card:** `transition: box-shadow var(--t), transform var(--t)`; fondo `--surface`.
- **Botón:** transición base + borde/sombra; hover con `--shadow-card-hover`;
  foco visible con `outline: 2px solid var(--primary); outline-offset: 2px`.
- **Modal:** `border-radius: var(--r-xl)` y `box-shadow: var(--shadow-card)`;
  header/footer con borde `--border`.

## 4. Tipografía y espaciado

- **Fuentes:** `--font: 'Inter', …` para texto; `--font-title: 'Sora', 'Inter', …`
  para títulos.
- **Escala de texto** (`theme.css`): `--text-xs: 11px` · `label: 12px` · `sm: 13px` · `md: 14px` ·
  `lg: 16px` · `xl: 20px` · `2xl: 28px`.
- **Pesos** (`theme.css`): `--fw-medium: 500` · `semibold: 600` · `bold: 700` ·
  `extrabold: 800`.
- **Espaciado** (`theme.css`): `--space-1: 4px` a `--space-12: 48px` en pasos de 4 px
  (4, 8, 12, 16, 20, 24, 32, 40, 48).

## 5. Referencia visual — piloto Login / Registro

Es el piloto del que nace Tahoe; toda pantalla nueva debe alinearse a él
(`BITACORA.md`, «Piloto visual macOS Tahoe en Login y Registro»):

- Fondo con **gradientes profundos** y card **translúcida**.
- **Misma paleta, profundidad y bordes** del piloto en Registro y en toda página nueva.
- Inputs de **48 px**; botón primario con **microinteracciones**.
- **Animación de entrada** en móvil.
- **Excepción antislop registrada (2026-12-15):** el gradiente violeta y el blur translúcido de esta sección son identidad de marca deliberada; se mantienen solo en el piloto Login/Registro, la landing y superficies overlay puntuales (nav, modal), no como decoración en pantallas internas. Diales: ENERGY 2 / RHYTHM 1 / MOTION 1.

## 6. Mobile-first (obligatorio, 90 % de usuarios)

De `AGENTS.md`, válido también para branding:

- Inputs ≥ 44 px (48 px en Login/Registro), botones ≥ 40 px.
- Tablas → cards en móvil (`.mobile-list` + `.mobile-person-card`).
- Modales → bottom-sheet en `@media (max-width: 767px)`.
- **No** `alert()` / `confirm()` nativos: rompen la UX en iOS/Android.

## 7. Checklist antes de publicar un cambio visual

1. Sin hex/radios/sombras hardcodeados fuera de los tokens de `index.css`/`theme.css`.
2. Light y dark coherentes (todo token nuevo se define en ambos temas).
3. `pnpm --dir frontend build` → OK.
4. Revisión visual de `/app/login` y `/app/registro` (piloto Tahoe).
5. Registrar el cambio en `BITACORA.md` (mover de Pendientes → Estado actual y
   agregar entrada con fecha), como indican `AGENTS.md`/`CLAUDE.md`.

## 8. Logo oficial — «Nodo-C» (2026-12-13)

Pictograma vigente en app, landing y desktop. Reemplazó al antiguo tile
blanco/oscuro con gradiente azul-violeta.

- **Forma:** la C de Church abierta como anillo/órbita (stroke blanco,
  `stroke-dasharray="63.5 18.2"`, `stroke-dashoffset="-9.1"`, línea redondeada)
  con nodo central blanco (círculo r=5), sobre tile de 40×40 con radio 14
  en lienzo 48×48 — el radio coincide con el token `--r`.
- **Color del tile:** token `--primary` (`#6D4AFF` en light). No se agregó
  ningún hex nuevo al sistema: anillo y nodo son `#FFFFFF` fijos.
- **En la app React** se usa un único componente, `BrandLogo.jsx`
  (`BrandMark`), igual en claro y oscuro: **no** usar los SVG estáticos
  light/dark en header/sidebar. El wordmark se compone con variables CSS:
  «Church» en Sora 800 (`var(--font-title)` / `var(--text)`) y «System» en
  Inter 400 (`var(--font)` / `var(--text-2)`), así se adapta solo al tema.
  En pantallas siempre oscuras (piloto Tahoe de Login/Registro) se pasan
  colores explícitos por props (`textColor`/`subtitleColor`).
- **Archivos fuente** (`frontend/public/`): `church-system-icon.svg`
  (pictograma solo; es también `favicon.svg` e `icon.svg`),
  `church-system-logo-light.svg` y `church-system-logo-dark.svg`
  (lockup icono + wordmark para usos sin variables CSS: email, social, PDF,
  slides). `logo-light.svg`/`logo-dark.svg` conservan esos lockups por los
  enlaces ya existentes. Versiones sin metadata C2PA (limpias, ~0,6 KB).
- **Desktop:** el `.icns` de Electron (`local-edition/desktop/build/`) y las
  PNG de `icon-192/512.png` se regeneran desde `church-system-icon.svg`;
  la `dist/` del frontend se sincroniza a `template/` y a los tres payloads.
- **Prohibido** volver al gradiente `#4931FF/#5A3AEF` anterior o dibujar
  variantes del pictograma fuera de `BrandLogo.jsx`.

# BRANDING RULES — Church System

> **Current version:** latest Tahoe — *Tahoe global visual redesign (2026-12-12)*,
> with the Login/Registration pilot as the visual reference.
> **Source of truth:** `BITACORA.md` (sections "macOS Tahoe visual pilot on Login and Registration"
> and "Tahoe global visual redesign") + tokens in `frontend/src/index.css` and
> `frontend/src/theme.css`.
> **Golden rule:** one single shared visual system. No page defines its own
> palette, radii, or shadows: everything comes from the CSS variables in `index.css`/`theme.css`.

---

## 1. General principle (global Tahoe)

- The Tahoe design is applied **consistently across the entire frontend** without modifying
  logic or routes (`BITACORA.md`, "Tahoe global visual redesign").
- Shared tokens (radius, shadows, surface, transitions) propagate to
  **all pages**: sidebar, card, button, and modal.
- Styles live in two files (`AGENTS.md`):
  - `frontend/src/index.css` — base, colors, Tahoe tokens.
  - `frontend/src/theme.css` — spacing, text scale, and mobile utilities.
- **Forbidden** to hardcode colors/radii/shadows in new components or pages:
  always use `var(--…)`. If a token is missing, add it to `index.css` first.
- A visual change **does not** touch routes, authentication, OAuth, or the backend.

## 2. Color — brand violet palette

System header (`index.css`, lines 1–16): *"Violet palette · Geist ·
Premium radii · Visual air"*.

### Primary

| Token | Light | Dark (`[data-theme="dark"]`) |
|---|---|---|
| `--primary` | `#6D4AFF` | `#8B7CFF` |
| `--primary-hover` | `#5A3AEF` | `#A195FF` |
| `--primary-soft` | `#E3DFFF` | `#241D45` |
| `--primary-dark` | `#8B5CFF` | `#6D5DFB` |
| `--primary-fill` | `#6D4AFF` | `#6D4AFF` |
| `--primary-glow` | `rgba(109,74,255,0.2)` | `rgba(139,124,255,0.25)` |
| `--gradient` | `linear-gradient(135deg, #6D4AFF 0%, #5A3AEF 100%)` | — |

### Backgrounds, surfaces, borders, and text

| Token | Light | Dark |
|---|---|---|
| `--bg` / `--bg-2` | `#E9EAEF` / `#DEE0E8` | `#09080D` / `#100E16` |
| `--surface` / `--surface-raised` | `#F7F7F9` / `#FFFFFF` | `#171420` / `#1D1928` |
| `--sidebar-bg` / `--sidebar-border` | `#F4F4F7` / `#E5E7EB` | `#0D0B12` / `#1F1A2E` |
| `--border` / `--border-med` / `--border-strong` | `#D8DAE2` / `#C4C7D3` / `#9CA3AF` | `#292536` / `#393449` / `#524A68` |
| `--text` / `--text-2` | `#111827` / `#4B5563` | `#F9FAFB` / `#D5D9E3` |
| `--text-muted` / `--text-faint` | `#6B7280` / `#9CA3AF` | `#A6AFBF` / `#7A8396` |

### Semantic (text / background / border)

| Semantic | Light | Dark |
|---|---|---|
| `--c-success` | `#166534` / `#DFF5E7` / `rgba(34,197,94,0.25)` | `#22C55E` / `#123322` / `rgba(34,197,94,0.2)` |
| `--c-warning` | `#92400E` / `#FCEFD3` / `rgba(245,158,11,0.25)` | `#F59E0B` / `#3A2910` / `rgba(245,158,11,0.2)` |
| `--c-danger` | `#B91C1C` / `#FBD9D9` / `rgba(239,68,68,0.25)` | `#F87171` / `#3A1518` / `rgba(239,68,68,0.2)` |
| `--c-info` | `#1D4ED8` / `#DCE8FD` / `rgba(59,130,246,0.25)` | `#60A5FA` / `#12233F` / `rgba(59,130,246,0.2)` |
| `--c-purple` | `#6D4AFF` / `#E3DFFF` / `rgba(109,74,255,0.25)` | `#A78BFA` / `#241D45` / `rgba(167,139,250,0.2)` |
| `--c-muted` | `#6B7280` | `#7C8494` |
| Active nav | bg `#E1DCFF`, text `#5A3AEF`, icon `#6D4AFF` | bg `#241D45`, text `#F9FAFB`, icon `#8B7CFF` |

- **Fills with white text:** `--c-success-fill` `#166534` · `--c-warning-fill` `#92400E` · `--c-danger-fill` `#B91C1C`, the same in both themes (in light they match the semantic text; in dark they are the dark step of the pair, for white text ≥4.9:1).

## 3. Tahoe shape — radii, shadows, and transitions

Defined in `index.css` ("Shape and transition — Tahoe inspired", global Tahoe block):

- **Radii:** `--r: 14px` · `--r-sm: 8px` · `--r-input: 14px` · `--r-lg: 18px` ·
  `--r-xl: 20px` · `--r-2xl: 28px`.
- **Transitions:** `--t: all 0.15s cubic-bezier(.4,0,.2,1)` and, in the global
  Tahoe block, `--transition-base: all 0.12s cubic-bezier(.4,0,.2,1)`.
- **Light shadows:** `--shadow-card: 0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03),
  inset 0 1px 0 rgba(255,255,255,.025)`; hover `0 8px 24px rgba(0,0,0,0.08)`;
  button `--shadow-btn: 0 6px 20px rgba(109,74,255,0.25)`.
- **Dark shadows:** card `0 1px 3px rgba(0,0,0,0.4)`; hover `0 8px 24px rgba(0,0,0,0.5)`.

### Application per component ("Tahoe global" block of `index.css`)

- **Sidebar:** `--transition-base` transition (slides in on mobile, class `.open`).
- **Card:** `transition: box-shadow var(--t), transform var(--t)`; background `--surface`.
- **Button:** base transition + border/shadow; hover with `--shadow-card-hover`;
  visible focus with `outline: 2px solid var(--primary); outline-offset: 2px`.
- **Modal:** `border-radius: var(--r-xl)` and `box-shadow: var(--shadow-card)`;
  header/footer with `--border` border.

## 4. Typography and spacing

- **Fonts:** `--font: 'Geist', …` for text; `--font-title: 'Geist', …`
  for titles.
- **Text scale** (`theme.css`): `--text-xs: 11px` · `label: 12px` · `sm: 13px` · `md: 14px` ·
  `lg: 16px` · `xl: 20px` · `2xl: 28px`.
- **Weights** (`theme.css`): `--fw-medium: 500` · `semibold: 600` · `bold: 700` ·
  `extrabold: 800`.
- **Spacing** (`theme.css`): `--space-1: 4px` to `--space-12: 48px` in 4 px steps
  (4, 8, 12, 16, 20, 24, 32, 40, 48).

## 5. Visual reference — Login / Registration pilot

It is the pilot from which Tahoe was born; every new screen must align with it
(`BITACORA.md`, "macOS Tahoe visual pilot on Login and Registration"):

- Background with **deep gradients** and a **translucent** card.
- **Same palette, depth, and borders** as the pilot in Registration and on every new page.
- **48 px** inputs; primary button with **microinteractions**.
- **Entrance animation** on mobile.
- **Registered antislop exception (2026-12-15):** the violet gradient and translucent blur in this section are deliberate brand identity; they are kept only in the Login/Registration pilot, the landing page, and specific overlay surfaces (nav, modal), not as decoration on internal screens. Dials: ENERGY 2 / RHYTHM 1 / MOTION 1.

## 6. Mobile-first (mandatory, 90% of users)

From `AGENTS.md`, also valid for branding:

- Inputs ≥ 44 px (48 px in Login/Registration), buttons ≥ 40 px.
- Tables → cards on mobile (`.mobile-list` + `.mobile-person-card`).
- Modals → bottom-sheet at `@media (max-width: 767px)`.
- **No** native `alert()` / `confirm()`: they break UX on iOS/Android.

## 7. Checklist before publishing a visual change

1. No hex/radii/shadows hardcoded outside the tokens in `index.css`/`theme.css`.
2. Light and dark consistent (every new token is defined in both themes).
3. `pnpm --dir frontend build` → OK.
4. Visual review of `/app/login` and `/app/registro` (Tahoe pilot).
5. Record the change in `BITACORA.md` (move from Pending → Current status and
   add an entry with a date), as indicated by `AGENTS.md`/`CLAUDE.md`.

## 8. Official logo — "Nodo-C" (2026-12-13)

Current pictogram in the app, landing, and desktop. It replaced the old
white/dark tile with a blue-violet gradient.

- **Shape:** the C of Church opened as a ring/orbit (white stroke,
  `stroke-dasharray="63.5 18.2"`, `stroke-dashoffset="-9.1"`, rounded line)
  with a white central node (circle r=5), on a 40×40 tile with radius 14
  on a 48×48 canvas — the radius matches the `--r` token.
- **Tile color:** `--primary` token (`#6D4AFF` in light). No new hex was added
  to the system: the ring and node are fixed `#FFFFFF`.
- **In the React app** a single component is used, `BrandLogo.jsx`
  (`BrandMark`), the same in light and dark: **do not** use the static
  light/dark SVGs in the header/sidebar. The wordmark is composed with CSS variables:
  "Church" in Geist 800 (`var(--font-title)` / `var(--text)`) and "System" in
  Geist 400 (`var(--font)` / `var(--text-2)`), so it adapts to the theme on its own.
  On always-dark screens (Tahoe Login/Registration pilot) explicit
  colors are passed via props (`textColor`/`subtitleColor`).
- **Source files** (`frontend/public/`): `church-system-icon.svg`
  (pictogram only; it is also `favicon.svg` and `icon.svg`),
  `church-system-logo-light.svg` and `church-system-logo-dark.svg`
  (icon + wordmark lockup for uses without CSS variables: email, social, PDF,
  slides). `logo-light.svg`/`logo-dark.svg` keep those lockups for the
  already-existing links. Versions without C2PA metadata (clean, ~0.6 KB).
- **Desktop:** Electron's `.icns` (`local-edition/desktop/build/`) and the
  `icon-192/512.png` PNGs are regenerated from `church-system-icon.svg`;
  the frontend's `dist/` is synced to `template/` and to the three payloads.
- **Forbidden** to go back to the previous `#4931FF/#5A3AEF` gradient or to draw
  variants of the pictogram outside `BrandLogo.jsx`.

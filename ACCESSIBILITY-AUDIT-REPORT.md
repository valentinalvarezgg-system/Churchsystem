# Accessibility Audit Report — Church System (WCAG 2.2 AA)

**Produced by:** audit agent (subagent)  
**Date:** 25/12/2026  
**Scope:** `frontend/src/**/*.jsx` and `frontend/src/**/*.css`  
**Mode:** read-only — no files modified  
**Standard:** WCAG 2.2 Level AA

---

## Methodology

Static analysis of the `.jsx` and `.css` files listed in the task, plus App.jsx, index.css and theme.css. Every criterion mapped to WCAG 2.2. No automated tests run (no axe, no screen reader): severity levels reflect judgment on how much the issue blocks or degrades keyboard / screen reader use.

---

## Executive Summary

The frontend has good foundations (focus-visible on inputs, `aria-expanded` on section toggles, `aria-label` on many icon buttons, `role="dialog"` + `aria-modal="true"` in `Modal.jsx`), but has **critical barriers** on:

- total absence of skip-to-content
- overlays (mobile sidebar, BusquedaGlobal, SetupWizard) with no dialog role, no focus trap, no return focus
- active nav links without `aria-current="page"`
- missing label-input association on many fields (Registro, SetupWizard)
- toasts not announced to screen readers
- animations that ignore `prefers-reduced-motion`
- text and border contrasts below AA threshold in some tokens

---

## Issue Table

| Level | File:line | Issue | WCAG Criterion | Recommended fix |
|---------|-----------|----------|----------------|-----------------|
| Critical | App.jsx:157-243 | No "Vai al contenuto" (skip-to-content) link at the top of the page | 2.4.1 Bypass Blocks, 2.4.3 Focus Order | Add `<a href="#main" class="skip-link">Vai al contenuto</a>` as the first focusable element in the body, with a style visible on focus |
| Critical | Menu.jsx:360 | Sidebar-overlay (`sidebar-overlay`) is a `<div>` with no role, no `aria-modal`, no `aria-label`; closes only on click | 1.3.1 Info and Relationships, 4.1.2 Name, Role, Value | Add `role="dialog"`, `aria-modal="true"`, `aria-label="Menù principale"`; handle Esc; focus trap; return focus to the opening button |
| Critical | Menu.jsx:362 | `<aside class="sidebar">` opened on mobile has no `role="dialog"` / `aria-modal` | 1.3.1, 4.1.2 | Add `role="dialog"` and `aria-modal="true"` when `open` |
| Critical | Menu.jsx:336,473 | Opening the sidebar does not move focus into the dialog; on close it does not return focus to the button that opened it | 2.4.3 Focus Order | Implement focus trap and save/restore of the active element |
| Critical | Menu.jsx:266-272 | Active `NavLink`s use only the `.active` class, never `aria-current="page"` | 2.4.8 Location, 4.1.2 | Add `aria-current={isActive ? 'page' : undefined}` |
| Critical | Menu.jsx:379 | `.search-trigger` is a `<button>` without `aria-label` (visible text + icon, but no explicit accessible name for SR) | 4.1.2 | Add `aria-label={tt('search')}` |
| Critical | Menu.jsx:424-425 | `.nav-section-toggle` has `aria-expanded` (ok) but the ChevronDown icon has no `aria-hidden="true"` | 1.3.1 | Add `aria-hidden="true"` to the decorative icon |
| Critical | Menu.jsx:410-432 | `.nav-item` are `<a>` rendered by `NavLink` — native ok; no issue here | — | — |
| Critical | Menu.jsx:497-494 | Bottom-nav: active `NavLink`s without `aria-current="page"`; the "menu" button (isMenu) is a `<button>` with icon + text, ok, but there is no `aria-current` on the active one | 2.4.8 | Add `aria-current` |
| Critical | Menu.jsx:497-524 | `landscape-rail` uses `NavLink` without `aria-current` and the last menu button has no `aria-label` | 4.1.2, 2.4.8 | Add `aria-label="Apri menù"` and `aria-current` |
| Critical | Registro.jsx:799-898 | Many `<label>`s do not use `htmlFor` (firstName, lastName, churchName, password, confirmPassword) and the inputs have no `id` or `aria-label` | 1.3.1, 3.3.2 | Add `id` on each input and `htmlFor` on the label, or `aria-label` on the input |
| Critical | Registro.jsx:838-853 | Email input has `id="registro-email"` + `htmlFor` (ok); confirmEmail same (ok); but password shows `show/hide` without `aria-label` and without `aria-pressed` / `aria-controls` | 4.1.2 | Add `aria-label="Mostra nascondi password"` and `aria-pressed={showPass}` |
| Critical | Registro.jsx:222-267 | OAuth buttons (Google, Apple) have visible text and SVG; OK for name, but a descriptive `aria-label` is missing if the icon fails to load | 1.1.1, 4.1.2 | Add `aria-label="Accedi con Google"` / "Accedi con Apple" |
| Critical | SetupWizard.jsx:369-848 | Wizard overlay is a fixed `<div>` without `role="dialog"`, without `aria-modal`, without `aria-labelledby`; no focus trap, no return focus | 1.3.1, 2.4.3, 4.1.2 | Add `role="dialog"`, `aria-modal="true"`, `aria-labelledby` on the step's h2; handle Esc; focus trap |
| Critical | SetupWizard.jsx:475-480 | `Field` renders `<label>` without `htmlFor`; the inputs have no `id` | 1.3.1, 3.3.2 | Add generated `id` and `htmlFor` |
| Critical | SetupWizard.jsx:622-634 | Color buttons (palette) have only `title`, no `aria-label`, no `aria-pressed` for the selected state | 4.1.2 | Add `aria-label={t(c.key)}` and `aria-pressed={config.color_primario === c.val}` |
| Critical | SetupWizard.jsx:635-638 | `<input type="color">` without `aria-label` or `id` associated with the label | 1.3.1, 4.1.2 | Add `aria-label={t('customColor')}` |
| Critical | SetupWizard.jsx:585-590 | Billing confirmation checkbox: `<label>` wraps the input (native ok) but the input has no `id`; partially ok | 3.3.2 | Add `id` and `htmlFor` for robustness |
| Critical | BusquedaGlobal.jsx:52-169 | Search overlay portaled to `document.body` without `role="dialog"`, without `aria-modal`, without `aria-label`; input has `id="busqueda-global"` but no associated `<label>` | 1.3.1, 4.1.2, 2.4.3 | Add `role="dialog"`, `aria-modal="true"`, `aria-label="Búsqueda global"`; associate label with the input; focus trap; return focus to the trigger |
| Critical | BusquedaGlobal.jsx:15 | Focus on the input via `setTimeout(..., 50)` — no return focus on close | 2.4.3 | Implement return focus to the element that opened the search |
| Critical | Toast.jsx:76-81 | Toast has no `role="status"` or `aria-live`; not announced to screen readers | 4.1.3 Status Messages | Add `role="status"` and `aria-live="polite"` to the container or to each toast |
| Critical | Toast.jsx:79 | Toast close button uses `×` as text content with `aria-label="Cerrar"` (ok) but is a `<button>` without `type="button"` | 4.1.2 | Add `type="button"` |
| High | App.jsx:81-98 | ErrorBoundary: "Reintentar" button is a `<button>` ok; "Ir al inizio" link is an `<a>` ok; but the area has `aria-hidden="true"` on the decorative circle (ok); h2 title without aria (visually ok) | 2.4.2 | Add `aria-label` or `aria-labelledby` to the error title |
| High | Menu.jsx:360 | `.sidebar-overlay` closes on click but does not handle Esc | 2.1.1 Keyboard | Add `keydown` Escape listener to close |
| High | BusquedaGlobal.jsx:54 | Overlay closes on backdrop click; handles Esc (ok, line 33); but no `aria-label` on the "Esc" kbd | 4.1.2 | Add `aria-label="Cerrar búsqueda"` to the kbd |
| High | Login.jsx:268-286 | OAuth buttons: `onClick` on `<button>`, ok; Google has an SVG without `aria-hidden` and without alternative text on the path (the text "Google" is visible next to it) | 1.1.1 | Add `aria-hidden="true"` to decorative SVGs |
| High | Login.jsx:327-334 | Show/hide password button: no `aria-label`, no `aria-pressed`, icon without `aria-hidden` | 4.1.2, 1.3.1 | Add `aria-label="Mostrar contraseña"` / `aria-pressed={showPass}`; `aria-hidden` on SVG |
| High | Login.jsx:337-342 | rememberMe checkbox: `<label>` wraps the input (native ok) but no `id` on the input, no `htmlFor` | 3.3.2 | Add `id="login-remember"` and `htmlFor` |
| High | Login.jsx:295 | `<form autoComplete="on">` without `aria-label` or `aria-labelledby` | 1.3.1 | Add `aria-label="Iniciar sesión"` |
| High | Login.jsx:308,316 | Placeholders used as the only field indication; the "Email" and "password" `<label>`s are `<label style={S.label}>` without `htmlFor` and the inputs have `id` (ok for email and password) — check: login-email and login-password exist, but the labels do not use htmlFor | 3.3.2 | Add `htmlFor="login-email"` / `htmlFor="login-password"` |
| High | index.css:634-640 | `.input:focus-visible` has `outline: 2px solid var(--primary)` (ok); but `outline: none` on base `.input` (line 633) — focus-visible restores it, partially ok | 2.4.7 | Keep focus-visible; ensure it on all custom buttons |
| High | index.css:723-731 | `.modal-overlay` / `.modal` used by `Modal.jsx` (which has role dialog). The `.modal` CSS has a `slideUp` animation that ignores `prefers-reduced-motion` | 2.2.2, 2.3.3 | Add `@media (prefers-reduced-motion: reduce) { .modal, .modal-overlay { animation: none !important; } }` |
| High | index.css:729,731,832-833,877-879 | Animations `fadeIn`, `slideUp`, `toastIn`, `toastOut`, `shimmer`, `perfil-avatar-spin`, `csSpin`, `csEnter` do not respect `prefers-reduced-motion` (except `perfil-avatar-overlay` and `perfil-avatar-spin` partially at lines 708-711) | 2.2.2 Pause/Stop/Hide, 2.3.3 Animation from Interactions | Add a `@media (prefers-reduced-motion: reduce)` block that disables/reduces all non-essential animations |
| High | index.css:815-829 | `#toast-container` has `pointer-events: none` (base) and `.cs-toast-portal` same (line 99) — ok to not intercept clicks; but toasts are positioned fixed bottom-right, they can cover content on small screens | 1.4.10 Reflow | Check overflow on mobile; add a test at 320px |
| High | theme.css:800-893 | Palette picker: `.palette-item` uses `aria-pressed` (ok); `.palette-circle` is a decorative `<span>` inside the button — ok | 4.1.2 | No issue detected |
| Medium | theme.css:106-115 | `max-width: 100%` on many components — ok for reflow | 1.4.10 | No issue |
| Medium | index.css:917-920 | Very thin custom scrollbar (5px) — difficult for users with reduced mobility | 2.5.5 | Increase minimum scrollbar width or use the native one |
| Medium | index.css:581-622 | `.btn` has implicit `min-height` from padding; on mobile (line 383) `min-height: 40px` — below the recommended 44px (AGENTS.md says ≥40px, WCAG 2.2 AAA is 44x44; AA does not require 44 but it is best practice) | 2.5.8 Target Size (2.2 AA) | Bring buttons to at least 44x44 on mobile |
| Medium | index.css:886-896 | `.pag-btn` is 34x34px — below 44px | 2.5.8 | Increase to 44x44px |
| Medium | index.css:752-760 | `.modal-close` is 30x30px — below 44px | 2.5.8 | Increase to 44x44px |
| Medium | index.css:838-844 | `.toast-close` small, `padding: 2px` — below 44px | 2.5.8 | Increase touch target |
| Medium | index.css:802-808 | `.alert-close` uses `×` without `aria-label`, without `type="button"` | 4.1.2 | Add `aria-label="Cerrar"`, `type="button"` |
| Medium | Menu.jsx:409-411 | `.nav-section-toggle` is a `<button>` with implicit submit type (inside nav, not inside a form — ok, but `type="button"` is better) | 4.1.2 | Add `type="button"` |
| Medium | Menu.jsx:362 | `<aside class="sidebar">` on desktop is always visible (fixed, not overlay) — ok as a navigation region; `aria-label="Navigazione principale"` might be needed | 1.3.1 | Add `aria-label` |
| Medium | App.jsx:67-74 | `PageSpinner` uses `<div className="spinner-sm">` without `aria-label` or `role="status"` | 4.1.3 | Add `role="status"` + `aria-label="Cargando"` |
| Medium | BusquedaGlobal.jsx:103-145 | Search results are `<div>`s with `onClick`, not `<a>`, no `role="button"`, no `tabIndex` | 2.1.1, 4.1.2 | Turn them into `<a>` or add `role="button"` + `tabIndex="0"` + Enter handling |
| Medium | SetupWizard.jsx:530-553 | Billing plan buttons are `<button>` ok, but no `aria-pressed` for the selected state | 4.1.2 | Add `aria-pressed={selected}` |
| Medium | SetupWizard.jsx:764-778 | "pronto" buttons (Add people, etc.) are `<button>` with icon + text; `Icons.Users` etc. icon without `aria-hidden` | 1.3.1 | Add `aria-hidden="true"` to icons |
| Medium | Registro.jsx:597-621 | The country/currency/language selects have `<label>` without `htmlFor` and the selects have no `id` | 3.3.2 | Add `id` + `htmlFor` |
| Medium | Registro.jsx:647-697 | Plan cards are `<div onClick>` without `role="button"` or `tabIndex` | 2.1.1, 4.1.2 | Add `role="button"`, `tabIndex="0"`, Enter/Space handling |
| Low | Login.jsx:250 | `<div className="cs-login-bg" style={{... animation:'csEnter...'}}>` `csEnter` animation ignores `prefers-reduced-motion` | 2.2.2 | Add media query |
| Low | Login.jsx:250 | Same div: inline `animation` without respecting reduced motion | 2.2.2 | Same as above |
| Low | Login.jsx:44-45 | `.btnSpinner` uses `animation: csSpin 0.8s linear infinite` — ignores reduced motion | 2.2.2 | Respect `prefers-reduced-motion` |
| Low | index.css:873-879 | `.skeleton` `shimmer` animation ignores reduced motion | 2.2.2 | Same as above |
| Low | index.css:708-711 | `perfil-avatar-overlay` and `perfil-avatar-spin` partially respect reduced motion (good) | — | Example to replicate |
| Low | index.css:289-296 | `prefers-reduced-transparency: reduce` handled (good) | — | Example to replicate |
| Low | index.css:1123-1143 | Touch-friendly on mobile for inputs and buttons (good: font-size 16px, larger padding) | 2.5.5 | Good practice already present |
| Low | theme.css:363-364 | `.sidebar-theme-btn` 28x28px — below 44px but it is desktop; on mobile it uses `.mobile-menu-btn` 36x36 | 2.5.8 | Increase on mobile |
| Low | Menu.jsx:343-344 | `.mobile-menu-btn` 36x36px — below 44px | 2.5.8 | Increase to 44x44px |
| Low | Menu.jsx:454 | `.nav-badge` 18x18px — badge, not a primary target | 2.5.8 | Acceptable if the primary target is the nav-item |
| Low | index.css:31 | `html { font-size: 14px }` — base text 14px, ok; `--text-xs: 11px` in theme.css — small text, use with caution | 1.4.4 | Verify that 11px is only decorative |
| Low | theme.css:387 | `--text-faint: color-mix(in srgb, var(--p1) 72%, var(--p6))` — very light text on a light background (light), contrast risk < 4.5:1 | 1.4.3 | Check contrast; increase to at least 70-80% |
| Low | index.css:40 | `--text-faint: #97A28C` on `--bg: #F2F3EA` — estimated contrast ~2.5:1, below 4.5:1 | 1.4.3 | Increase it by darkening the text or lightening the background |
| Low | index.css:33 | `--border: #D8DCC8` on `--bg: #F2F3EA` — estimated contrast ~1.8:1, below 3:1 for UI components | 1.4.11 | Increase border contrast |
| Low | index.css:39 | `--text-muted: #5F705F` on `--bg: #F2F3EA` — estimated contrast ~3.6:1, below 4.5:1 for normal text | 1.4.3 | Darken `--text-muted` or lighten the background |
| Low | index.css:38 | `--text: #1E3A2E` on `--bg: #F2F3EA` — estimated contrast ~11:1, ok | 1.4.3 | Ok |
| Low | index.css:38, dark | Dark mode `--text: #E9EDDC` on `--bg: #0F1F17` — estimated contrast ~14:1, ok | 1.4.3 | Ok |
| Low | index.css:122, dark | `--text-muted: #A9B8A4` on `--bg: #0F1F17` — estimated contrast ~4.2:1, just below 4.5:1 | 1.4.3 | Darken slightly |
| Low | index.css:117 | `--border: rgba(199,203,184,0.14)` on dark — very low contrast | 1.4.11 | Increase opacity |
| Low | index.css:900-914 | Login card dark: `--bg` not used, fixed dark background; contrast ok but not linked to theme tokens | 1.4.3 | Check consistency |
| Low | App.jsx:83 | `aria-hidden="true"` on the decorative circle (ok) | 1.1.1 | Good |
| Low | index.css:623 | `.btn:disabled { opacity: .4; }` — disabled style ok, but no `aria-disabled` on custom React buttons | 4.1.2 | Add `aria-disabled="true"` when disabled via JS |
| Low | Menu.jsx:452-463 | Notifications button in sidebar footer is a `<div style...>` with `onClick`, not a `<button>`, without `role="button"` | 2.1.1, 4.1.2 | Turn into `<button>` or add `role="button"` + `tabIndex` |
| Low | Menu.jsx:451 | `soportato && permiso !== 'denied'` — notifications button in mobile header has `aria-label` (ok); the one in the footer does not | 4.1.2 | Add `aria-label` |
| Low | Login.jsx:297 | `<label>Email</label>` without `htmlFor`, input has `id="login-email"` | 3.3.2 | Add `htmlFor` |
| Low | Login.jsx:314 | `<label>{t('password')}</label>` without `htmlFor`, input has `id="login-password"` | 3.3.2 | Add `htmlFor` |
| Low | Registro.jsx:800-809 | firstName: `<label style={label}>` without `htmlFor`, input without `id` | 3.3.2 | Add `id` + `htmlFor` |
| Low | Registro.jsx:812-821 | lastName: same issue | 3.3.2 | Same as above |
| Low | Registro.jsx:825-836 | churchName: same issue | 3.3.2 | Same as above |
| Low | Registro.jsx:875-897 | password: `<label style={label}>` without `htmlFor`, input without `id` | 3.3.2 | Same as above |
| Low | Registro.jsx:899+ | confirmPassword: same issue (file truncated, presumably similar) | 3.3.2 | Same as above |
| Low | SetupWizard.jsx:475-506 | `Field` label without `htmlFor`, input without `id` | 3.3.2 | Same as above |
| Low | SetupWizard.jsx:619-634 | `Field` colorPrimary without `htmlFor` | 3.3.2 | Same as above |

---

## Quick wins (fix < 30 min each)

These interventions are isolated, low-risk and bring immediate benefits:

1. **Add `aria-label="Cerrar"` + `type="button"` to the close buttons**  
   File: `Toast.jsx:79`, `index.css:802-808` (`.alert-close`), `Modal.jsx:15` (`×` already has aria-label? Verify).  
   WCAG: 4.1.2

2. **Add `htmlFor` to Login's `<label>`s**  
   File: `Login.jsx:297,314` → `htmlFor="login-email"` / `htmlFor="login-password"`.  
   WCAG: 3.3.2

3. **Add `aria-label` to buttons without an accessible label**  
   File: `Menu.jsx:379` (search-trigger), `Menu.jsx:451` (footer notifications).  
   WCAG: 4.1.2

4. **Add `aria-hidden="true"` to decorative SVGs**  
   File: `Login.jsx:271-276,282-284`, `Registro.jsx:242-247,260-262`, `SetupWizard.jsx:764-778`.  
   WCAG: 1.1.1

5. **Add `type="button"` to all `<button>`s inside `<form>` or nav that do not submit**  
   File: `Menu.jsx:409`, `Registro.jsx:578`, `SetupWizard.jsx` various.  
   WCAG: 4.1.2

6. **Add `role="status"` to the toast container**  
   File: `Toast.jsx:99` (`<div className="cs-toast-portal">`).  
   WCAG: 4.1.3

7. **Block animations with `prefers-reduced-motion: reduce`**  
   File: `index.css` — add at the bottom a block that sets `animation: none !important` on `.skeleton`, `.toast`, `.modal`, `.modal-overlay`, and on the inline classes `csSpin`/`csEnter`.  
   WCAG: 2.2.2, 2.3.3

8. **Increase touch targets to 44x44px on small buttons**  
   File: `index.css:886-896` (`.pag-btn`), `index.css:752-760` (`.modal-close`), `index.css:838-844` (`.toast-close`).  
   WCAG: 2.5.8

9. **Add `lang="es"` (or dynamic) on the `<html>` element**  
   File: `main.jsx` or `index.html`.  
   WCAG: 3.1.1

---

## Requires refactoring (complex interventions)

These issues require architectural changes or recursive changes across multiple files:

1. **Skip-to-content link**  
   File: `App.jsx` or root layout. Add a link hidden-visible-on-focus as the first child of the body, with destination `#main` on the main element.  
   WCAG: 2.4.1, 2.4.3

2. **Focus trap and return focus on all overlays**  
   File: `Menu.jsx` (sidebar), `BusquedaGlobal.jsx`, `SetupWizard.jsx`. Save `document.activeElement` on open, trap Tab inside the overlay, handle `Esc`, return focus on close.  
   WCAG: 2.4.3, 2.1.1

3. **Dialog roles on overlays**  
   File: `Menu.jsx:360,362`, `BusquedaGlobal.jsx:52`, `SetupWizard.jsx:369`. Add `role="dialog"`, `aria-modal="true"`, `aria-label` / `aria-labelledby`.  
   WCAG: 1.3.1, 4.1.2

4. **aria-current="page" on active nav-links**  
   File: `Menu.jsx:266-272`, `Menu.jsx:484-492`, `Menu.jsx:504-510`. Add conditional `aria-current` on `NavLink`.  
   WCAG: 2.4.8

5. **Complete label-input association**  
   File: `Registro.jsx` (many fields without `id`/`htmlFor`), `SetupWizard.jsx` (`Field` component without `id`/`htmlFor`), `Login.jsx`. Add `id` on every input and `htmlFor` on the label, or `aria-label`.  
   WCAG: 1.3.1, 3.3.2

6. **Accessible show/hide password**  
   File: `Login.jsx:327-334`, `Registro.jsx:889-895`. Add `aria-label`, `aria-pressed`, `aria-controls`.  
   WCAG: 4.1.2

7. **Search results as native links/buttons**  
   File: `BusquedaGlobal.jsx:103-145`. Turn `<div onClick>` into `<a>` or `<button role="button">` with Enter/Space handling.  
   WCAG: 2.1.1, 4.1.2

8. **Color token contrast (light + dark)**  
   File: `index.css` (light tokens), `index.css [data-theme="dark"]` (dark tokens). `--text-faint`, `--text-muted`, `--border` below AA threshold in light; `--text-muted` and `--border` below threshold in dark. Revisit the values to guarantee 4.5:1 for normal text, 3:1 for UI components.  
   WCAG: 1.4.3, 1.4.11

9. **SPA route change notification to screen readers**  
   File: `App.jsx`. Add an `aria-live="polite"` region that announces the page change (new route title).  
   WCAG: 4.1.3

10. **Plan cards as accessible buttons**  
    File: `Registro.jsx:647-697`. Turn `<div onClick>` into elements with `role="button"`, `tabIndex="0"`, keyboard handling.  
    WCAG: 2.1.1, 4.1.2

---

## Notes

- `Modal.jsx` is already well implemented: `role="dialog"`, `aria-modal="true"`, `Escape` handling, body scroll lock, close button 44x44px. Use it as a reference for refactoring `BusquedaGlobal`, `SetupWizard` and the mobile sidebar.
- The theme supports light/dark and 10 palettes; contrast tokens must be verified with a color-contrast checker on each palette, not only on the default Bosco.
- AGENTS.md indicates inputs ≥44px and buttons ≥40px on mobile: the CSS partially complies (`.input` 44px on mobile, `.btn` 40px), but some specific elements (pag-btn, modal-close, toast-close) are below threshold.
- No files were modified during this audit.

---

## Priority Recommendation

1. **Week 1 (critical):** skip-to-content, dialog role on overlays, focus trap/return focus, aria-current on nav, label-input on main forms (Login, Registro).
2. **Week 2 (high):** global prefers-reduced-motion, token contrast, touch targets on small buttons, toasts announced to SR.
3. **Week 3+ (medium/low):** refactor div-onClick, aria-label on SVGs and remaining buttons, SPA route change notification.

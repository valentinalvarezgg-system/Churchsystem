# Design System — Church System

**Fonte di verità per tutti gli aspetti di stile** (colori, spazi, tipografia, componenti, token). Aggiornare questo file quando si modificano decisioni di design. Ultima modifica: 2026-12-17.

---

## 1. Principi Fondamentali

- **Mobile-first**: il 90% degli utenti è su mobile. Inputs ≥ 44px, bottoni ≥ 40px.
- **Dark mode obbligatorio**: `data-theme="dark"` (gestito da `Menu.jsx`) con colori completamente diversi, non solo inversione.
- **Palette multiple**: Bosco (default), Glacier, Cherry, Aqua, Ruby, Desert, Peach. Active via `data-palette` su `<html>` (vedi `Menu.jsx` PalettePicker). Ogni palette ha token `--p1`–`--p6` (da più scuro a più chiaro) più accent `--pa/--pa-light, --pf-fill, --pop (notifiche nuovi)`.
- **Spaziatura e tipografia**: 8pt grid. Spazi da `--space-1` (4px) a `--space-12` (48px). Font base **Geist 14px** (mobile) / 14px (desktop), titoli **Geist** peso 700.
- **Nessun hardcode colore** nelle classi: usare solo i token CSS (`var(--primary)`, `var(--bg)`, etc.).

---

## 2. Palette “Bosco” (rebrand 2026-12-15)

Palette principale, usata come default per nuovi utenti.

| Token | Light | Dark |
|-------|-------|------|
| `--primary` | `#3E5A3F` | `#B5CC7A` |
| `--primary-hover` | `#2F4A34` | `#C9DE9B` |
| `--primary-soft` | `#E4EAD3` | `#24382D` |
| `--primary-dark` | `#527A4D` | `#8FB573` |
| `--primary-fill` | `#3E5A3F` | `#3E5A3F` |
| `--primary-glow` | `rgba(62,90,63,0.2)` | `rgba(181,204,122,0.25)` |
| `--gradient` | `linear-gradient(135deg, #527A4D 0%, #3E5A3F 100%)` | same |
| `--pop` (nuovi/attività) | `#9A6B14` (oro) | `#E8B54D` (giallo chiaro) |
| `--sidebar-bg` | `#E9EDE0` | `#0C1A13` |
| `--bg` | `#F2F3EA` | `#0F1F17` |
| `--surface` | `#F7F8F0` | `#1E3A2E` |
| `--surface-raised` | `#FFFFFF` | `#24382D` |
| `--text` | `#1E3A2E` | `#E9EDDC` |
| `--text-muted` | `#5F705F` | `#A9B8A4` |

---

## 3. Altri Colori Semantici

| Usato per | Light | Dark |
|-----------|-------|------|
| `--c-success` | `#1F7A5C` | `#3ECF9E` |
| `--c-danger` | `#B91C1C` | `#F87171` |
| `--c-warning` | `#92400E` | `#F59E0B` |
| `--c-info` | `#55684F` | `#B9CFA4` |
| `--c-purple` (ruoli) | `#527A4D` | `#C9DE9B` |

---

## 4. Spazi e Dimensioni (token)

```css
--space-1:  4px;   --space-2:  8px;   --space-3: 12px;   --space-4: 16px;
--space-5: 20px;   --space-6: 24px;   --space-8: 32px;   --space-10: 40px;
--space-12: 48px;
```

```css
--text-xs: 11px;   --text-label: 12px;   --text-sm: 13px;
--text-md: 14px;   --text-lg: 16px;    --text-xl: 20px;  --text-2xl: 28px;
```

```css
--r:       14px;   /* angolo generale card/btn/input */
--r-sm:     8px;   /* angolo piccolo */
--r-input: 14px;   /* input */
--r-lg:    18px;   /* angolo grande */
--r-xl:    20px;   /* angolo extra-large */
--r-2xl:   28px;   /* sidebar/footer wave */
```

---

## 5. Tipo di Font

- **Font principale**: `Geist` (Google Fonts) con fallback `-apple-system, BlinkMacSystemFont, sans-serif`.
- **Font titoli**: `Geist` peso 700 (`--font-title`).
- **Antialiasing**: `-webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;`.
- **Mobile**: evita lo zoom digitando `font-size: 16px; -webkit-text-size-adjust: 100%` negli input.

---

## 6. Layout Base (index.css)

### Header
- Altezza: `var(--header-h, 56px)` con media query per safe-area.
- Mobile: `position: fixed`, blur 16px, icone `Sun/Moon` per toggle tema.
- Desktop: header sparso, sidebar fisso laterale.

### Main Content
```css
.main {
  margin-left: var(--sidebar-w);
  padding: 32px 32px 56px;
  min-height: 100vh;
  max-width: calc(100vw - var(--sidebar-w));
}
@media (min-width: 1024px) {
  .main { margin-left: 292px !important; }
}
```

### Sidebar
- **Desktop**: floating glass panel
  - Inset 16px, border-radius 28px, blur 22px saturate 1.35.
  - Border 1px token, box-shadow inset + esterno.
  - Width 260px (`--sidebar-w`), fondo `color-mix(in srgb, var(--sidebar-bg) 84%, transparent)`.
- **Mobile**: overlay drawer con transizione `transform`.

---

## 7. Componenti Principali

### Card
```css
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-2xl);  /* 28px */
  padding: 24px;
  box-shadow: var(--shadow-card);
}
.card:hover { box-shadow: var(--shadow-card-hover); }
```

### Statistiche (stat-card)
```css
.stat-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-2xl);
  padding: 20px;
  cursor: default;
}
.stat-val { font-size: 30px; font-weight: 800; line-height: 1; }
.stat-lbl { font-size: 12px; color: var(--text-muted); }
.stat-card-trend.up { color: var(--c-success); }
.stat-card-trend.down { color: var(--c-danger); }
```

### Badge / Chips
```css
.badge {
  display: inline-flex; align-items: center;
  padding: 3px 10px; border-radius: 100px;
  font-size: 11.5px; font-weight: 600;
}
.badge-activo    { background: var(--c-success-bg); color: var(--c-success); }
.badge-inactivo  { background: var(--c-danger-bg);  color: var(--c-danger); }
.badge-visitante { background: var(--c-warning-bg); color: var(--c-warning); }
.badge-nuevo     { background: var(--c-purple-bg); color: var(--primary-hover); }
```

### Bottoni
```css
.btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 9px 18px; border-radius: var(--r);
  font-size: 13.5px; font-weight: 600;
  transition: var(--t); border: 1px solid transparent;
  white-space: nowrap; text-decoration: none;
  letter-spacing: -0.1px; font-family: var(--font); line-height: 1;
}
.btn-primary {
  background: var(--gradient);
  color: white;
  box-shadow: var(--shadow-btn);
}
.btn-primary:hover { opacity: 0.92; transform: translateY(-1px); }
.btn-ghost {
  background: transparent;
  color: var(--text-2);
  border-color: var(--border-med);
}
.btn-ghost:hover { background: var(--nav-hover-bg); color: var(--text); }
.btn-danger {
  background: transparent;
  color: var(--c-danger);
  border-color: var(--c-danger-brd);
}
.btn:disabled { opacity: 0.4; cursor: not-allowed; }
```

### Input
```css
.input, .form-input {
  padding: 9px 13px;
  border: 1.5px solid var(--border-med);
  border-radius: var(--r-input);
  font-size: 13.5px; background: var(--surface);
  transition: var(--t); outline: none; width: 100%;
  line-height: 1.5;
}
.input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-glow);
}
.input::placeholder { color: var(--text-muted); }
```

### Modal
```css
.modal-overlay {
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.4);
  backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center;
  z-index: 999; padding: 20px;
  animation: fadeIn .15s ease;
}
.modal {
  background: var(--surface);
  border: 1px solid var(--border-med);
  border-radius: var(--r-2xl);
  width: 100%; max-width: 540px;
  max-height: 90vh; overflow-y: auto;
  box-shadow: var(--shadow-lg);
  animation: slideUp .2s cubic-bezier(.34,1.56,.64,1);
}
```

### Toast
```css
#toast-container {
  position: fixed; top: 20px; right: 20px; z-index: 9999;
  display: flex; flex-direction: column; gap: 8px; pointer-events: none;
}
.toast {
  display: flex; align-items: center; gap: 12px;
  padding: 13px 16px; border-radius: var(--r-lg);
  background: var(--surface-raised);
  min-width: 300px; max-width: 380px;
  font-family: var(--font);
  animation: toastIn .25s cubic-bezier(.34,1.56,.64,1);
}
.toast-error   .toast-icon { color: var(--c-danger);   }
.toast-success .toast-icon { color: var(--c-success); }
.toast-warning .toast-icon { color: var(--c-warning); }
.toast-info    .toast-icon { color: var(--c-info);    }
```

---

## 8. Mobile-First Responsività

### Breakpoint
- **max-width 767px**: mobile
- **768–1023px**: tablet
- **min-width 1024px**: desktop

### Mobile Override (index.css @media query)
- `input`, `.btn` → `min-height: 44px; font-size: 16px`.
- `.btn` → `min-height: 40px; border-radius: 12px`.
- Tabelle → `display: none`, liste mobile `.mobile-list` mostrate.
- Cards → padding ridotto, border-radius 14px.
- Grids dashboard → 2 colonne invece di 4.
- Bottom nav fissato in basso con safe-area padding.

---

## 9. Glassmorphism / Vetro Fluttuante (footer e sidebar)

Effetto “vidro flutuante” ottenuto con:

```css
background: color-mix(in srgb, var(--surface) 84%, transparent);
backdrop-filter: blur(22px) saturate(1.35);
-webkit-backdrop-filter: blur(22px) saturate(1.35);
```

**Applicato a**:
- `.sidebar` (desktop)
- `.app-footer` (social circle, tooltip)
- `.login-card`, `.sidebar-bg` mobile header

---

## 10. Palette Secondarie (data-palette)

Oltre a Bosco (implicito), sono attive altre 6 palette. Il `--pop` (accent visivo) varia:

| Palette | `--pop` Light | `--pop` Dark |
|---------|---------------|--------------|
| Bosco | `#9A6B14` (oro) | `#E8B54D` (giallo) |
| Glacier | `#C75B21` (arancione) | `#FF9E6B` (arancione chiaro) |
| Cherry | `#2DD4BF` (verde acqua) | `#0E7C6F` (verde scuro) |
| Aqua | `#FF7A59` (corallo) | `#D94F2B` (rosso acceso) |
| Desert | `#2F7E79` (verde teal) | — |
| Peach | `#1F8A80` (teal brillante) | — |

---

## 11. File Chiave

| File | Ruolo |
|------|-------|
| `frontend/src/index.css` | Base CSS globale, layout, responsive |
| `frontend/src/theme.css` | Token spazio, tipografia, utility per mobile |
| `frontend/src/components/Menu.jsx` | PalettePicker, sidebar logic (toggle section, theme) |
| `frontend/src/components/AppFooter.jsx` | Footer with wave SVG, social icons |
| `frontend/src/components/Icons.jsx` | Mappa icona (lucide-react) |

---

## 12. Decisioni di Stile (perché)

| Decisione | Motivo |
|-----------|--------|
| **Glassmorphism sidebar** | Richiamo al “floating card” dei reference screenshots; separazione visiva senza spazi vuoti. |
| **Accordion CSS (grid-template-rows)** | Mantiene il DOM stabile, animazione fluida 0fr → 1fr, niente montaggi componenti. |
| **Chevron ruotato via CSS** | Semplice, gestito da `aria-expanded`, accessibile. |
| **`--pop` per notifiche nuovi** | Contrasto con la palette principale: giallo oro su verde, ben leggibile. |
| **Bottom nav mobile** | Standard iOS/Android: accessibile con un dito, icona + label. |
| **Font Geist** | Moderno, leggibile, ottimizzato per UI; supporta 14px base senza sfocatura. |
| **Input 16px mobile** | Evita zoom automatico su iOS; touch-friendly. |
| **Card radius 28px (sidebar dark)** | Allineato al raggio del floating glass; coerenza visiva. |

---

## 13. Coerenza con le Altre Pagine

- **Login/Registro**: palette bespoke leggera versione più scura di Bosco (sfondo quasi nero) con card blur.
- **Landing**: usa CSS inline + variabili CSS `:root` per override veloci.
- **Check-in pubblico**: massima semplicità UI, nessuno sidebar, solo logo + QR code centrale.

---

## 14. Aggiornamenti Futuri

Quando si modifica un token o componente, aggiornare anche questo file. La sua struttura aperta permette di aggiungere nuovi componenti (es: `BtnNotificaciones`, `CardIglesia`, `StatCard`) con riferimento a questi token.
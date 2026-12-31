# Design System — Church System

**Fonte di verità per tutti gli aspetti di stile** (colori, spazi, tipografia, componenti, token). Aggiornare questo file quando si modificano decisioni di design. Ultima modifica: 2026-12-18.

---

## 1. Principi Fondamentali

- **Mobile-first**: il 90% degli utenti è su mobile. Inputs ≥ 44px, bottoni ≥ 40px.
- **Dark mode obbligatorio**: `data-theme="dark"` (gestito da `Menu.jsx`) con colori completamente diversi, non solo inversione.
- **Palette multiple**: Bosco (default), Glacier, Cherry, Aqua, Ruby, Desert, Peach. Active via `data-palette` su `<html>` (vedi `Menu.jsx` PalettePicker). Ogni palette ha token `--p1`–`--p6` (da più scuro a più chiaro) più accent `--pa/--pa-light, --pf-fill, --pop (notifiche nuovi/attività)`.
- **Spaziatura e tipografia**: 8pt grid. Spazi da `--space-1` (4px) a `--space-12` (48px). Font base **Geist 14px** (mobile) / 14px (desktop), titoli **Geist** peso 700.
- **Nessun hardcode colore** nelle classi: usare solo i token CSS (`var(--primary)`, `var(--bg)`, etc.).
- **Zero glassmorphism su troppi elementi**: R-10 dice "at most 1-2 elements (R-10)". Solo sidebar (desktop) e socials footer, niente più.

---

## 2. Palette “Bosco” (rebrand 2026-12-15) y “Modern Neutral Luxury” (default)

Paletas principales. **Modern Neutral Luxury** es el default para nuevos usuarios.

| Token | Light (Modern Neutral) | Dark (Modern Neutral) |
|-------|------------------------|----------------------|
| `--primary` | `#374151` | `#D1D5DB` |
| `--primary-hover` | `#111827` | `#F9FAFB` |
| `--primary-soft` | `#E5E7EB` | `#24382D` |
| `--primary-fill` | `#374151` | `#374151` |
| `--primary-glow` | `rgba(55,65,81,0.2)` | `rgba(209,213,219,0.25)` |
| `--gradient` | `linear-gradient(135deg, #374151, #111827)` | same |
| `--pop` (nuovi/attività) | `#EF4444` (rosso) | `#DC2626` (rosso chiaro) |
| `--sidebar-bg` | `#E5E7EB` | `#0C1A13` |
| `--bg` | `#F9FAFB` | `#0F1F17` |
| `--surface` | `#FFFFFF` | `#1E3A2E` |
| `--surface-raised` | `#FFFFFF` | `#24382D` |
| `--text` | `#111827` | `#E9EDDC` |
| `--text-muted` | `#6B7280` | `#A9B8A4` |

**Palette secundarie disponibili:** Glacier Blue, Cherry Cola, Tropical Aqua, Ruby Red, Desert Sand, Peach Sorbet. Attive via `data-palette` su `<html>` (vedi `Menu.jsx` PalettePicker). Ogni palette ha token `--p1`–`--p6` (da più scuro a più chiaro) più accent `--pa/--pa-light, --pf-fill, --pop (notifiche nuovi/attività)`.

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
**Glass fluttuante su desktop** (R-10 compliance: solo 1 elemento):
```css
.sidebar {
  width: var(--sidebar-w);
  background: color-mix(in srgb, var(--sidebar-bg) 84%, transparent);
  backdrop-filter: blur(22px) saturate(1.35);
  -webkit-backdrop-filter: blur(22px) saturate(1.35);
  position: fixed;
  top: 16px; left: 16px; bottom: 16px;
  display: flex;
  flex-direction: column;
  z-index: 100;
  border: 1px solid var(--sidebar-border);
  border-radius: 28px;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 16%, transparent), 0 24px 60px rgba(0,0,0,0.28);
  overflow: hidden;
}
```

### Footer
**Wave SVG + sociali in vetro** (R-10 compliance: 2° elemento consentito):
- Onda decorativa in basso con 2 layer SVG.
- Sociali circolari 40px con `backdrop-filter: blur(10px)`.
- Tooltip visibile al hover.
- Links con atenuazione non-hover (R-31: il hover non è un bottone).

---

## 7. Glassmorphism / Vetro Fluttuante (footer e sidebar)

Due elementi usano effetto glass (blur + saturate) come *accent*, non come tratto dominante della pagina:

1. **Sidebar desktop**: `backdrop-filter: blur(22px) saturate(1.35)`, `color-mix(in srgb, var(--sidebar-bg) 84%, transparent)`.
2. **Footer**: `backdrop-filter: blur(10px)` nei social circolari, tooltip con `var(--surface-raised)`.

**Rationale R-10**: "at most 1-2 elements (R-10)" secondo antislop-ui. Le onde SVG del footer sono l'alternativa a un'immagine fissa, non ulteriore glass.

---

## 8. Componenti Principali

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

### Badge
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

### Badge Ruolo
**ATTENZIONE**: in light mode alcuni colori sono hardcoded - da sistemare R-01:
- `.rol-PASTOR_CULTO` → **DA CORREGGERE**: `background:#EAF2FF; color:#1D4ED8;` 
- `.rol-LIDER` → **DA CORREGGERE**: `background:#F3F4F6; color:#6B7280;`

**Soluzione proposta** (usare token):
```css
.rol-badge {
  display: inline-flex; align-items: center;
  padding: 3px 10px; border-radius: 100px;
  font-size: 10.5px; font-weight: 700; text-transform: uppercase;
}
.rol-PASTOR_GENERAL  { background: var(--c-purple-bg); color: var(--primary-hover); }
.rol-PASTOR_CULTO    { background: var(--c-info-bg);   color: var(--c-info); }
.rol-CONSOLIDACION   { background: var(--c-success-bg);color: var(--c-success); }
.rol-STAFF           { background: var(--c-warning-bg);color: var(--c-warning); }
.rol-LIDER           { background: var(--primary-soft); color: var(--text-muted); }
```

### Bottoni
```css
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
.btn-danger {
  background: transparent;
  color: var(--c-danger);
  border-color: var(--c-danger-brd);
}
```

### Input
```css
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
  animation: fadeIn .15s ease;
}
.modal {
  background: var(--surface);
  border-radius: var(--r-2xl);
  max-width: 540px;
  box-shadow: var(--shadow-lg);
}
```

### Toast
```css
#toast-container {
  position: fixed; top: 20px; right: 20px;
  display: flex; flex-direction: column; gap: 8px; z-index: 9999;
}
.toast { padding: 13px 16px; border-radius: var(--r-lg); }
.toast-error   .toast-icon { color: var(--c-danger); }
.toast-success .toast-icon { color: var(--c-success); }
.toast-warning .toast-icon { color: var(--c-warning); }
```

---

## 9. Mobile-First Responsività

### Breakpoint
- **max-width 767px**: mobile
- **768–1023px**: tablet
- **min-width 1024px**: desktop

### Mobile Override
- Input/btn: `min-height: 44px; font-size: 16px`.
- Tabelle → liste mobile.
- Cards: border-radius 14px, padding ridotto.
- Bottom nav fissato in basso.

---

## 10. Decisioni di Stile (perché)

| Decisione | Motivo |
|-----------|--------|
| **Glassmorphism sidebar** | Richiamo al “floating card” dei reference screenshots; separazione visiva senza spazi vuoti. **Solo 1 elemento** per rispettare R-10. |
| **Sidebar floating** | 16px inset, 28px border-radius, blur 22px. Differenza visiva chiaramente percepita. |
| **Footer wave** | Onda SVG decorativa, non glass su tutta l'altezza. Sociali con blur 10px (2° elemento consentito). |
| **Accordion CSS (grid-template-rows)** | Mantiene il DOM stabile, animazione fluida 0fr → 1fr, niente montaggi componenti. |
| **Chevron ruotato via CSS** | Semplice, gestito da `aria-expanded`, accessibile. |
| **`--pop` per notifiche nuovi** | Contrasto con la palette: giallo oro su verde (light), giallo chiaro su verde scuro (dark). **Stacca dentro la palette** R-29. |
| **Bottom nav mobile** | Standard iOS/Android: accessibile con un dito, icona + label. |
| **Font Geist** | Moderno, leggibile, ottimizzato per UI; supporta 14px base senza sfocatura. |
| **Input 16px mobile** | Evita zoom automatico su iOS; touch-friendly. |
| **Card radius 28px** | Allineato al raggio del floating glass; coerenza visiva. |

---

## 11. Coerenza con le Altre Pagine

- **Login/Registro**: palette Modern Neutral Luxury (default), card con blur.
- **Landing**: CSS inline + variabili.
- **Check-in pubblico**: massima semplicità UI, nessuno sidebar.

---

## 12. TODO (da leggere prima di modificare)

- [ ] Correggere colori hardcoded in `.rol-PASTOR_CULTO` e `.rol-LIDER` light mode → usare `--c-info-bg/--c-info` e `--primary-soft/--text-muted`.
- [ ] Aggiornare BITACORA con questo fix.
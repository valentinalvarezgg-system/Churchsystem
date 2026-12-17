# Component Library — Church System

**Fonte di verità per tutti i componenti React**. Aggiornare questo file quando si aggiungono/modificano componenti. Ultima modifica: 2026-12-18.

---

## Indice

1. [Icons.jsx](#iconsjsx)
2. [Menu.jsx](#menjsx)
3. [Toast.jsx](#toastjsx)
4. [AppFooter.jsx](#appfooterjsx)
5. [BrandLogo.jsx](#brandlogojsx)
6. [Componenti da esaminare](#componenti-da-esaminare)

---

## Icons.jsx

**Path**: `frontend/src/components/Icons.jsx`

**Stato**: ✅ Rispetta policy antislop-ui

**Struttura**:
- Usa `lucide-react` (biblioteca standard, non emoji/generici)
- Dimensioni coerenti: `{ width: 18, height: 18, strokeWidth: 1.8 }`
- Naming camelCase per le chiavi

**Icone critiche**:
- `Messages` = `MessageSquare` (usato in AppFooter, NON `MessageSquare` direct)
- `CheckIn` = `Lock` (simbolo chiave per check-in)
- `Comunicados` = `Bell` (notifiche)

**Policy R-04**: Tutte le icone sono pertinenti al contenuto, non decorazioni generiche.

---

## Menu.jsx

**Path**: `frontend/src/components/Menu.jsx`

**Stato**: ✅ Buono con piccole inline-style

**Struttura**:
- I18n a 3 lingue (es/pt/en)
- Sidebar floating glass
- Accordion CSS con `grid-template-rows`
- Palette picker con `data-palette`

**Discrepanze**:
- Troppi inline-style (righe 299-369, 444-447, 493-494)
- `--pop` usato inline in toggle notifiche

**Raccomandazione**: Spostare gli inline-style in CSS class quando possibile.

---

## Toast.jsx

**Path**: `frontend/src/components/Toast.jsx`

**Stato**: ✅ Rispetta policy

**Struttura**:
- STYLES con token CSS + fallback hardcode
- Animazione toast con `@keyframes` inline
- Mobile-first con media query

**Colori**:
- success: `--c-success-bg` / `--c-success`
- error: `--c-danger-bg` / `--c-danger`
- warning: `--c-warning-bg` / `--c-warning`
- info: `--c-info-bg` / `--c-info`

---

## AppFooter.jsx

**Path**: `frontend/src/components/AppFooter.jsx`

**Stato**: ✅ Ottimo, appena creato

**Struttura**:
- 4 social link (Soporte, Sitio web, Seguridad, Contacto)
- Links interni con `useNavigate`
- Wave SVG con `color-mix(var(--primary) 14%, transparent)`
- R-10 compliance: glass solo sui social (blur 10px)

**Icone usate**:
- `Icons.Mail`, `Icons.Globe`, `Icons.Shield`, `Icons.Messages`

---

## BrandLogo.jsx

**Path**: `frontend/src/components/BrandLogo.jsx`

**Stato**: ✅ Rispetta policy

**Struttura**:
- Logo Nodo-C (2026-12-13)
- Usa token: `var(--primary-fill)`, `var(--font-title)`, `var(--font)`, `var(--text)`, `var(--text-2)`
- Dimensioni responsive
- Wordmark opzionale

---

## Componenti da esaminare

### Priorità alta (da esaminare entro 1 settimana)
- [ ] ProfileSummaryCard.jsx
- [ ] Modal.jsx
- [ ] Checkout.jsx
- [ ] CheckIn.jsx
- [ ] PersonaPerfil.jsx

### Priorità media
- [ ] BusquedaGlobal.jsx
- [ ] BannerNotificaciones.jsx
- [ ] BannerTrial.jsx
- [ ] Grupos.jsx
- [ ] Dashboard.jsx

### Priorità bassa
- [ ] BugReporter.jsx
- [ ] OfflineBadge.jsx
- [ ] QRScannerNativo.jsx
- [ ] TerminosGate.jsx
- [ ] UpgradeGate.jsx
- [ ] TokenIglesia.jsx

---

## Pattern Consigliati

### Component Function Signature
```jsx
export default function ComponentName({ props }) {
  // hook in fondo per evitare warnings
  // return JSX con className da CSS modules
}
```

### Inline Styles
- Usare inline styles SOLO per valori dinamici (dimensioni, visibilità, animazioni)
- Colori, spazi, tipografia → classi CSS (`design.md` riferimento)

### Icon Imports
```jsx
import Icons from './Icons.jsx'
// Usare Icons.IconName invece di import diretto da lucide-react
```

### i18n Pattern
```jsx
const I18N = { /* in Menu.jsx */ }
const tt = key => I18N[lang]?.[key] || I18N.es[key] || key
```
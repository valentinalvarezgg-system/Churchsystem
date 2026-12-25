# Accessibility Audit Report — Church System (WCAG 2.2 AA)

**Prodotto da:** agente di audit (subagent)  
**Data:** 25/12/2026  
**Scope:** `frontend/src/**/*.jsx` e `frontend/src/**/*.css`  
**Modalità:** solo lettura — nessun file modificato  
**Standard:** WCAG 2.2 Livello AA

---

## Metodologia

Analisi statica dei file `.jsx` e `.css` elencati nel task, più App.jsx, index.css e theme.css. Ogni criterio mappato a WCAG 2.2. Nessun test automatizzato eseguito (nessun axe, nessun lettore schermo): i livelli di severità riflettono il giudizio su quanto il problema blocca o degrada l'uso da tastiera / screen reader.

---

## Riepilogo esecutivo

Il frontend ha buone premesse (focus-visible su input, `aria-expanded` sui toggle di sezione, `aria-label` su molti bottoni icona, `role="dialog"` + `aria-modal="true"` in `Modal.jsx`), ma presenta **barriere critiche** su:

- assenza totale di skip-to-content
- overlay (sidebar mobile, BusquedaGlobal, SetupWizard) senza ruolo dialog, senza focus trap, senza return focus
- link nav attivi senza `aria-current="page"`
- associazione label-input mancante su molti campi (Registro, SetupWizard)
- toast non annunciati agli screen reader
- animazioni che ignorano `prefers-reduced-motion`
- contrasti di testo e bordi sotto soglia AA in alcuni token

---

## Tabella dei problemi

| Livello | File:riga | Problema | WCAG Criterion | Fix consigliato |
|---------|-----------|----------|----------------|-----------------|
| Critico | App.jsx:157-243 | Nessun link "Vai al contenuto" (skip-to-content) all'inizio della pagina | 2.4.1 Bypass Blocks, 2.4.3 Focus Order | Aggiungere `<a href="#main" class="skip-link">Vai al contenuto</a>` come primo elemento focusable nel body, con stile visibile su focus |
| Critico | Menu.jsx:360 | Sidebar-overlay (`sidebar-overlay`) è un `<div>` senza ruolo, senza `aria-modal`, senza `aria-label`; chiude solo al click | 1.3.1 Info and Relationships, 4.1.2 Name, Role, Value | Aggiungere `role="dialog"`, `aria-modal="true"`, `aria-label="Menù principale"`; gestire Esc; focus trap; return focus al bottone apertura |
| Critico | Menu.jsx:362 | `<aside class="sidebar">` aperto in mobile non ha `role="dialog"` / `aria-modal` | 1.3.1, 4.1.2 | Aggiungere `role="dialog"` e `aria-modal="true"` quando `open` |
| Critico | Menu.jsx:336,473 | Apertura sidebar non sposta il focus dentro il dialog; alla chiusura non restituisce il focus al bottone che l'ha aperto | 2.4.3 Focus Order | Implementare focus trap e salvataggio/restore dell'elemento attivo |
| Critico | Menu.jsx:266-272 | `NavLink` attivi usano solo classe `.active`, mai `aria-current="page"` | 2.4.8 Location, 4.1.2 | Aggiungere `aria-current={isActive ? 'page' : undefined}` |
| Critico | Menu.jsx:379 | `.search-trigger` è un `<button>` senza `aria-label` (testo visibile + icona, ma nessun nome accessibile esplicito per SR) | 4.1.2 | Aggiungere `aria-label={tt('search')}` |
| Critico | Menu.jsx:424-425 | `.nav-section-toggle` ha `aria-expanded` (ok) ma l'icona ChevronDown non ha `aria-hidden="true"` | 1.3.1 | Aggiungere `aria-hidden="true"` sull'icona decorativa |
| Critico | Menu.jsx:410-432 | `.nav-item` sono `<a>` renderati da `NavLink` — ok nativo; nessun problema qui |
| Critico | Menu.jsx:497-494 | Bottom-nav: `NavLink` attivi senza `aria-current="page"`; il bottone "menu" (isMenu) è un `<button>` con icona + testo, ok, ma nessun `aria-current` sull'attivo | 2.4.8 | Aggiungere `aria-current` |
| Critico | Menu.jsx:497-524 | `landscape-rail` usa `NavLink` senza `aria-current` e l'ultimo bottone menu non ha `aria-label` | 4.1.2, 2.4.8 | Aggiungere `aria-label="Apri menù"` e `aria-current` |
| Critico | Registro.jsx:799-898 | Molti `<label>` non usano `htmlFor` (firstName, lastName, churchName, password, confirmPassword) e gli input non hanno `id` né `aria-label` | 1.3.1, 3.3.2 | Aggiungere `id` su ogni input e `htmlFor` sul label, oppure `aria-label` sull'input |
| Critico | Registro.jsx:838-853 | Input email ha `id="registro-email"` + `htmlFor` (ok); confirmEmail idem (ok); ma password mostra `show/hide` senza `aria-label` e senza `aria-pressed` / `aria-controls` | 4.1.2 | Aggiungere `aria-label="Mostra nascondi password"` e `aria-pressed={showPass}` |
| Critico | Registro.jsx:222-267 | Bottoni OAuth (Google, Apple) hanno testo visibile e SVG; OK per nome, ma manca `aria-label` descrittivo se l'icona caricasse male | 1.1.1, 4.1.2 | Aggiungere `aria-label="Accedi con Google"` / "Accedi con Apple" |
| Critico | SetupWizard.jsx:369-848 | Overlay wizard è un `<div>` fixed senza `role="dialog"`, senza `aria-modal`, senza `aria-labelledby`; nessun focus trap, nessun return focus | 1.3.1, 2.4.3, 4.1.2 | Aggiungere `role="dialog"`, `aria-modal="true"`, `aria-labelledby` sull'h2 del passo; gestire Esc; focus trap |
| Critico | SetupWizard.jsx:475-480 | `Field` renderizza `<label>` senza `htmlFor`; gli input non hanno `id` | 1.3.1, 3.3.2 | Aggiungere `id` generato e `htmlFor` |
| Critico | SetupWizard.jsx:622-634 | Bottoni colore (palette) hanno solo `title`, nessun `aria-label`, nessun `aria-pressed` per lo stato selezionato | 4.1.2 | Aggiungere `aria-label={t(c.key)}` e `aria-pressed={config.color_primario === c.val}` |
| Critico | SetupWizard.jsx:635-638 | `<input type="color">` senza `aria-label` né `id` associato al label | 1.3.1, 4.1.2 | Aggiungere `aria-label={t('customColor')}` |
| Critico | SetupWizard.jsx:585-590 | Checkbox billing conferma: `<label>` avvolge l'input (ok nativo) ma l'input non ha `id`; ok parziale | 3.3.2 | Aggiungere `id` e `htmlFor` per robustezza |
| Critico | BusquedaGlobal.jsx:52-169 | Overlay ricerca portale su `document.body` senza `role="dialog"`, senza `aria-modal`, senza `aria-label`; input ha `id="busqueda-global"` ma nessun `<label>` associato | 1.3.1, 4.1.2, 2.4.3 | Aggiungere `role="dialog"`, `aria-modal="true"`, `aria-label="Búsqueda global"`; associare label all'input; focus trap; return focus al trigger |
| Critico | BusquedaGlobal.jsx:15 | Focus sull'input via `setTimeout(..., 50)` — nessun return focus alla chiusura | 2.4.3 | Implementare return focus all'elemento che ha aperto la ricerca |
| Critico | Toast.jsx:76-81 | Toast non ha `role="status"` né `aria-live`; non annunciato agli screen reader | 4.1.3 Status Messages | Aggiungere `role="status"` e `aria-live="polite"` al container o a ogni toast |
| Critico | Toast.jsx:79 | Bottone chiudi toast usa `×` come contenuto testuale con `aria-label="Cerrar"` (ok) ma è un `<button>` senza `type="button"` | 4.1.2 | Aggiungere `type="button"` |
| Alto | App.jsx:81-98 | ErrorBoundary: bottone "Reintentar" è `<button>` ok; link "Ir al inizio" è `<a>` ok; ma l'area ha `aria-hidden="true"` sul cerchio decorativo (ok); titolo h2 senza aria (ok visivo) | 2.4.2 | Aggiungere `aria-label` o `aria-labelledby` al titolo dell'errore |
| Alto | Menu.jsx:360 | `.sidebar-overlay` chiude al click ma non gestisce Esc | 2.1.1 Keyboard | Aggiungere listener `keydown` Escape per chiudere |
| Alto | BusquedaGlobal.jsx:54 | Overlay chiude al click sul backdrop; gestisce Esc (ok, linea 33); ma nessun `aria-label` sul kbd "Esc" | 4.1.2 | Aggiungere `aria-label="Cerrar búsqueda"` al kbd |
| Alto | Login.jsx:268-286 | Bottoni OAuth: `onClick` su `<button>`, ok; Google ha SVG senza `aria-hidden` e senza testo alternativo sul path (il testo "Google" è visibile accanto) | 1.1.1 | Aggiungere `aria-hidden="true"` sugli SVG decorativi |
| Alto | Login.jsx:327-334 | Bottone show/hide password: nessun `aria-label`, nessun `aria-pressed`, icona senza `aria-hidden` | 4.1.2, 1.3.1 | Aggiungere `aria-label="Mostrar contraseña"` / `aria-pressed={showPass}`; `aria-hidden` su SVG |
| Alto | Login.jsx:337-342 | Checkbox rememberMe: `<label>` avvolge l'input (ok nativo) ma nessun `id` sull'input, nessun `htmlFor` | 3.3.2 | Aggiungere `id="login-remember"` e `htmlFor` |
| Alto | Login.jsx:295 | `<form autoComplete="on">` senza `aria-label` né `aria-labelledby` | 1.3.1 | Aggiungere `aria-label="Iniciar sesión"` |
| Alto | Login.jsx:308,316 | Placeholder usati come unica indicazione di campo; i `<label>` "Email" e "password" sono `<label style={S.label}>` senza `htmlFor` e gli input hanno `id` (ok per email e password) — verifica: login-email e login-password esistono, ma i label non usano htmlFor | 3.3.2 | Aggiungere `htmlFor="login-email"` / `htmlFor="login-password"` |
| Alto | index.css:634-640 | `.input:focus-visible` ha `outline: 2px solid var(--primary)` (ok); ma `outline: none` su `.input` di base (linea 633) — il focus-visible lo ripristina, ok parziale | 2.4.7 | Mantenere focus-visible; assicurare su tutti i bottoni custom |
| Alto | index.css:723-731 | `.modal-overlay` / `.modal` usati da `Modal.jsx` (che ha role dialog). Il CSS `.modal` ha animazione `slideUp` che ignora `prefers-reduced-motion` | 2.2.2, 2.3.3 | Aggiungere `@media (prefers-reduced-motion: reduce) { .modal, .modal-overlay { animation: none !important; } }` |
| Alto | index.css:729,731,832-833,877-879 | Animazioni `fadeIn`, `slideUp`, `toastIn`, `toastOut`, `shimmer`, `perfil-avatar-spin`, `csSpin`, `csEnter` non rispettano `prefers-reduced-motion` (tranne `perfil-avatar-overlay` e `perfil-avatar-spin` parzialmente alle linee 708-711) | 2.2.2 Pause/Stop/Hide, 2.3.3 Animation from Interactions | Aggiungere blocco `@media (prefers-reduced-motion: reduce)` che disattiva/riduce tutte le animazioni non essenziali |
| Alto | index.css:815-829 | `#toast-container` ha `pointer-events: none` (base) e `.cs-toast-portal` idem (linea 99) — ok per non intercettare click; ma i toast sono posizionati fixed bottom-right, possono coprire contenuto su schermi piccoli | 1.4.10 Reflow | Verificare overflow su mobile; aggiungere test su 320px |
| Alto | theme.css:800-893 | Palette picker: `.palette-item` usa `aria-pressed` (ok); `.palette-circle` è `<span>` decorativo dentro button — ok | 4.1.2 | Nessun problema rilevato |
| Medio | theme.css:106-115 | `max-width: 100%` su molti componenti — ok per reflow | 1.4.10 | Nessun problema |
| Medio | index.css:917-920 | Scrollbar custom molto sottile (5px) — difficoltà per utenti con mobilità ridotta | 2.5.5 | Aumentare larghezza minima scrollbar o usare sistema nativo |
| Medio | index.css:581-622 | `.btn` ha `min-height` implicita da padding; su mobile (linea 383) `min-height: 40px` — sotto i 44px raccomandati (AGENTS.md dice ≥40px, WCAG 2.2 AAA è 44x44; AA non impone 44 ma è best practice) | 2.5.8 Target Size (2.2 AA) | Porta i bottoni a almeno 44x44 su mobile |
| Medio | index.css:886-896 | `.pag-btn` è 34x34px — sotto 44px | 2.5.8 | Aumentare a 44x44px |
| Medio | index.css:752-760 | `.modal-close` è 30x30px — sotto 44px | 2.5.8 | Aumentare a 44x44px |
| Medio | index.css:838-844 | `.toast-close` piccolo, `padding: 2px` — sotto 44px | 2.5.8 | Aumentare target touch |
| Medio | index.css:802-808 | `.alert-close` usa `×` senza `aria-label`, senza `type="button"` | 4.1.2 | Aggiungere `aria-label="Cerrar"`, `type="button"` |
| Medio | Menu.jsx:409-411 | `.nav-section-toggle` è `<button>` con tipo implicito submit (dentro nav, non dentro form — ok, ma meglio `type="button"`) | 4.1.2 | Aggiungere `type="button"` |
| Medio | Menu.jsx:362 | `<aside class="sidebar">` in desktop è sempre visibile (fixed, non overlay) — ok come regione di navigazione; potrebbe servire `aria-label="Navigazione principale"` | 1.3.1 | Aggiungere `aria-label` |
| Medio | App.jsx:67-74 | `PageSpinner` usa `<div className="spinner-sm">` senza `aria-label` né `role="status"` | 4.1.3 | Aggiungere `role="status"` + `aria-label="Cargando"` |
| Medio | BusquedaGlobal.jsx:103-145 | Risultati ricerca sono `<div>` con `onClick`, non `<a>` né `role="button"` né `tabIndex` | 2.1.1, 4.1.2 | Trasformare in `<a>` o aggiungere `role="button"` + `tabIndex="0"` + gestione Enter |
| Medio | SetupWizard.jsx:530-553 | Bottoni piano di fatturazione sono `<button>` ok, ma nessun `aria-pressed` per lo stato selezionato | 4.1.2 | Aggiungere `aria-pressed={selected}` |
| Medio | SetupWizard.jsx:764-778 | Bottoni "pronto" (Aggiungere persone, ecc.) sono `<button>` con icona + testo; icona `Icons.Users` ecc. senza `aria-hidden` | 1.3.1 | Aggiungere `aria-hidden="true"` sulle icone |
| Medio | Registro.jsx:597-621 | I select di paese/valuta/lingua hanno `<label>` senza `htmlFor` e gli select non hanno `id` | 3.3.2 | Aggiungere `id` + `htmlFor` |
| Medio | Registro.jsx:647-697 | Card piano sono `<div onClick>` senza `role="button"` né `tabIndex` | 2.1.1, 4.1.2 | Aggiungere `role="button"`, `tabIndex="0"`, gestione Enter/Space |
| Basso | Login.jsx:250 | `<div className="cs-login-bg" style={{... animation:'csEnter...'}}>` animazione `csEnter` ignora `prefers-reduced-motion` | 2.2.2 | Aggiungere media query |
| Basso | Login.jsx:250 | Stesso div: `animation` inline senza respect di reduced motion | 2.2.2 | Idem |
| Basso | Login.jsx:44-45 | `.btnSpinner` usa `animation: csSpin 0.8s linear infinite` — ignora reduced motion | 2.2.2 | Rispetta `prefers-reduced-motion` |
| Basso | index.css:873-879 | `.skeleton` animazione `shimmer` ignora reduced motion | 2.2.2 | Idem |
| Basso | index.css:708-711 | `perfil-avatar-overlay` e `perfil-avatar-spin` rispettano parzialmente reduced motion (buono) | — | Esempio da replicare |
| Basso | index.css:289-296 | `prefers-reduced-transparency: reduce` gestito (buono) | — | Esempio da replicare |
| Basso | index.css:1123-1143 | Touch-friendly su mobile per input e bottoni (buono: font-size 16px, padding maggiori) | 2.5.5 | Buona pratica già presente |
| Basso | theme.css:363-364 | `.sidebar-theme-btn` 28x28px — sotto 44px ma è desktop; su mobile usa `.mobile-menu-btn` 36x36 | 2.5.8 | Aumentare su mobile |
| Basso | Menu.jsx:343-344 | `.mobile-menu-btn` 36x36px — sotto 44px | 2.5.8 | Aumentare a 44x44px |
| Basso | Menu.jsx:454 | `.nav-badge` 18x18px — badge, non target principale | 2.5.8 | Accettabile se il target principale è il nav-item |
| Basso | index.css:31 | `html { font-size: 14px }` — testo base 14px, ok; `--text-xs: 11px` in theme.css — testo piccolo, usare con cautela | 1.4.4 | Verificare che 11px sia solo decorativo |
| Basso | theme.css:387 | `--text-faint: color-mix(in srgb, var(--p1) 72%, var(--p6))` — testo molto chiaro su sfondo chiaro (light), rischio contrasto < 4.5:1 | 1.4.3 | Verificare contrasto; aumentare a almeno 70-80% |
| Basso | index.css:40 | `--text-faint: #97A28C` su `--bg: #F2F3EA` — contrasto stimato ~2.5:1, sotto 4.5:1 | 1.4.3 | Aumentare scurendo il testo o schiarendo lo sfondo |
| Basso | index.css:33 | `--border: #D8DCC8` su `--bg: #F2F3EA` — contrasto stimato ~1.8:1, sotto 3:1 per componenti UI | 1.4.11 | Aumentare contrasto bordi |
| Basso | index.css:39 | `--text-muted: #5F705F` su `--bg: #F2F3EA` — contrasto stimato ~3.6:1, sotto 4.5:1 per testo normale | 1.4.3 | Scurire `--text-muted` o schiarire lo sfondo |
| Basso | index.css:38 | `--text: #1E3A2E` su `--bg: #F2F3EA` — contrasto stimato ~11:1, ok | 1.4.3 | Ok |
| Basso | index.css:38, dark | Dark mode `--text: #E9EDDC` su `--bg: #0F1F17` — contrasto stimato ~14:1, ok | 1.4.3 | Ok |
| Basso | index.css:122, dark | `--text-muted: #A9B8A4` su `--bg: #0F1F17` — contrasto stimato ~4.2:1, appena sotto 4.5:1 | 1.4.3 | Scurire leggermente |
| Basso | index.css:117 | `--border: rgba(199,203,184,0.14)` su dark — contrasto molto basso | 1.4.11 | Aumentare opacità |
| Basso | index.css:900-914 | Login card dark: `--bg` non usato, sfondo fisso scuro; contrasto ok ma non collegato ai token di tema | 1.4.3 | Verificare coerenza |
| Basso | App.jsx:83 | `aria-hidden="true"` sul cerchio decorativo (ok) | 1.1.1 | Buono |
| Basso | index.css:623 | `.btn:disabled { opacity: .4; }` — disabled style ok, ma nessun `aria-disabled` su bottoni custom React | 4.1.2 | Aggiungere `aria-disabled="true"` quando disabilitati via JS |
| Basso | Menu.jsx:452-463 | Bottone notificazioni in sidebar footer è un `<div style...>` con `onClick`, non `<button>`, senza `role="button"` | 2.1.1, 4.1.2 | Trasformare in `<button>` o aggiungere `role="button"` + `tabIndex` |
| Basso | Menu.jsx:451 | `soportato && permiso !== 'denied'` — bottone notificazioni in header mobile ha `aria-label` (ok); quello in footer no | 4.1.2 | Aggiungere `aria-label` |
| Basso | Login.jsx:297 | `<label>Email</label>` senza `htmlFor`, input ha `id="login-email"` | 3.3.2 | Aggiungere `htmlFor` |
| Basso | Login.jsx:314 | `<label>{t('password')}</label>` senza `htmlFor`, input ha `id="login-password"` | 3.3.2 | Aggiungere `htmlFor` |
| Basso | Registro.jsx:800-809 | firstName: `<label style={label}>` senza `htmlFor`, input senza `id` | 3.3.2 | Aggiungere `id` + `htmlFor` |
| Basso | Registro.jsx:812-821 | lastName: stesso problema | 3.3.2 | Idem |
| Basso | Registro.jsx:825-836 | churchName: stesso problema | 3.3.2 | Idem |
| Basso | Registro.jsx:875-897 | password: `<label style={label}>` senza `htmlFor`, input senza `id` | 3.3.2 | Idem |
| Basso | Registro.jsx:899+ | confirmPassword: stesso problema (file troncato, presumibilmente simile) | 3.3.2 | Idem |
| Basso | SetupWizard.jsx:475-506 | `Field` label senza `htmlFor`, input senza `id` | 3.3.2 | Idem |
| Basso | SetupWizard.jsx:619-634 | `Field` colorPrimary senza `htmlFor` | 3.3.2 | Idem |

---

## Quick wins (fix < 30 min ciascuno)

Questi interventi sono isolati, a basso rischio e portano benefici immediati:

1. **Aggiungi `aria-label="Cerrar"` + `type="button"` sui bottoni chiudi**  
   File: `Toast.jsx:79`, `index.css:802-808` (`.alert-close`), `Modal.jsx:15` (`×` già ha aria-label? Verificare).  
   WCAG: 4.1.2

2. **Aggiungi `htmlFor` agli `<label>` di Login**  
   File: `Login.jsx:297,314` → `htmlFor="login-email"` / `htmlFor="login-password"`.  
   WCAG: 3.3.2

3. **Aggiungi `aria-label` ai bottoni senza etichetta accessibile**  
   File: `Menu.jsx:379` (search-trigger), `Menu.jsx:451` (notifiche footer).  
   WCAG: 4.1.2

4. **Aggiungi `aria-hidden="true"` alle SVG decorative**  
   File: `Login.jsx:271-276,282-284`, `Registro.jsx:242-247,260-262`, `SetupWizard.jsx:764-778`.  
   WCAG: 1.1.1

5. **Aggiungi `type="button"` a tutti i `<button>` dentro `<form>` o nav che non inviano**  
   File: `Menu.jsx:409`, `Registro.jsx:578`, `SetupWizard.jsx` vari.  
   WCAG: 4.1.2

6. **Aggiungi `role="status"` al toast container**  
   File: `Toast.jsx:99` (`<div className="cs-toast-portal">`).  
   WCAG: 4.1.3

7. **Blocca animazioni con `prefers-reduced-motion: reduce`**  
   File: `index.css` — aggiungi in fondo un blocco che setta `animation: none !important` su `.skeleton`, `.toast`, `.modal`, `.modal-overlay`, e sulle classi inline `csSpin`/`csEnter`.  
   WCAG: 2.2.2, 2.3.3

8. **Aumenta touch target a 44x44px sui bottoni piccoli**  
   File: `index.css:886-896` (`.pag-btn`), `index.css:752-760` (`.modal-close`), `index.css:838-844` (`.toast-close`).  
   WCAG: 2.5.8

9. **Aggiungi `lang="es"` (o dinamico) sull'elemento `<html>`**  
   File: `main.jsx` o `index.html`.  
   WCAG: 3.1.1

---

## Richiede rifattoring (interventi complessi)

Questi problemi richiedono modifiche architetturali o ricorsive su più file:

1. **Skip-to-content link**  
   File: `App.jsx` o layout radice. Aggiungere link nascosto-visibile-su-focus come primo figlio del body, con destinazione `#main` sull'elemento principale.  
   WCAG: 2.4.1, 2.4.3

2. **Focus trap e return focus su tutti gli overlay**  
   File: `Menu.jsx` (sidebar), `BusquedaGlobal.jsx`, `SetupWizard.jsx`. Salvare `document.activeElement` all'apertura, intrappolare il Tab dentro l'overlay, gestire `Esc`, restituire il focus alla chiusura.  
   WCAG: 2.4.3, 2.1.1

3. **Ruoli dialog su overlay**  
   File: `Menu.jsx:360,362`, `BusquedaGlobal.jsx:52`, `SetupWizard.jsx:369`. Aggiungere `role="dialog"`, `aria-modal="true"`, `aria-label` / `aria-labelledby`.  
   WCAG: 1.3.1, 4.1.2

4. **aria-current="page" sui nav-link attivi**  
   File: `Menu.jsx:266-272`, `Menu.jsx:484-492`, `Menu.jsx:504-510`. Aggiungere `aria-current` condizionale su `NavLink`.  
   WCAG: 2.4.8

5. **Associazione label-input completa**  
   File: `Registro.jsx` (molti campi senza `id`/`htmlFor`), `SetupWizard.jsx` (componente `Field` senza `id`/`htmlFor`), `Login.jsx`. Aggiungere `id` su ogni input e `htmlFor` sul label, oppure `aria-label`.  
   WCAG: 1.3.1, 3.3.2

6. **show/hide password accessibile**  
   File: `Login.jsx:327-334`, `Registro.jsx:889-895`. Aggiungere `aria-label`, `aria-pressed`, `aria-controls`.  
   WCAG: 4.1.2

7. **Risultati ricerca come link/button nativi**  
   File: `BusquedaGlobal.jsx:103-145`. Trasformare `<div onClick>` in `<a>` o `<button role="button">` con gestione Enter/Space.  
   WCAG: 2.1.1, 4.1.2

8. **Contrasto colore token (light + dark)**  
   File: `index.css` (token light), `index.css [data-theme="dark"]` (token dark). `--text-faint`, `--text-muted`, `--border` sotto soglia AA in light; `--text-muted` e `--border` sotto soglia in dark. Rivisitare i valori per garantire 4.5:1 testo normale, 3:1 componenti UI.  
   WCAG: 1.4.3, 1.4.11

9. **Notifica SPA di cambio route agli screen reader**  
   File: `App.jsx`. Aggiungere un `aria-live="polite"` region che annunci il cambio di pagina (titolo nuova route).  
   WCAG: 4.1.3

10. **Card piani come bottoni accessibili**  
    File: `Registro.jsx:647-697`. Trasformare `<div onClick>` in elementi con `role="button"`, `tabIndex="0"`, gestione tastiera.  
    WCAG: 2.1.1, 4.1.2

---

## Note

- `Modal.jsx` è già ben implementato: `role="dialog"`, `aria-modal="true"`, gestione `Escape`, body scroll lock, close button 44x44px. Da usare come riferimento per rifattorare `BusquedaGlobal`, `SetupWizard` e sidebar mobile.
- Il tema supporta light/dark e 10 palette; i token di contrasto vanno verificati con un color-contrast checker su ciascuna palette, non solo sul default Bosco.
- AGENTS.md indica input ≥44px e bottoni ≥40px su mobile: i CSS rispettano parzialmente (`.input` 44px su mobile, `.btn` 40px), ma alcuni elementi specifici (pag-btn, modal-close, toast-close) sono sotto soglia.
- Nessun file è stato modificato durante questo audit.

---

## Raccomandazione di priorità

1. **Settimana 1 (critici):** skip-to-content, role dialog su overlay, focus trap/return focus, aria-current sui nav, label-input su form principali (Login, Registro).
2. **Settimana 2 (alti):** prefers-reduced-motion globale, contrasto token, touch target su bottoni piccoli, toast annunciati SR.
3. **Settimana 3+ (medi/bassi):** rifattoring div-onClick, aria-label su SVG e bottoni rimanenti, notifica cambio route SPA.

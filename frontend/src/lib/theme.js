// Paletas de la app (data-palette en <html>). Claro/oscuro es data-theme.
// La elección vive en localStorage y se controla desde Configuración → Apariencia.
import { syncNativeChrome } from './native.js'

export const PALETTES = [
  { id: 'viola',     name: 'Violeta',              colors: ['#0B0D18', '#161A2E', '#4845D2', '#6B5CFF', '#8C72FF', '#F2F3FA'] },
  { id: 'neutral',   name: 'Modern Neutral Luxury', colors: ['#111827', '#374151', '#6B7280', '#D1D5DB', '#E5E7EB', '#F9FAFB'] },
  { id: 'bosco',     name: 'Palette Verde',         colors: ['#0F1F17', '#1E3A2E', '#3E5A3F', '#6B7F67', '#C7CBB8', '#3D4337'] },
  { id: 'champagne', name: 'Champagne Gold',        colors: ['#2E1A05', '#5C3311', '#A66B2E', '#D1A450', '#F2D7A4', '#FFF5E1'] },
  { id: 'cherry',    name: 'Cherry Cola',           colors: ['#2B010B', '#540012', '#8F001A', '#D4193C', '#FF6B7A', '#FFE7EA'] },
  { id: 'glacier',   name: 'Glacier Blue',          colors: ['#0A1F44', '#0D3E7C', '#1579E6', '#5BAFF9', '#B9DEFF', '#EAF6FF'] },
  { id: 'aqua',      name: 'Tropical Aqua',         colors: ['#004D4D', '#007E7A', '#00B3A6', '#34DCC7', '#A6F4EA', '#E8FFFB'] },
  { id: 'ruby',      name: 'Ruby Red',              colors: ['#5B0A14', '#8F0417', '#E11D3A', '#FF4757', '#FFA3AE', '#FFE8EB'] },
  { id: 'desert',    name: 'Desert Sand',           colors: ['#3E2A1F', '#6B4426', '#A0673A', '#D9A870', '#F4D9B6', '#FFF6E8'] },
  { id: 'peach',     name: 'Peach Sorbet',          colors: ['#7A2E1E', '#C24D33', '#FF7A59', '#FFA98A', '#FFD6C2', '#FFF4EF'] },
]
export const paletteBg = p => `conic-gradient(${p.colors.map((c, i) => `${c} ${i * 100 / p.colors.length}% ${(i + 1) * 100 / p.colors.length}%`).join(', ')})`
export const paletteBar = p => `linear-gradient(90deg, ${p.colors.join(', ')})`

export function getTheme() {
  return localStorage.getItem('theme') === 'dark'
}

export function getPalette() {
  const p = localStorage.getItem('palette') || 'viola'
  return PALETTES.some(x => x.id === p) ? p : 'viola'
}

export function applyTheme(dark) {
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
  localStorage.setItem('theme', dark ? 'dark' : 'light')
  syncNativeChrome(!!dark)
  window.dispatchEvent(new CustomEvent('church:theme-change', { detail: { dark: !!dark } }))
}

export function applyPalette(id) {
  if (id === 'bosco') document.documentElement.removeAttribute('data-palette')
  else document.documentElement.setAttribute('data-palette', id)
  localStorage.setItem('palette', id)
  window.dispatchEvent(new CustomEvent('church:theme-change', { detail: { palette: id } }))
}

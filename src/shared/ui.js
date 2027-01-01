import {
  Download,
  Search,
  Bookmark,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Play,
  Pause,
  X,
  Globe,
  Map,
  MapPin,
  Plus,
  Minus,
  Compass,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Trash2,
  Share2,
  Volume2,
  VolumeX,
  Route,
  Grid2X2,
  SlidersHorizontal,
  List,
  Images,
  Clock,
  Sun,
  Sunset,
  Moon,
  Maximize,
  Minimize,
  Ellipsis,
  Radio,
  House,
  History,
  TrainFront,
  BusFront,
  Scan,
  Check,
  CloudSun,
  Wind,
  Sunrise,
  Waves,
  Landmark,
  Trees,
  ShoppingBag,
  Feather,
  Ruler,
  BatteryMedium,
} from 'lucide'
import { categories } from '../catalog/content.js'
import { escapeHTML as esc } from './core.js'
const icons = {
  Download,
  Search,
  Bookmark,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Play,
  Pause,
  X,
  Globe,
  Map,
  MapPin,
  Plus,
  Minus,
  Compass,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Trash2,
  Share2,
  Volume2,
  VolumeX,
  Route,
  Grid2X2,
  SlidersHorizontal,
  List,
  Images,
  Clock,
  Sun,
  Sunset,
  Moon,
  Maximize,
  Minimize,
  Ellipsis,
  Radio,
  House,
  History,
  TrainFront,
  BusFront,
  Scan,
  Check,
  CloudSun,
  Wind,
  Sunrise,
  Waves,
  Landmark,
  Trees,
  ShoppingBag,
  Feather,
  Ruler,
  BatteryMedium,
}
export function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" stroke="currentColor" fill="none" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">${icons[
    name
  ]
    .map(
      ([tag, attrs]) =>
        `<${tag} ${Object.entries(attrs)
          .map(([k, v]) => `${k}="${v}"`)
          .join(' ')}/>`,
    )
    .join('')}</svg>`
}
export const $ = (sel) => document.querySelector(sel)
export const get = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem('scape:' + key)) ?? fallback
  } catch {
    return fallback
  }
}
export function save(key, value) {
  try {
    localStorage.setItem('scape:' + key, JSON.stringify(value))
  } catch {
    toast(
      t('Storage unavailable. Changes last for this visit.', 'சேமிக்க இயலவில்லை. மாற்றங்கள் இந்த அமர்வுக்கு மட்டும்.'),
    )
  }
}
export let lang = 'en'
try {
  if (localStorage.getItem('chennai-language') === 'ta') lang = 'ta'
} catch {
  /* optional */
}
export function language(value) {
  lang = value
  try {
    localStorage.setItem('chennai-language', lang)
  } catch {
    toast(t('Language set for this visit', 'இந்த அமர்வுக்கான மொழி மாற்றப்பட்டது'))
  }
}
export const t = (en, ta) => (lang === 'ta' ? ta : en)
export const name = (p) => esc(p[lang].name)
export const area = (p) => esc(p[lang].area)
export const category = (p) => t(...categories[p.category])
export const km = (value) =>
  new Intl.NumberFormat(lang + '-IN', { maximumFractionDigits: 2 }).format(value) + t(' km', ' கி.மீ.')
export const button = (action, label, symbol, cls = 'round', attrs = '') =>
  `<button class="${cls}" data-action="${action}" aria-label="${label}" title="${label}" ${attrs}>${icon(symbol)}</button>`
export const link = (href, copy, cls = 'inline') =>
  `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${copy} ${icon('ArrowUpRight', 16)}</a>`
export const href = (view, copy, cls = '', params = '') =>
  `<a class="${cls}" href="?view=${view}${params}" data-nav="${view}">${copy}</a>`
export const pic = (p, large = false, eager = false, deferred = false, responsive = false) =>
  p.photo
    ? `<img ${deferred ? 'data-preview' : 'src'}="${large ? p.photo.file || `./images/places/atlas-${p.id}.webp` : `./images/thumbs/${p.id}.webp`}" ${(large || responsive) && !deferred && !p.photo.file ? `srcset="./images/thumbs/${p.id}.webp 480w, ./images/places/atlas-${p.id}.webp ${p.photo.width}w" sizes="${large ? '100vw' : 'auto, (max-width: 760px) 90vw, 40vw'}"` : ''} width="${p.photo.width}" height="${p.photo.height}" style="object-position:${p.crop || 'center'}" alt="${large ? esc(p[lang].alt || p[lang].name) : ''}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`
    : `<span class="type-icon">${icon({ heritage: 'Landmark', coast: 'Waves', nature: 'Trees', food: 'MapPin', markets: 'ShoppingBag', transit: 'TrainFront', metro: 'TrainFront', culture: 'Feather' }[p.category], 26)}</span>`
export const clock = () =>
  new Intl.DateTimeFormat(lang + '-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date())
export const date = (s, options = { dateStyle: 'medium' }) =>
  new Intl.DateTimeFormat(lang + '-IN', { timeZone: 'Asia/Kolkata', ...options }).format(new Date(s))
let toastId
export function toast(message) {
  const el = $('#toast')
  el.textContent = message
  clearTimeout(toastId)
  toastId = setTimeout(() => (el.textContent = ''), 3600)
}
export function modal(html, id = '#modal') {
  const el = $(id)
  el.innerHTML = html
  el.scrollTop = 0
  if (!el.open) el.showModal()
  el.querySelector('[autofocus],.close')?.focus({ preventScroll: true })
}
export const closeButton = () => button('close', t('Close', 'மூடு'), 'X', 'round close')
export const reduced = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.documentElement.classList.contains('lite')
export const lite = () => document.documentElement.classList.contains('lite')

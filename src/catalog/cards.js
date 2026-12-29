import { ids, escapeHTML as esc } from '../shared/core.js'
import { get, t, button, lang, area, category, pic, name, icon, link } from '../shared/ui.js'

export const saved = new Set(ids(get('saved', [])))
export const visited = new Set(ids(get('visited', [])))
export let recent = ids(get('recent', [])).slice(0, 8)
export function track(id) {
  recent = [id, ...recent.filter((old) => old !== id)].slice(0, 8)
  return recent
}
export function bookmark(p) {
  return button(
    'save',
    saved.has(p.id) ? t('Remove bookmark', 'சேமிப்பை நீக்கு') : t('Save place', 'சேமி'),
    'Bookmark',
    'round save',
    `data-id="${p.id}" aria-pressed="${saved.has(p.id)}"`,
  )
}
export const artwork = (p) =>
  p.photo?.diagram ? t('Station diagram', 'நிலைய வரைவு') : t('AI illustration', 'செயற்கை நுண்ணறிவு ஓவியம்')
export function card(p, preview = false) {
  const meta = p.line ? t(...p.line) : area(p) + ' · ' + category(p)
  return `<article class="card"><button class="tile" data-story="${p.id}">
  <span class="frame">${pic(p, false, false, !preview)}${p.photo?.artificial ? `<span class="illustrated">${artwork(p)}</span>` : ''}</span>
  <span class="desc"><small>${meta}</small><span class="title">${name(p)}</span>
  ${preview ? `<span class="teaser">${esc(p[lang].short || p[lang].story)}</span>` : ''}</span></button>${bookmark(p)}</article>`
}
export function listing(p, meta = '', attr = 'story') {
  return `<button class="listing" data-${attr}="${p.id}">${pic(p)}<span>${name(p)}<small>${meta || (p.line ? t(...p.line) : area(p) + ' · ' + category(p))}</small></span>${icon('ArrowUpRight', 18)}</button>`
}
export const credit = (p) =>
  !p.photo
    ? ''
    : p.photo.artificial
      ? artwork(p) + ' · Chennai Unfolded'
      : `${link(p.photo.source, esc(p.photo.author))} · ${link(p.photo.licenseUrl, esc(p.photo.license))}`

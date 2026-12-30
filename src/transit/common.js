import { escapeHTML as esc } from '../shared/core.js'
import { href, t } from '../shared/ui.js'
export const label = (x) => esc(t(x.en, x.ta || x.en))
export const ends = (line) =>
  line.head ? esc(line.head) : label(line.stops[0]) + (line.shape ? ' → ' : ' ↔ ') + label(line.stops.at(-1))
export const args = (db, params = {}) =>
  '&amp;' + esc(new URLSearchParams({ section: db.mode, ...params }).toString())
export const nav = (db, text, params, cls = 'inline') => href('atlas', text, cls, args(db, params))
export const stopLink = (db, s, line) =>
  nav(db, label(s), { stop: s.code, ...(line ? { line: line.id } : {}) })
export const mapLink = (db, line, s) =>
  href(
    'map',
    line ? t('Route map', 'வழித்தட வரைபடம்') : t('Show on map', 'வரைபடத்தில் காண்க'),
    'outline',
    '&amp;' +
      esc(
        new URLSearchParams({
          layer: db.mode,
          ...(line ? { line: line.id } : {}),
          ...(s ? { place: s.code } : {}),
        }).toString(),
      ),
  )

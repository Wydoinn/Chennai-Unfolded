import { byId, places, categories } from '../catalog/content.js'
export const escapeHTML = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export function distance(a, b) {
  const rad = Math.PI / 180
  const h =
    Math.sin(((a[1] - b[1]) * rad) / 2) ** 2 +
    Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(((a[0] - b[0]) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)))
}
export function nearest(coords, list = places) {
  return list.map((p) => ({ p, km: distance(coords, p.coordinates) })).sort((a, b) => a.km - b.km)
}
const norm = (s) =>
  s
    .normalize('NFC')
    .toLocaleLowerCase()
    .replace(/['’.-]/g, '')
    .trim()
const index = places.map((p) => [
  p,
  norm(
    [
      p.en.name,
      p.ta.name,
      p.en.area,
      p.ta.area,
      p.aliases,
      p.title,
      ...(p.line || []),
      ...categories[p.category],
    ].join(' '),
  ),
])
function nearWord(a, b) {
  if (!/^[a-z]{4,}$/.test(a) || Math.abs(a.length - b.length) > 1) return false
  let i = 0,
    j = 0,
    errors = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++
      j++
      continue
    }
    if (++errors > 1) return false
    if (a.length === b.length && a[i] === b[j + 1] && b[j] === a[i + 1]) {
      i += 2
      j += 2
      continue
    }
    if (a.length >= b.length) i++
    if (a.length <= b.length) j++
  }
  return errors + a.length - i + b.length - j <= 1
}
export function search(query) {
  const term = norm(query)
  if (!term) return places
  return index
    .map(([p, key]) => {
      const rank = [p.en.name, p.ta.name].some((s) => norm(s).startsWith(term))
        ? 0
        : key.includes(term)
          ? 1
          : term.split(/\s+/).every((w) => key.includes(w) || key.split(' ').some((v) => nearWord(w, v)))
            ? 2
            : 3
      return { p, rank }
    })
    .filter((r) => r.rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map((r) => r.p)
}
export const ids = (value) => (Array.isArray(value) ? [...new Set(value.filter((id) => byId.has(id)))] : [])
export const normalizeDays = (days) =>
  Array.isArray(days) && days.length ? days.slice(0, 7).map((d) => ids(d).slice(0, 5)) : [[]]
export const serialize = (days) => days.map((day) => day.join(',')).join('~')
export function fromLink(raw) {
  if (!raw || raw.length > 1500) return null
  const days = raw.split('~').map((d) => (d ? d.split(',') : []))
  const clean = normalizeDays(days)
  return serialize(clean) === raw && clean.flat().length ? clean : null
}
export function directions(stops, mode = 'walking') {
  const point = (id) => byId.get(id).coordinates.slice().reverse().join(',')
  const params = new URLSearchParams({ api: '1', destination: point(stops.at(-1)), travelmode: mode })
  if (stops.length > 1) params.set('origin', point(stops[0]))
  if (stops.length > 2) params.set('waypoints', stops.slice(1, -1).map(point).join('|'))
  return 'https://www.google.com/maps/dir/?' + params
}
export function camera(value) {
  if (!value || !/^-?\d+(?:\.\d+)?(?:,-?\d+(?:\.\d+)?){4}$/.test(value)) return null
  const vals = value.split(',').map(Number)
  if (
    vals.length !== 5 ||
    !vals.every(
      (x, i) => Number.isFinite(x) && x >= [79.9, 12.5, 7, -180, 0][i] && x <= [80.5, 13.35, 19, 180, 70][i],
    )
  )
    return null
  const [lng, lat, zoom, bearing, pitch] = vals
  return { center: [lng, lat], zoom, bearing, pitch }
}

// The most recent unvisited save anchors the day. Pick up to four more nearby
// saves, preferring unvisited places, then compare at most 24 possible orders.
export function suggestedDay(saved, visited) {
  const pool = ids([...saved])
    .reverse()
    .map((id) => byId.get(id))
  const prioritize = (a, b) => Number(visited.has(a.id)) - Number(visited.has(b.id))
  pool.sort(prioritize)
  if (pool.length < 2) return []
  const start = pool.shift()
  const stops = nearest(start.coordinates, pool)
    .map(({ p }) => p)
    .sort(prioritize)
    .slice(0, 4)
  let best = Infinity,
    result = []
  const walk = (path, left, total) => {
    if (total >= best) return
    if (!left.length) {
      best = total
      result = path.map((p) => p.id)
      return
    }
    for (const p of left)
      walk(
        [...path, p],
        left.filter((q) => p !== q),
        total + distance(path.at(-1).coordinates, p.coordinates),
      )
  }
  walk([start], stops, 0)
  return result
}

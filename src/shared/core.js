import { trait } from '../catalog/visits.js'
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
// Keep first paint independent of normalization. Reuse the same terms for
// matching names, local aliases, typo tolerance and multi-attribute queries.
let index
function entries() {
  return (index ??= places.map((p) => {
    const names = [norm(p.en.name), norm(p.ta.name)]
    const local = norm([...names, p.en.area, p.ta.area, p.aliases, p.title].join(' '))
    const key = norm([local, ...(p.line || []), ...categories[p.category]].join(' '))
    return { p, names, local: ' ' + local, key, tokens: key.split(' ') }
  }))
}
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
  const term = norm(query.slice(0, 180)).replaceAll('sowkarpet', 'sowcarpet')
  if (!term) return places
  if (
    /\b(free|wheelchair(?:accessible)?|accessible|indoor|outdoor|children|rain|birdwatching|breakfast|near)\b|இலவச|குழந்தை|மழை|காலை உணவு|சக்கர நாற்காலி/.test(
      term,
    )
  )
    return discover(term)
  const direct = match(term)
  return direct.length ? direct : discover(term)
}
function match(term) {
  const words = term.split(/\s+/)
  return entries()
    .map(({ p, key, names, tokens }) => {
      const rank = names.some((s) => s.startsWith(term))
        ? 0
        : key.includes(term)
          ? 1
          : words.every((w) => key.includes(w) || tokens.some((v) => nearWord(w, v)))
            ? 2
            : 3
      return { p, rank }
    })
    .filter((r) => r.rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map((r) => r.p)
}
export const ids = (value) => (Array.isArray(value) ? [...new Set(value.filter((id) => byId.has(id)))] : [])
// Imported files are untrusted: keep only known place ids.
export function readBackup(text) {
  try {
    const data = text.length > 500000 ? null : JSON.parse(text)
    if (data?.app !== 'chennai-unfolded') return null
    const days = (Array.isArray(data.days) ? data.days : []).slice(0, 7).map((d) => ids(d).slice(0, 5))
    return {
      ...(data.lists ? { lists: cleanLists(data.lists) } : {}),
      saved: ids(data.saved),
      visited: ids(data.visited),
      days: days.filter((d) => d.length),
    }
  } catch {
    return null
  }
}
// Keeps every existing day. New days fill empty slots, then append, up to seven.
export function mergeDays(current, incoming) {
  const days = current.map((d) => [...d])
  let skipped = 0
  for (const stops of incoming) {
    if (days.some((d) => d.join() === stops.join())) continue
    const empty = days.findIndex((d) => !d.length)
    if (empty !== -1) days[empty] = [...stops]
    else if (days.length < 7) days.push([...stops])
    else skipped++
  }
  return { days, skipped }
}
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
  const params = new URLSearchParams({
    api: '1',
    destination: point(stops.at(-1)),
    travelmode: mode,
  })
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

// Plain-language fallback ("temples in north Chennai", "lakes near Guindy").
// Evidence-dependent terms bypass loose matching so unknowns stay excluded.
const zones = [
  ['north', /north (?:chennai|madras)|வட ?சென்னை/],
  ['south', /south (?:chennai|madras)|தென் ?சென்னை/],
  ['west', /west (?:chennai|madras)|மேற்கு சென்னை/],
  ['central', /central (?:chennai|madras)|மத்திய சென்னை/],
]
// Approximate bands from coordinates, not administrative boundaries.
export function zoneOf(p) {
  if (p.scope !== 'city') return null
  if (['Shenoy Nagar', 'Kodambakkam', 'Mogappair', 'Valasaravakkam', 'Ashok Nagar'].includes(p.en.area))
    return 'west'
  if (
    [
      'George Town',
      'Royapuram',
      'Madhavaram',
      'Manali',
      'Perambur',
      'Ennore',
      'Tiruvottiyur',
      'Vyasarpadi',
      'Tondiarpet',
    ].includes(p.en.area)
  )
    return 'north'
  if (['Vadapalani', 'Koyambedu', 'Korattur', 'Ambattur', 'Anna Nagar', 'Nandambakkam'].includes(p.en.area))
    return 'west'
  if (
    [
      'Purasawalkam',
      'Triplicane',
      'Mylapore',
      'Santhome',
      'Park Town',
      'Marina',
      'Chepauk',
      'Chintadripet',
      'Pudupet',
      'Kilpauk',
    ].includes(p.en.area)
  )
    return 'central'
  if (['Saidapet', 'Adyar', 'Adyar Estuary', 'Little Mount', 'Kotturpuram'].includes(p.en.area))
    return 'south'
  const [lng, lat] = p.coordinates
  return lat >= 13.085 ? 'north' : lat < 13.02 ? 'south' : lng < 80.22 ? 'west' : 'central'
}
const filler = new Set(
  'a an the to in of for at on around chennai madras place places spot spots visit see go things do historic old best'.split(
    ' ',
  ),
)
const kinds = {
  food: 'food',
  eat: 'food',
  shopping: 'markets',
  market: 'markets',
  heritage: 'heritage',
  nature: 'nature',
}
const singular = {
  temples: 'temple',
  churches: 'church',
  mosques: 'mosque',
  museums: 'museum',
  beaches: 'beach',
  lakes: 'lake',
  parks: 'park',
  markets: 'market',
  libraries: 'library',
}
function discover(term) {
  term = term
    .replace(/காலை உணவு|சிற்றுண்டி/g, 'breakfast')
    .replace(/மயிலாப்பூரில்/g, 'மயிலாப்பூர்')
    .replace(/accessible by metro|by metro|மெட்ரோ அருகில்/g, 'metrolink')
    .replace(/wheelchair accessible|wheelchairaccessible|சக்கர நாற்காலி/g, 'wheelchair')
    .replace(/குழந்தைகளுக்கு|குழந்தைகள்/g, 'children')
    .replace(/இலவசமாக|இலவசம்?|இலவச/g, 'free')
    .replace(/மழைக்காலத்தில்|மழை|\brainy days?\b|\brain\b/g, 'indoor')
    .replace(/கோயில்கள்|கோவில்கள்/g, 'temple')
    .replace(/இடங்கள்|பார்க்க|suitable|during|சென்னையில்/g, ' ')
    .replace(/birdwatching/g, 'birds')
    .replace(/children|kids/g, 'family')
  const [head, ...tail] = term.split(/\bnear\b/)
  const anchor = tail.length && tail.join(' ').trim() ? match(tail.join(' ').trim())[0] : null
  if (tail.length && !anchor) return []
  const zone = zones.find(([, pattern]) => pattern.test(head))
  const words = (zone ? head.replace(zone[1], ' ') : head)
    .split(/\s+/)
    .filter((w) => w && !filler.has(w))
    .map((w) => singular[w] || w)
  if (!zone && !anchor && !words.length) return []
  const list = entries()
    .filter(
      ({ p, local }) =>
        p !== anchor &&
        (p.category !== 'metro' || /metro|station/.test(head)) &&
        (!zone || zoneOf(p) === zone[0]) &&
        words.every((w) =>
          w === 'metrolink'
            ? nearMetro(p)
            : ['wheelchair', 'free', 'indoor', 'outdoor', 'family', 'birds', 'breakfast'].includes(w)
              ? trait(p, w)
              : Object.hasOwn(kinds, w)
                ? p.category === kinds[w]
                : local.includes(` ${w}`),
        ),
    )
    .map(({ p }) => p)
  // Straight-line order, not travel distance.
  return anchor ? nearest(anchor.coordinates, list).map(({ p }) => p) : list
}

const metroPins = places.filter((p) => p.line)
export const nearMetro = (p) =>
  !p.line && metroPins.some((station) => distance(p.coordinates, station.coordinates) <= 1)

export function cleanLists(input) {
  const result = []
  if (!Array.isArray(input)) return result
  for (const row of input) {
    const title = typeof row?.title === 'string' ? row.title.trim().slice(0, 48) : ''
    if (!title || /[\p{Cc}\p{Cf}<>]/u.test(title)) continue
    const found = result.find((l) => l.title === title)
    if (found) found.ids = ids([...found.ids, ...ids(row.ids)])
    else if (result.length < 20) result.push({ title, ids: ids(row.ids) })
  }
  return result
}

export const slug = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-$/, '')

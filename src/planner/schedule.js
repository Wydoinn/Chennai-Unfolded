import { byId, places } from '../catalog/content.js'
import { trait, practical, availability } from '../catalog/visits.js'
import { nearMetro, nearest } from '../shared/core.js'
import { instant, day, localDate } from '../../server/dates.js'
import { itinerary, cycleLimit } from './streets.js'
import { metroLeg } from './transit.js'

export const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
export const dayMinutes = day / 60000
export const clockText = (n) =>
  String(Math.floor((n % dayMinutes) / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
export const matchesPreferences = (p, opts) =>
  (!opts.area || p.en.area === opts.area) &&
  (!opts.interest || opts.interest === p.category) &&
  (!opts.setting || trait(p, opts.setting)) &&
  (!opts.family || trait(p, 'family')) &&
  (!opts.access || trait(p, 'wheelchair')) &&
  (opts.mode !== 'metro' || nearMetro(p))

// Transit and context-only stops can be chosen explicitly, but never suggested.
export const allows = (p, opts) =>
  !p.line && p.category !== 'transit' && !trait(p, 'context') && matchesPreferences(p, opts)

// Missing paths never acquire a fictitious speed. The visitor can reserve a
// transfer allowance, which remains distinct from a computed street leg.
async function leg(a, b, o, route) {
  if (o.mode === 'metro') {
    const pair = metroLeg(a, b)
    return { minutes: +o.buffer, unknown: true, metro: !!pair }
  }
  const path = await route([a, b], o.mode).catch(() => null)
  return path
    ? { minutes: Math.ceil(path.seconds / 60), metres: path.metres }
    : { minutes: +o.buffer, unknown: true }
}
export async function schedule(ids, o, route = itinerary) {
  let minute = minutes(o.start),
    cost = 0,
    walk = 0
  const rows = []
  for (const [i, id] of ids.entries()) {
    const transfer = i ? await leg(ids[i - 1], id, o, route) : null
    const meal = i === 2 ? +o.meal : 0
    minute += (transfer?.minutes || 0) + meal
    if (o.mode === 'walk') walk += transfer?.metres || 0
    const price = practical[id]?.adult
    if (price != null) cost += price
    const end = minute + Number(o.stay)
    // Keep elapsed minutes intact for budget checks and calendar timestamps.
    const visitDate = minute >= dayMinutes ? localDate(instant(o.date) + minute * 60000) : o.date
    const state = availability(id, visitDate, minute % dayMinutes, +o.stay)
    rows.push({ id, minute, end, transfer, meal, price, state })
    minute = end
  }
  return {
    rows,
    cost,
    walk,
    over: minute > minutes(o.start) + Number(o.duration) || minute >= dayMinutes,
    overBudget: o.budget !== '' && cost > Number(o.budget),
    overWalk: o.mode === 'walk' && +o.walk > 0 && walk > +o.walk,
  }
}
export async function suggest(o, route = itinerary) {
  const used = new Set(),
    days = []
  const legs = new Map()
  const cached = (pair, mode) => {
    const key = pair.join(',')
    if (!legs.has(key)) legs.set(key, route(pair, mode))
    return legs.get(key)
  }
  const origin = byId.get(o.origin)
  for (let i = 0; i < +o.count; i++) {
    const options = { ...o, date: localDate(instant(o.date) + day * i) }
    const stops = []
    while (stops.length < 5) {
      const at = byId.get(stops.at(-1)) || origin
      if (stops.length && days[i].rows.at(-1).end + Number(o.stay) > minutes(o.start) + Number(o.duration))
        break
      const pool = places.filter(
        (p) => !used.has(p.id) && allows(p, o) && (o.budget === '' || practical[p.id]?.adult != null),
      )
      let chosen
      for (const { p } of nearest(at.coordinates, pool)) {
        const ids = [...stops, p.id]
        // The origin is a departure point, not a visit.
        const start =
          at === origin && !stops.length && p !== origin ? await leg(origin.id, p.id, o, cached) : null
        const departure = start || days[i]?.departure
        const offset = departure?.minutes || 0
        const startTime = minutes(o.start) + offset
        if (startTime >= dayMinutes) continue
        const plan = await schedule(
          ids,
          { ...options, start: clockText(startTime), duration: +o.duration - offset },
          cached,
        )
        const row = plan.rows.at(-1)
        if (plan.over || plan.overBudget || plan.overWalk || ['outside', 'closed'].includes(row.state))
          continue
        if (
          o.mode === 'walk' &&
          +o.walk &&
          ((departure?.metres || 0) + plan.walk > +o.walk || departure?.unknown || row.transfer?.unknown)
        )
          continue
        if (o.mode === 'cycle') {
          if (departure?.unknown || row.transfer?.unknown) continue
          const metres = plan.rows.reduce(
            (total, r) => total + (r.transfer?.metres || 0),
            departure?.metres || 0,
          )
          if (metres > cycleLimit) continue
        }
        if (o.mode === 'metro' && (departure?.metro === false || row.transfer?.metro === false)) continue
        if (o.budget !== '' && row.price == null) continue
        if (o.known && row.state !== 'regular') continue
        chosen = p.id
        days[i] = { ...plan, departure, date: options.date }
        break
      }
      if (!chosen) break
      used.add(chosen)
      stops.push(chosen)
    }
    if (!stops.length) break
  }
  return days
}

const utc = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
function fold(s) {
  const bytes = new TextEncoder()
  let size = 0,
    out = ''
  for (const c of s) {
    const n = bytes.encode(c).length
    if (size + n > 75) {
      out += '\r\n '
      size = 1
    }
    out += c
    size += n
  }
  return out
}
export function calendarFile(rows, date, lang, now = Date.now()) {
  const base = instant(date)
  const events = rows.flatMap(({ id, minute, end }) => [
    'BEGIN:VEVENT',
    'UID:' + date + '-' + id + '@chennai-unfolded.vercel.app',
    'DTSTAMP:' + utc(now),
    'DTSTART:' + utc(base + minute * 60000),
    'DTEND:' + utc(base + end * 60000),
    'STATUS:TENTATIVE',
    'SUMMARY:' + byId.get(id)[lang].name.replace(/[\\,;]/g, '\\$&'),
    'END:VEVENT',
  ])
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Chennai Unfolded//Visits//EN',
    ...events,
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n')
}

import { connections } from './places.js'
import { corridors, railTamil } from './rail.js'
import { distance } from '../shared/core.js'

const aliases = {
  MAS: 'Chennai Central Moore Market Complex MMCC MASS',
  MS: 'Egmore',
  STM: 'St Thomas Mount Saint Thomas Mount Parangimalai',
  TYMR: 'Thiruvanmiyur',
  TLM: 'Chennai Airport',
  MCPT: 'Chintadripet',
  MSC: 'Chetpet',
  INDR: 'Indira Nagar',
  MN: 'Meenambakkam',
  MTMY: 'Mylapore',
  MTCN: 'Triplicane',
  MSB: 'Chennai Beach',
  GPD: 'Gummidipoondi',
  S00473: 'CMBT Koyambedu',
  SM1620: 'Mogappair West',
  S00257: 'KCBT Kalaignar Centenary Bus Terminus',
  SM9991: 'KCBT Kalaignar Centenary Bus Terminus',
}
const busTamil = {
  'M.G.R. Koyambedu': 'கோயம்பேடு பேருந்து நிலையம்',
  'J J Nagar West Terminus': 'முகப்பேர் மேற்கு',
  'Manali Bus Terminus': 'மணலி பேருந்து நிலையம்',
  'Poonamallee Terminus': 'பூந்தமல்லி பேருந்து நிலையம்',
  'Kelambakkam Bus Terminal': 'கேளம்பாக்கம் பேருந்து நிலையம்',
  Sholinganallur: 'சோழிங்கநல்லூர்',
  'Kilambakkam Bus Terminus': 'கிளாம்பாக்கம் பேருந்து நிலையம்',
  'Island Ground': 'தீவுத்திடல்',
  'Besant Nagar B.T.': 'பெசன்ட் நகர் பேருந்து நிலையம்',
  'Adyar Depot': 'அடையாறு பணிமனை',
  'Perambur B.T.': 'பெரம்பூர் பேருந்து நிலையம்',
  Broadway: 'பிராட்வே',
  Thiruvanmiyur: 'திருவான்மியூர்',
  'M.G.R. Central R.S.': 'சென்ட்ரல் ரயில் நிலையம்',
  'Tambaram West Bus Stand': 'தாம்பரம் மேற்கு பேருந்து நிலையம்',
  Velachery: 'வேளச்சேரி',
}
export const normalize = (text) =>
  text
    .toLowerCase()
    .normalize('NFC')
    .replace(/[\s.-]/g, '')
export const validMode = (key) => key === 'bus' || key === 'rail'
export function network(mode, data) {
  const rail = mode === 'rail'
  const stops = data.stops.map(([code, raw, x, y]) => {
    const en = rail
      ? raw
          .toLowerCase()
          .replace(/\b[a-z]/g, (c) => c.toUpperCase())
          .replace('Voc Nagar', 'VOC Nagar')
      : raw
    const ta = rail ? railTamil[code] : busTamil[en]
    return {
      code,
      en,
      ta,
      coordinates: [x, y],
      place: connections[mode][code],
      routes: [],
      terms: normalize([code, en, ta, aliases[code]].join('|')),
    }
  })
  const index = new Map(stops.map((s) => [s.code, s]))
  const routes = rail
    ? corridors.map(([id, en, ta, seq]) => ({ id, en, ta, stops: seq.split(' ').map((k) => index.get(k)) }))
    : data.variants.map(([id, en, seq, daily, weekdays, shape]) => ({
        id,
        en,
        stops: seq.map((i) => stops[i]),
        daily,
        weekdays,
        shape,
      }))
  if (!rail) {
    const names = new Intl.Collator('en', { numeric: true })
    routes.sort((a, b) => names.compare(a.en, b.en) || b.stops.length - a.stops.length)
  }
  const lines = new Map()
  for (const route of routes) {
    lines.set(route.id, route)
    for (const stop of route.stops) stop.routes.push(route)
    route.terms = normalize(
      [route.en, route.ta, route.id, route.stops[0].en, route.stops.at(-1).en].join('|'),
    )
  }
  // Keep each dated service separate. A corridor may include stops that an
  // individual train skips, and three service numbers have multiple runs.
  const board = Object.fromEntries(stops.map((s) => [s.code, []]))
  const trains = (data.trains || []).map(([id, en, head, service, calls]) => {
    const run = { id, en, head, service, stops: calls.map(([i]) => stops[i]), times: calls.map(([, m]) => m) }
    lines.set(id, run)
    for (const [i, minute] of calls.slice(0, -1)) board[stops[i].code].push({ minute, run })
    return run
  })
  if (rail) for (const rows of Object.values(board)) rows.sort((a, b) => a.minute - b.minute)
  return {
    mode,
    rail,
    stops,
    index,
    routes,
    lines,
    board,
    trains,
    fares: data.fares,
    entrances: data.entrances,
    version: data.version,
  }
}

const cache = new Map()
export async function load(mode) {
  if (!validMode(mode)) throw Error('Unknown transit mode')
  if (!cache.has(mode))
    cache.set(
      mode,
      (async () => {
        const reply = await fetch('./routes/' + mode + '.bin', { signal: AbortSignal.timeout(18000) })
        if (!reply.ok || !reply.body) throw Error('Transit data unavailable')
        const raw = await new Response(reply.body.pipeThrough(new DecompressionStream('gzip'))).json()
        return network(mode, raw)
      })().catch((error) => {
        cache.delete(mode)
        throw error
      }),
    )
  return cache.get(mode)
}

export function nearby(db, point, radius, limit = 5) {
  const rows = []
  for (const stop of db.stops) {
    if (Math.abs(stop.coordinates[1] - point[1]) > radius / 110) continue
    const gap = distance(stop.coordinates, point)
    if (gap <= radius) rows.push({ stop, gap })
  }
  return rows.sort((a, b) => a.gap - b.gap).slice(0, limit)
}

// Exact boarding points, directed bus patterns and bidirectional rail corridors.
// A transfer is offered only at the same mapped station/stop.
export function journey(db, start, end, transfer = true) {
  if (!start || !end || start === end) return []
  const direct = (a, b) =>
    a.routes
      .flatMap((line) => {
        const from = line.stops.indexOf(a),
          to = line.stops.indexOf(b)
        return to >= 0 && (db.rail || to > from) ? [{ line, a, b, count: Math.abs(to - from) }] : []
      })
      .sort((a, b) => a.count - b.count)
  const first = direct(start, end)
  if (first.length || !transfer) return first.map((leg) => [leg])
  const reachable = new Map()
  for (const line of start.routes) {
    const i = line.stops.indexOf(start)
    for (const [j, via] of line.stops.entries()) {
      if (i === j || (!db.rail && j < i)) continue
      const count = Math.abs(j - i)
      if (count < (reachable.get(via)?.count ?? Infinity))
        reachable.set(via, { line, a: start, b: via, count })
    }
  }
  const changes = []
  for (const line of end.routes) {
    const j = line.stops.indexOf(end)
    for (const [i, via] of line.stops.entries()) {
      const leg = reachable.get(via)
      if (leg && i !== j && (db.rail || i < j))
        changes.push([leg, { line, a: via, b: end, count: Math.abs(j - i) }])
    }
  }
  return changes.sort(([a, b], [c, d]) => a.count + b.count - c.count - d.count)
}

// A recorded call downstream is positive evidence. Missing calls don't
// establish that a particular train will reach a corridor destination.
export function services(db, a, b) {
  return db.board[a.code].filter(({ run }) => run.stops.indexOf(b) > run.stops.indexOf(a))
}

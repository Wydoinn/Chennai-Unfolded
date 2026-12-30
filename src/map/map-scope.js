import { byId, places, categories, tours } from '../catalog/content.js'
import { distance, ids } from '../shared/core.js'
import { stations, metroLines } from '../planner/transit.js'

// A city flight visits every eligible place once. Keep its origin separate
// from the active stop, so sharing a stop never changes the order.
function flightOrder(pool, origin) {
  const unvisited = new Set(pool)
  const result = []
  let next = origin
  while (next) {
    const last = next
    result.push(last)
    unvisited.delete(last)
    let best = Infinity
    next = null
    for (const p of unvisited) {
      const gap = distance(last.coordinates, p.coordinates)
      if (gap < best) {
        best = gap
        next = p
      }
    }
  }
  return result
}

export function mapScope(query) {
  const tour = query.get('view') === 'tour'
  const trip = tour ? tours.find((_, i) => String(i) === query.get('trip')) : null
  const route = tour
    ? []
    : ids(query.get('route')?.split(','))
        .slice(0, 5)
        .map((id) => byId.get(id))
  const metro = !tour && !route.length && query.get('layer') === 'metro'
  const metroLine = metro && metroLines.find((entry) => entry.line === query.get('line'))
  const pins =
    !tour && !metro && !route.length
      ? ids(query.get('pins')?.slice(0, 5000).split(',')).map((id) => byId.get(id))
      : []
  const key = query.get('category')
  const category =
    !pins.length && !trip && !metro && !route.length && Object.hasOwn(categories, key) ? key : ''
  const pool = pins.length ? pins : category ? places.filter((p) => p.category === category) : places
  const pick = byId.get(query.get('place'))
  const start = byId.get(query.get('start'))
  const origin = [start, pick, byId.get('marina')].find((p) => pool.includes(p)) ?? pool[0]
  const list = trip
    ? trip.ids.map((id) => byId.get(id))
    : tour
      ? flightOrder(pool, origin)
      : route.length
        ? route
        : metro
          ? metroLine?.stops || stations
          : pool
  const selected = list.includes(pick) ? pick : null
  const current = selected || (metro || tour || route.length ? list[0] : origin)
  return { pins, tour, trip, route, metro, metroLine, category, list, selected, current }
}

import { distance } from '../shared/core.js'
export function busIndex(data) {
  const stops = data.stops.map(([id, en, ta, x, y]) => ({
    id,
    en,
    ta,
    coordinates: [x, y],
    routes: new Set(),
  }))
  const index = new Map(stops.map((p) => [p.id, p]))
  const routes = data.routes.map(([id, number, sequence]) => {
    for (const key of sequence) index.get(key)?.routes.add(number)
    return { id, number, sequence }
  })
  function nearby(point, radius = 1) {
    return stops
      .map((p) => ({ p, gap: distance(point, p.coordinates) }))
      .filter((r) => r.gap <= radius)
      .sort((a, b) => a.gap - b.gap)
  }
  function connections(a, b) {
    const direct = distance(a, b)
    if (direct < 0.75) return []
    const start = nearby(a, 0.75),
      finish = nearby(b, 0.75),
      best = new Map()
    for (const route of routes) {
      for (const from of start) {
        const first = route.sequence.indexOf(from.p.id)
        if (first < 0) continue
        for (const to of finish) {
          if (from.p.id === to.p.id || route.sequence.indexOf(to.p.id, first + 1) < 0) continue
          const gap = from.gap + to.gap
          if (gap < direct && gap < (best.get(route.number)?.gap ?? Infinity))
            best.set(route.number, { route, from, to, gap })
        }
      }
    }
    return [...best.values()].sort((a, b) => a.gap - b.gap)
  }
  return { nearby, connections, stops }
}
